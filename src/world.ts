import { emptyWaterBudget, fillBasin, type WaterBudget } from "./hydrology.ts"
import { addTruck, type Truck } from "./fleet.ts"
import { install, type Machine } from "./equipment.ts"
import { classic, type Manifest, type Setup } from "./setup.ts"
import { draw } from "./core/kernel.ts"
import {
  assets,
  goods,
  rulesVersion,
  life,
  type Asset,
  type Good,
  type Recipe,
  type Site,
  type Scenario,
} from "./catalog.ts"

export interface Lot {
  good: Good
  quantity: number
  remaining: number
}
export interface Facility {
  assets: Record<Asset, number>
  machines: Partial<Record<Asset, Machine[]>>
  stock: Lot[]
  tariff: number
  cooling: boolean
}
export interface Firm {
  seat: number
  creditLimitCents: number
  cash: number
  debt: number
  accrued: number
  depots: Record<Site, Facility>
  receipts: { due: number; cents: number }[]
}
export interface Event {
  seat: number | null
  kind: string
  [key: string]: unknown
}
export interface Job {
  slot: number
  id: number
  moisture: number
  demand: number
  actual: number
  reading: { tick: number; moisture: number } | null
  owner: number
  site: Site
  recipe: Recipe
  due: number
  stress: number
}
export interface Shipment {
  truck: number
  owner: number
  carrier: number
  to: Site
  from: Site
  due: number
  cargo: Lot[]
}
export interface World {
  initial: Manifest
  version: string
  seed: number
  tick: number
  firms: Firm[]
  events: Event[]
  jobs: Job[]
  trucks: Truck[]
  waterBudget: WaterBudget
  shipments: Shipment[]
  pressure: Record<string, number>
  nextJob: number
  externalCash: number
  water: number
  outageUntil: number
  market: Trade[]
  climate: Climate
}
export interface Trade {
  site: Site
  good: Good
  cents: number
  quantity: number
}
export interface Climate {
  rain: number
  heat: boolean
  outage: boolean
  roadDelay: boolean
}

export function lot(good: Good, quantity: number): Lot {
  return { good, quantity, remaining: life[good] * 4 }
}

function depot(): Facility {
  return {
    stock: [],
    machines: {},
    tariff: 0,
    cooling: false,
    assets: Object.fromEntries(assets.map((k) => [k, 0])) as Record<Asset, number>,
  }
}

export function at(f: Firm, site: string): Facility {
  const d = f.depots[site]
  if (!Object.hasOwn(f.depots, site) || !d) throw new RangeError("Unknown site")
  return d
}

function startup(seat: number, f: Setup["firms"][number], setup: Setup): Firm {
  const depots: Record<string, Facility> = Object.fromEntries(setup.sites.map((s) => [s.id, depot()]))
  const result = {
    seat,
    cash: f.cashCents,
    creditLimitCents: f.creditLimitCents ?? 120000,
    debt: f.debtCents ?? 0,
    depots,
    accrued: 0,
    receipts: (f.receivables ?? []).map((x) => ({ due: x.dueTick, cents: x.cents })),
  }
  for (const entry of f.depots) {
    const d = at(result, entry.site)
    d.tariff = entry.tariffCents ?? 0
    d.cooling = entry.cooling ?? false
    d.stock = (entry.stock ?? []).map((x) => ({
      good: x.good,
      quantity: x.quantity,
      remaining: (x.remainingTicks ?? life[x.good]) * 4,
    }))
    installAssets(d, entry)
  }
  return result
}

function installAssets(d: Facility, entry: Setup["firms"][number]["depots"][number]) {
  for (const x of entry.assets ?? []) {
    d.assets[x.asset] = x.count
    if (x.asset !== "truck") {
      for (let slot = 0; slot < x.count; slot++) install(d, x.asset, x.conditionBps?.[slot])
    }
  }
}

export function initialize(seed: number, participants: number, scenario: Scenario = []) {
  return materialize(classic(seed, participants, scenario))
}

export function materialize(validated: Manifest): World {
  const initial = structuredClone(validated)
  const { seed, setup } = initial
  const w: World = {
    initial,
    trucks: [],
    waterBudget: emptyWaterBudget(),
    version: rulesVersion,
    seed,
    tick: 0,
    firms: setup.firms.map((f, i) => startup(i, f, setup)),
    events: [],
    jobs: [],
    nextJob: 1,
    pressure: {},
    shipments: [],
    market: [],
    externalCash: 0,
    water: setup.water.initial,
    outageUntil: setup.climate?.initialOutageTicks ?? 0,
    climate: {
      rain: 0,
      heat: false,
      outage: Boolean(setup.climate?.initialOutageTicks),
      roadDelay: false,
    },
  }
  for (const [owner, f] of setup.firms.entries()) {
    for (const d of f.depots) {
      const n = at(firm(w, owner), d.site).assets.truck
      for (let slot = 0; slot < n; slot++) addTruck(w, owner, d.site, d.trucks?.[slot])
    }
  }
  return w
}

function interventions(w: World): void {
  for (const e of w.initial.setup.interventions ?? []) {
    if (e.tick !== w.tick) continue
    if (e.type === "outage") {
      w.outageUntil = Math.max(w.outageUntil, w.tick + e.duration)
      w.climate.outage = true
      w.events.push({ seat: null, kind: "outage", duration: e.duration })
    } else {
      const removed = Math.floor((w.water * e.percent) / 100)
      w.water -= removed
      w.events.push({ seat: null, kind: "waterCut", removed })
    }
  }
}

export function calendar(w: World) {
  const c = w.initial.setup.climate
  const q = (w.tick + ((c?.startDay ?? 1) - 1) * 4 + (c?.startQuarter ?? 0)) % 1460
  const day = Math.floor(q / 4) + 1
  return { day, quarter: q % 4, dry: day <= (c?.dryDays ?? 120) }
}

function risks(w: World) {
  const { dry } = calendar(w)
  const c = w.initial.setup.climate ?? {}
  return {
    dry,
    rain: c.rainBps ?? (dry ? 600 : 2800),
    heat: c.heatBps ?? (dry ? 4800 : 1200),
    outage: c.outageBps ?? 120,
    road: c.roadDelayBps ?? 1200,
  }
}

export function weather(w: World): void {
  const c = risks(w)
  const rain = draw(w, "rain") < c.rain / 10000 ? 5 : 0
  if (draw(w, "grid") < c.outage / 10000) w.outageUntil = Math.max(w.outageUntil, w.tick + 8)
  w.climate = {
    rain,
    heat: draw(w, "heat") < c.heat / 10000,
    roadDelay: draw(w, "road") < c.road / 10000,
    outage: w.tick < w.outageUntil,
  }
  const waterAdded = fillBasin(w, rain, c.dry)
  interventions(w)
  w.events.push({
    seat: null,
    kind: "weather",
    ...w.climate,
    waterAdded,
    inflow: w.waterBudget.inflow,
    overflow: w.waterBudget.overflow,
  })
}

export function quantity(f: Facility, good: Good): number {
  return f.stock.reduce((n, l) => n + (l.good === good ? l.quantity : 0), 0)
}

// First expiry, first out. A partial sale inherits its original remaining life.
export function remove(f: Facility, good: Good, amount: number): Lot[] {
  const out: Lot[] = []
  for (const l of f.stock.toSorted((a, b) => a.remaining - b.remaining)) {
    if (l.good !== good || !amount) continue
    const n = Math.min(l.quantity, amount)
    out.push({ ...l, quantity: n })
    l.quantity -= n
    amount -= n
  }
  if (amount) throw new Error("internal stock mismatch")
  f.stock = f.stock.filter((l) => l.quantity > 0)
  return out
}

export function payment(w: World, f: Firm, cents: number): void {
  f.cash -= cents
  w.externalCash += cents
}

export function money(w: World): number {
  return (
    w.externalCash +
    w.firms.reduce((n, f) => n + f.cash + f.receipts.reduce((r, x) => r + x.cents, 0), 0)
  )
}

export function validate(w: World): boolean {
  return w.firms.every(
    (f) =>
      Number.isSafeInteger(f.cash) &&
      f.cash >= 0 &&
      Number.isSafeInteger(f.debt) &&
      w.initial.setup.sites.every(({ id: s }) =>
        at(f, s).stock.every((l) => l.quantity > 0 && l.remaining > 0 && goods.includes(l.good)),
      ),
  )
}

export function firm(w: World, seat: number): Firm {
  const f = w.firms[seat]
  if (!f) throw new RangeError("unknown seat")
  return f
}
