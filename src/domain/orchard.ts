// Synthetic perennial stand. One tick represents six hours. Mechanical service
// does not affect tree age, stored reserves or the interval between harvests.
import { yearTicks, daysPerYear, ticksPerDay } from "./calendar.ts"
const pickingTicks = 36

export const orchardRules = {
  yearTicks,
  firstAgeTicks: 2 * yearTicks,
  fullAgeTicks: 4 * yearTicks,
  firstYieldBps: 2500,
  fullReservesBps: 10000,
  minimumReservesBps: 2500,
  recoveryTicks: yearTicks - pickingTicks,
  harvestCostBps: 4200,
  maximumStressCostBps: 2800,
  idleGainBps: 3,
  hotIdleGainBps: 1,
} as const

export interface Orchard {
  ageTicks: number
  reservesBps: number
  recoveryTicks: number
}

function within(value: number, max: number): boolean {
  return Number.isSafeInteger(value) && value >= 0 && value <= max
}

export function goodOrchard(o: Orchard): boolean {
  return (
    within(o.ageTicks, Number.MAX_SAFE_INTEGER) &&
    within(o.reservesBps, orchardRules.fullReservesBps) &&
    within(o.recoveryTicks, orchardRules.recoveryTicks)
  )
}

export function newOrchard(options: Partial<Orchard> = {}): Orchard {
  const stand = {
    ageTicks: options.ageTicks ?? 0,
    reservesBps: options.reservesBps ?? orchardRules.fullReservesBps,
    recoveryTicks: options.recoveryTicks ?? 0,
  }
  if (!goodOrchard(stand)) throw new RangeError("Invalid orchard starting conditions")
  return stand
}

export function canPick(o: Orchard): boolean {
  return (
    o.ageTicks >= orchardRules.firstAgeTicks &&
    o.reservesBps >= orchardRules.minimumReservesBps &&
    o.recoveryTicks === 0
  )
}

// Potential for the current harvest. The caller also applies current water
// and nutrient constraints, then debits reserves for the following season.
export function orchardFactor(o: Orchard): number {
  if (!canPick(o)) return 0
  const { firstAgeTicks, fullAgeTicks, firstYieldBps, fullReservesBps } = orchardRules
  const maturity = Math.min(1, (o.ageTicks - firstAgeTicks) / (fullAgeTicks - firstAgeTicks))
  const bearing = firstYieldBps + maturity * (10000 - firstYieldBps)
  return (bearing / 10000) * (o.reservesBps / fullReservesBps)
}

// Synthetic effective fruit loss is specified separately from flower mortality.
// Injury expires at the next annual bloom even when the grower skips picking.
export function bloomExpiry(day: number, quarter: number, tick: number, start: number, days: number) {
  const elapsedDays = (day - start + daysPerYear) % daysPerYear
  if (elapsedDays >= days) return undefined
  return tick + yearTicks - elapsedDays * ticksPerDay - quarter
}

export function progressOrchard(o: Orchard, active: boolean, heat: boolean): void {
  o.ageTicks = Math.min(Number.MAX_SAFE_INTEGER, o.ageTicks + 1)
  if (active) return
  o.recoveryTicks = Math.max(0, o.recoveryTicks - 1)
  const gain = heat ? orchardRules.hotIdleGainBps : orchardRules.idleGainBps
  o.reservesBps = Math.min(orchardRules.fullReservesBps, o.reservesBps + gain)
}

// Even a failed crop occupies its picking window. Reserves are a bounded
// condition index, separate from the mass and water ledgers.
export function harvestOrchard(o: Orchard, waterSatisfaction: number): void {
  if (!Number.isFinite(waterSatisfaction)) throw new RangeError("Invalid water satisfaction")
  const deficit = 1 - Math.max(0, Math.min(1, waterSatisfaction))
  const stress = Math.round(deficit * orchardRules.maximumStressCostBps)
  o.reservesBps = Math.max(0, o.reservesBps - orchardRules.harvestCostBps - stress)
  o.recoveryTicks = orchardRules.recoveryTicks
}
