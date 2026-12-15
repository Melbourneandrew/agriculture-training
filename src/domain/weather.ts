import { draw } from "../core/kernel.ts"
import { fillBasin } from "./hydrology.ts"
import type { World } from "./world.ts"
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
