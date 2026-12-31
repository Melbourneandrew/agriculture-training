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
function decision(w: World, tick: number) {
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule?.cover || !w.climate.outage) return undefined
  const policy = rule.cover
  const lostUnits = eligibleUnits(w, rule)
  const cents = Math.min(policy.limitCents, lostUnits * policy.unitCents - policy.deductibleCents)
  if (!(cents > 0) || !Number.isSafeInteger(cents)) return undefined
  const lossId = ["cold", policy.seat, policy.site, rule.good, tick].join("/")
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
  if (w.coldCase || w.initial.setup.commerce?.coldChain?.cover?.seat !== f.seat) return
  const result = decision(w, w.tick)
  if (!result) return
  const { lossId, lostUnits, due, cents } = result
  w.coldCase = result
  f.receipts.push({ lossId, due, cents })
  w.externalCash -= cents
  w.events.push({ kind: "coldAward", seat: f.seat, lossId, lostUnits, due, cents })
}

export function verifyLoss(before: World, after: World) {
  const expected = before.coldCase ?? decision(after, before.tick)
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
  if (!claim) return { coldCover: { ...terms, status: "available" as const } }
  const { lossId, lostUnits, cents, due, settled } = claim
  const status = settled ? ("settled" as const) : ("receivable" as const)
  return { coldCover: { ...terms, status, lossId, lostUnits, cents, due } }
}
