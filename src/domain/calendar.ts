import type { World } from "./world.ts"
export function calendar(w: World) {
  const c = w.initial.setup.climate
  const q = (w.tick + ((c?.startDay ?? 1) - 1) * 4 + (c?.startQuarter ?? 0)) % 1460
  const day = Math.floor(q / 4) + 1
  return { day, quarter: q % 4, dry: day <= (c?.dryDays ?? 120) }
}
