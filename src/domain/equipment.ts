import { assets, recipe, type Asset, type Action, type Site } from "./catalog.ts"
import { at, payment, type Firm, type Facility, type World } from "./world.ts"

// A stationary unit's durable address is (owner, site, asset, slot).
// Slots never move or get reused. Trucks have their own mobile identities.
export interface Machine {
  conditionBps: number
  activeTicks: number
  readyTick: number
}

export const equipmentRules = {
  chillerFeeCents: 65,
  chillerUnits: 40,
  fullConditionBps: 10000,
  wearBpsPerActiveTick: 1,
  serviceTicks: 1,
  serviceCentsPerBps: 1,
  service:
    "The service action targets an idle stationary slot (zero based). Restores full condition and locks the slot for one interval. Service and active work are exclusive. Job admission requires enough remaining condition to finish.",
}

export function install(
  d: Facility,
  asset: Asset,
  conditionBps: number = equipmentRules.fullConditionBps,
): void {
  const units = (d.machines[asset] ??= [])
  units.push({ conditionBps, activeTicks: 0, readyTick: 0 })
}

function busy(w: World, seat: number, site: Site, asset: Asset, slot: number) {
  return w.jobs.some(
    (j) => j.owner === seat && j.site === site && j.slot === slot && recipe(j.recipe).asset === asset,
  )
}

// Pure selection. A successful start commits the reservation by adding the job.
export function reserveSlot(
  w: World,
  f: Firm,
  site: Site,
  asset: Asset,
  ticks: number,
  requested?: number,
  eligible?: (slot: number) => boolean,
) {
  const machines = at(f, site).machines[asset] ?? []
  for (const [slot, m] of machines.entries()) {
    if (m.readyTick > w.tick || m.conditionBps < ticks * equipmentRules.wearBpsPerActiveTick) continue
    if (requested !== undefined && requested !== slot) continue
    if (eligible && !eligible(slot)) continue
    if (!busy(w, f.seat, site, asset, slot)) return slot
  }
  return undefined
}

export function service(w: World, f: Firm, a: Extract<Action, { type: "service" }>): string | undefined {
  const { asset, site, slot } = a
  const machine = at(f, site).machines[asset]?.[slot]
  if (!machine || machine.readyTick > w.tick || busy(w, f.seat, site, asset, slot))
    return "equipment unavailable"
  const restoredBps = equipmentRules.fullConditionBps - machine.conditionBps
  if (!restoredBps) return "already at full condition"
  const cents = restoredBps * equipmentRules.serviceCentsPerBps
  if (f.cash < cents) return "working capital"
  payment(w, f, cents)
  machine.conditionBps += restoredBps
  machine.readyTick = w.tick + equipmentRules.serviceTicks
  w.events.push({
    seat: f.seat,
    kind: "maintenance",
    site,
    asset,
    slot,
    cents,
    restoredBps,
    readyTick: machine.readyTick,
  })
  return undefined
}

export function useMachine(d: Facility, asset: Asset, slot: number): void {
  const m = d.machines[asset]?.[slot]
  if (!m) throw new Error("Missing reserved machine")
  m.activeTicks++
  m.conditionBps -= equipmentRules.wearBpsPerActiveTick
}

export function chillerSlots(w: World, d: Facility, affordable: number): number[] {
  const slots: number[] = []
  if (!d.cooling) return slots
  for (const [slot, m] of (d.machines.chiller ?? []).entries()) {
    if (slots.length >= affordable) break
    if (m.readyTick > w.tick || m.conditionBps < equipmentRules.wearBpsPerActiveTick) continue
    slots.push(slot)
  }
  return slots
}

function validMachine(m: Machine): boolean {
  return (
    Number.isSafeInteger(m.conditionBps) &&
    m.conditionBps >= 0 &&
    m.conditionBps <= equipmentRules.fullConditionBps &&
    Number.isSafeInteger(m.activeTicks) &&
    m.activeTicks >= 0
  )
}

function validDepot(d: Facility): boolean {
  return assets.every((asset) => {
    if (asset === "truck") return true
    const slots = d.machines[asset] ?? []
    return slots.length === d.assets[asset] && slots.every(validMachine)
  })
}

// Only successful installations and maintenance can add usable condition.
// Operating hours never decrease, including across a full service.
function maintained(w: World) {
  const changes = new Map<string, number>()
  for (const e of w.events) {
    if (e.kind === "maintenance")
      changes.set([e.seat, e.site, e.asset, e.slot].join("/"), Number(e.restoredBps))
  }
  return changes
}

function changed(
  before: Machine = { activeTicks: 0, readyTick: 0, conditionBps: equipmentRules.fullConditionBps },
  after: Machine,
  restored: number,
  tick: number,
) {
  const active = after.activeTicks - before.activeTicks
  const condition = before.conditionBps
  if (active !== 0 && active !== 1) return false
  if (restored && (active || condition + restored !== equipmentRules.fullConditionBps)) return false
  const ready = restored ? tick + equipmentRules.serviceTicks : before.readyTick
  return (
    after.readyTick === ready &&
    after.conditionBps === condition + restored - active * equipmentRules.wearBpsPerActiveTick
  )
}

function validSite(
  before: Facility,
  after: Facility,
  base: string,
  tick: number,
  changes: Map<string, number>,
) {
  for (const asset of assets) {
    const machines = after.machines[asset] ?? []
    const prior = before.machines[asset] ?? []
    if (prior.length > machines.length) return false
    for (const [slot, next] of machines.entries()) {
      const key = [base, asset, slot].join("/")
      if (!changed(prior[slot], next, changes.get(key) ?? 0, tick)) return false
      changes.delete(key)
    }
  }
  return true
}

function validWear(before: World, w: World) {
  const changes = maintained(w)
  for (const f of w.firms) {
    for (const [site, d] of Object.entries(f.depots)) {
      const prior = before.firms[f.seat]?.depots[site]
      if (!prior || !validSite(prior, d, [f.seat, site].join("/"), before.tick, changes)) return false
    }
  }
  return changes.size === 0
}

export function validEquipment(before: World, w: World): boolean {
  if (!validWear(before, w)) return false
  if (!w.firms.every((f) => Object.values(f.depots).every(validDepot))) return false
  return validReservations(w)
}

function validReservations(w: World) {
  const locks = new Set<Machine>()
  for (const j of w.jobs) {
    const asset = recipe(j.recipe).asset
    const machine = w.firms[j.owner]?.depots[j.site]?.machines[asset]?.[j.slot]
    if (!machine || locks.has(machine) || machine.readyTick > w.tick) return false
    if (machine.conditionBps < (j.due - w.tick) * equipmentRules.wearBpsPerActiveTick) return false
    locks.add(machine)
  }
  return true
}
