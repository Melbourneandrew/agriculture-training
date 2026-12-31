import { inWindow } from "../core/schedule.ts"
import { fleetRules } from "./fleet-rules.ts"
import type { Trip, Truck } from "./fleet.ts"
import type { World } from "./world.ts"

type Lane = Pick<Trip, "from" | "to">
export function closure(w: World, lane: Lane) {
  return w.initial.setup.commerce?.washouts?.find(
    (c) => c.from === lane.from && c.to === lane.to && inWindow(w.tick, c.tick, c.closedTicks),
  )
}

function fuel(km: number, loaded: boolean) {
  const rate = loaded ? fleetRules.loadedLitresPer100Km : fleetRules.emptyLitresPer100Km
  return Math.ceil((km * rate) / 100)
}

// Retain the completed distance at the junction. Round cumulatively over the
// whole journey, including the detour, so the split never charges a second litre.
export function progress(p: Trip, tick: number) {
  const start = p.change?.resume ?? p.departed
  const completed = p.change?.completedKm ?? 0
  const km =
    completed + Math.floor(((p.distanceKm - completed) * Math.max(0, tick - start)) / (p.due - start))
  return { km, litres: fuel(km, p.loaded) }
}

export function interrupted(w: World, t: Truck, p: Trip): Trip {
  const c = closure(w, p)
  if (!c || c.tick !== w.tick || p.change) return p
  const { km, litres } = progress(p, w.tick)
  const d = c.detour
  if (
    d &&
    d.extraTicks < c.closedTicks &&
    fuel(p.distanceKm + d.extraKm, p.loaded) - litres <= t.fuelLitres &&
    (p.due + d.extraTicks - w.tick) * fleetRules.wearBpsPerTick <= t.conditionBps
  ) {
    return {
      ...p,
      due: p.due + d.extraTicks,
      distanceKm: p.distanceKm + d.extraKm,
      change: { kind: "detour", tick: w.tick, completedKm: km, resume: w.tick, previousDue: p.due },
    }
  }
  return {
    ...p,
    due: p.due + c.closedTicks,
    change: {
      kind: "wait",
      tick: w.tick,
      completedKm: km,
      resume: w.tick + c.closedTicks,
      previousDue: p.due,
    },
  }
}
