import { Equal } from "effect"
import type { ColdChain } from "./commerce.ts"
import { runChillers } from "./equipment.ts"
import { grams } from "./materials.ts"
import { at, type Lot, type Firm, type World } from "./world.ts"

// Synthetic first-order thermal response over a six-hour interval. The trapezoid
// integrates excess temperature above the refrigerated reference, in tenths °C·h.
// This is a contract quality specification, never a food-safety threshold.
function exposed(lot: Lot, rule: ColdChain, protectedUnit: boolean) {
  const old = lot.thermal?.tempDeciC ?? rule.coldDeciC
  const target = protectedUnit ? rule.coldDeciC : rule.ambientDeciC
  const tempDeciC = old + Math.round(((target - old) * rule.responseBps) / 10000)
  const doseDeciCHours = (lot.thermal?.doseDeciCHours ?? 0) + 3 * (old + tempDeciC - 2 * rule.coldDeciC)
  return { tempDeciC, doseDeciCHours }
}

// How many units *would* have been cooled in the absence of the outage?
// Use the real dispatch rules against copied machine counters, never spend cash.
export function interruptedCapacity(w: World, f: Firm, site: string) {
  const cover = w.initial.setup.commerce?.coldChain?.cover
  if (!w.climate.outage || w.coldCase || cover?.seat !== f.seat || cover.site !== site) return 0
  const d = at(f, site)
  if (!d.cooling) return 0
  const copy = { ...d, machines: structuredClone(d.machines) }
  return runChillers(w, copy, Math.floor(f.cash / 65)) * 40
}

type Portion = {
  seat: number
  place: string
  truck: number | undefined
  loss: number
  interrupted: number
}

function exposure(w: World, lot: Lot, ctx: Portion) {
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule || rule.good !== lot.good) return undefined
  const thermal = exposed(lot, rule, ctx.loss === 1)
  const failed = thermal.doseDeciCHours >= rule.rejectDeciCHours
  const avoidable =
    failed && lot.remaining > 1 && exposed(lot, rule, true).doseDeciCHours < rule.rejectDeciCHours
  return {
    thermal,
    cause: failed ? "temperature" : "expiry",
    interrupted: avoidable ? ctx.interrupted : 0,
  }
}
export function agePortion(w: World, lot: Lot, ctx: Portion): Lot | undefined {
  const evidence = exposure(w, lot, ctx)
  if (evidence?.cause !== "temperature" && lot.remaining > ctx.loss) {
    if (evidence) lot.thermal = evidence.thermal
    lot.remaining -= ctx.loss
    return lot
  }
  w.events.push({
    seat: ctx.seat,
    kind: "spoilage",
    place: ctx.place,
    ...(ctx.truck === undefined ? {} : { truck: ctx.truck }),
    good: lot.good,
    quantity: lot.quantity,
    grams: grams(lot.good, lot.quantity),
    ...evidence,
  })
  return undefined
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
  if (!policy || !w.climate.outage) return 0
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
  if (!rule?.cover) return undefined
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
