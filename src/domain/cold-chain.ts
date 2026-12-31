import type { ColdChain } from "./commerce.ts"
import { hoursPerTick } from "./calendar.ts"
import { grams } from "./materials.ts"
import { thermalScale, type Lot, type World } from "./world.ts"

// Synthetic first-order thermal response over a six-hour interval. The trapezoid
// integrates excess temperature above the refrigerated reference, in tenths °C·h.
// This is a contract quality specification, never a food-safety threshold.
function exposed(lot: Lot, rule: ColdChain, protectedUnit: boolean) {
  const state = lot.thermal
  const reference = rule.coldDeciC * thermalScale
  const old = (state?.tempDeciC ?? rule.coldDeciC) * thermalScale + (state?.tempRemainder ?? 0)
  const target = protectedUnit ? reference : rule.ambientDeciC * thermalScale
  const next = old + Math.round(((target - old) * rule.responseBps) / 10000)
  const previous = (state?.doseDeciCHours ?? 0) * thermalScale + (state?.doseRemainder ?? 0)
  const dose = previous + (hoursPerTick / 2) * (old + next - 2 * reference)
  return thermalReading(next, dose)
}

function thermalReading(next: number, dose: number) {
  // Floor, including below zero. A whole-unit rejection threshold then remains exact.
  const tempDeciC = Math.floor(next / thermalScale)
  const doseDeciCHours = Math.floor(dose / thermalScale)
  const tempRemainder = next - tempDeciC * thermalScale
  const doseRemainder = dose - doseDeciCHours * thermalScale
  return {
    tempDeciC,
    doseDeciCHours,
    ...(tempRemainder ? { tempRemainder } : {}),
    ...(doseRemainder ? { doseRemainder } : {}),
  }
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
    interrupted: avoidable && lot.outageStock ? ctx.interrupted : 0,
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
