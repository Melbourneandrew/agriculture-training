import type { World } from "./world.ts"

// Fixed by the agricultural ruleset. Wall-clock pacing belongs to the host.
export const hoursPerTick = 6
export const minutesPerTick = hoursPerTick * 60
export const ticksPerDay = 24 / hoursPerTick
export const daysPerYear = 365
export const yearTicks = ticksPerDay * daysPerYear

export function calendar(w: World) {
  const c = w.initial.setup.climate
  const q = (w.tick + ((c?.startDay ?? 1) - 1) * ticksPerDay + (c?.startQuarter ?? 0)) % yearTicks
  const day = Math.floor(q / ticksPerDay) + 1
  return { day, quarter: q % ticksPerDay, dry: day <= (c?.dryDays ?? 120) }
}
