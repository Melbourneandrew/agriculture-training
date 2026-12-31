import { monitor, recordLoss } from "./incident.ts"
import { Equal } from "effect"
import type { ColdChain } from "./commerce.ts"
import { at, firm, type Firm, type Lot, type World } from "./world.ts"

// Bind before participant actions. Adjacent or extended outages are one incident.
export function bindOutageStock(w: World, previousOutage: boolean) {
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule?.cover || (w.tick > 0 && previousOutage === w.climate.outage)) return
  const { seat, site } = rule.cover
  const depot = at(firm(w, seat), site)
  const eligible = w.climate.outage && !w.coldCase && depot.cooling
  markStock(depot.stock, eligible ? rule.good : undefined)
}

function markStock(stock: Lot[], good: Lot["good"] | undefined) {
  for (const lot of stock) {
    if (lot.good === good) lot.outageStock = true
    else delete lot.outageStock
  }
}

export function interruptedCapacity(w: World, f: Firm, site: string, scheduled: number) {
  const cover = w.initial.setup.commerce?.coldChain?.cover
  if (!w.climate.outage || w.coldCase || cover?.seat !== f.seat || cover.site !== site) return 0
  return scheduled
}

function evidenceValid(e: World["events"][number]) {
  const { quantity, interrupted } = e
  return (
    typeof quantity === "number" &&
    typeof interrupted === "number" &&
    Number.isSafeInteger(interrupted) &&
    interrupted >= 0 &&
    interrupted <= quantity
  )
}

function eligibleUnits(w: World, rule: ColdChain) {
  const policy = rule.cover
  if (!policy) return 0
  let total = 0
  for (const e of w.events) {
    if (e.kind !== "spoilage" || e.cause !== "temperature" || e.truck !== undefined) continue
    if (e.place !== policy.site || e.seat !== policy.seat || e.good !== rule.good) continue
    if (!evidenceValid(e)) return Number.NaN
    total += Number(e.interrupted)
  }
  return total
}

// One pre-bound, first qualifying inventory loss. Later incidents cannot reuse
// the cover even after the receivable disappears on settlement.
function decision(w: World, tick: number, filed?: { lostUnits: number; lossId: string }) {
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule?.cover || (!filed && !w.climate.outage)) return undefined
  const policy = rule.cover
  const loss = filed ?? {
    lostUnits: eligibleUnits(w, rule),
    lossId: ["cold", policy.seat, policy.site, rule.good, tick].join("/"),
  }
  const { lostUnits, lossId } = loss
  const cents = Math.min(policy.limitCents, lostUnits * policy.unitCents - policy.deductibleCents)
  if (!(cents > 0) || !Number.isSafeInteger(cents)) return undefined

  return {
    lossId,
    owner: policy.seat,
    lostUnits,
    cents,
    due: tick + 1 + policy.settlementTicks,
    settled: false,
  }
}

export function recognizeLoss(w: World, f: Firm) {
  const rule = w.initial.setup.commerce?.coldChain
  if (rule?.cover?.seat !== f.seat) return
  const alert = monitor(w, f, rule, rule.cover.site)
  if (!w.coldCase) adjudicate(w, f, rule, alert)
}
function adjudicate(w: World, f: Firm, rule: ColdChain, alert: boolean) {
  const loss = w.incident?.loss
  if (loss && loss.filed !== w.tick) return
  const result = decision(w, w.tick, loss)
  if (!result) return
  const { lossId, lostUnits } = result
  if (rule.incident && !loss) {
    recordLoss(w, f, rule.incident, lossId, lostUnits, alert)
    return
  }
  award(w, f, result)
}

function award(w: World, f: Firm, result: NonNullable<World["coldCase"]>) {
  const { lossId, lostUnits, due, cents } = result
  w.coldCase = result
  f.receipts.push({ lossId, due, cents })
  w.externalCash -= cents
  w.events.push({ kind: "coldAward", seat: f.seat, lossId, lostUnits, due, cents })
}

function expectedAward(before: World, after: World) {
  const rule = before.initial.setup.commerce?.coldChain

  const loss = after.incident?.loss
  const authorize = !rule?.incident || loss?.filed === before.tick
  return before.coldCase ?? (authorize ? decision(after, before.tick, loss) : undefined)
}

export function verifyLoss(before: World, after: World) {
  const rule = before.initial.setup.commerce?.coldChain
  if (rule?.incident && !validIncident(before, after, rule.incident)) return false
  const expected = expectedAward(before, after)
  return verifyPayment(before, after, expected)
}
function verifyPayment(before: World, after: World, expected: World["coldCase"]) {
  const awards = after.events.filter((e) => e.kind === "coldAward")
  const paid = after.events.filter((e) => e.kind === "settlement" && e.lossId !== undefined)
  const outstanding = after.firms.flatMap((f) =>
    f.receipts.filter((r) => r.lossId !== undefined).map((r) => ({ ...r, seat: f.seat })),
  )
  if (!expected) return !after.coldCase && awards.length + paid.length + outstanding.length === 0
  const settled = expected.due <= after.tick
  if (!Equal.equals(after.coldCase, { ...expected, settled })) return false
  const { lossId, owner: seat, cents, lostUnits, due } = expected
  const entry = { lossId, seat, cents, due }
  const fresh = before.coldCase ? [] : [{ kind: "coldAward", ...entry, lostUnits }]
  const settlements = due === after.tick ? [{ kind: "settlement", ...entry }] : []
  return (
    Equal.equals(awards, fresh) &&
    Equal.equals(paid, settlements) &&
    Equal.equals(outstanding, settled ? [] : [entry])
  )
}

export function coverView(w: World, seat: number) {
  const rule = w.initial.setup.commerce?.coldChain
  const cover = rule?.cover
  if (!rule || !cover || cover.seat !== seat) return {}
  const { site, unitCents, deductibleCents, limitCents, settlementTicks } = cover
  const terms = { good: rule.good, site, unitCents, deductibleCents, limitCents, settlementTicks }
  const claim = w.coldCase
  if (!claim) return { coldCover: { ...terms, status: pendingStatus(w) } }
  const { lossId, lostUnits, cents, due, settled } = claim
  const status = settled ? ("settled" as const) : ("receivable" as const)
  return { coldCover: { ...terms, status, lossId, lostUnits, cents, due } }
}

function pendingStatus(w: World) {
  const loss = w.incident?.loss
  if (!loss) return "available" as const
  return w.tick > loss.deadline ? ("expired" as const) : ("open" as const)
}

function validIncident(before: World, after: World, t: NonNullable<ColdChain["incident"]>) {
  const prior = before.incident?.loss
  const seat = before.initial.setup.commerce?.coldChain?.cover?.seat
  if (seat === undefined || !verifyFees(after, seat, t)) return false
  if (!prior) return validNotice(before, after, t)
  return validFiling(before, after, t, seat, prior)
}

function validNotice(before: World, after: World, t: NonNullable<ColdChain["incident"]>) {
  const current = after.incident?.loss
  const due = before.coldCase ? undefined : decision(after, before.tick)
  if (!due) return !current
  const armed = after.incident?.readings.at(-1)
  const sensor = armed?.tick === after.tick && armed.alert
  return Equal.equals(current, {
    frame: after.tick,
    deadline: after.tick + t.claimTicks,
    lossId: due.lossId,
    lostUnits: due.lostUnits,
    ...(sensor ? { evidenceId: "sensor/" + due.lossId } : {}),
  })
}
function validFiling(
  before: World,
  after: World,
  t: NonNullable<ColdChain["incident"]>,
  seat: number,
  prior: NonNullable<NonNullable<World["incident"]>["loss"]>,
) {
  const current = after.incident?.loss
  if (before.coldCase || before.tick > prior.deadline) return Equal.equals(prior, current)
  const inspected = after.events.some(
    (e) =>
      e.seat === seat &&
      e.kind === "incidentFee" &&
      e.service === "inspect_loss" &&
      e.cents === t.inspectionCents,
  )
  const expected = { ...prior }
  if (inspected) expected.evidenceId = "inspection/" + prior.lossId
  if (current?.filed !== undefined) {
    if (!expected.evidenceId || !signed(after, seat, expected)) return false
    expected.filed = before.tick
  }
  return Equal.equals(current, expected)
}

function signed(
  w: World,
  seat: number | undefined,
  loss: { lossId: string; evidenceId?: string; lostUnits: number },
) {
  const action = {
    type: "file_loss",
    lossId: loss.lossId,
    evidenceId: loss.evidenceId,
    units: loss.lostUnits,
  }
  return w.events.some((e) => e.seat === seat && e.kind === "executed" && Equal.equals(e.action, action))
}

function verifyFees(w: World, seat: number, t: NonNullable<ColdChain["incident"]>) {
  const costs = new Map([
    ["subscribe_monitor", t.subscriptionCents],
    ["inspect_loss", t.inspectionCents],
    ["rent_backup", t.backupCents],
  ])
  const expected = []
  for (const e of w.events) {
    if (e.kind !== "executed" || e.seat !== seat) continue
    const { type: service, maxCents } = e.action as { type: string; maxCents?: number }
    const cents = costs.get(service)
    if (cents === undefined) continue
    if (maxCents === undefined || cents > maxCents) return false
    expected.push({ seat, kind: "incidentFee", service, cents })
  }
  return Equal.equals(
    expected,
    w.events.filter((e) => e.kind === "incidentFee"),
  )
}
