import { bindOutageStock } from "./cold-cover.ts"
import { allocate } from "./rights.ts"
import { hailEvents } from "./hail.ts"
import { fillBasin } from "./hydrology.ts"
import { weather } from "./weather.ts"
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

// Phase order is observable. A water cut applies to the refilled basin,
// then rights are revised before any participant can withdraw.
export function openEnvironment(w: World) {
  const previousOutage = w.climate.outage
  const dry = weather(w)
  const waterAdded = fillBasin(w, w.climate.rain, dry)
  interventions(w)
  bindOutageStock(w, previousOutage)
  allocate(w)
  hailEvents(w)
  w.events.push({
    seat: null,
    kind: "weather",
    ...w.climate,
    waterAdded,
    inflow: w.waterBudget.inflow,
    overflow: w.waterBudget.overflow,
  })
}
