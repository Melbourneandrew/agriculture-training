import { draw } from "../core/kernel.ts"
import { fillBasin } from "./hydrology.ts"
import type { Episode } from "./setup.ts"
import type { Climate, World } from "./world.ts"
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

// Key by the earliest onset. Every tick in a window sees the same occurrence and start.
function active(e: Episode, seed: number, tick: number): boolean {
  const latest = e.latestStartTick ?? e.startTick
  if (tick < e.startTick || tick >= latest + e.durationTicks) return false
  const key = { seed, tick: e.startTick }
  if (draw(key, "episode/occurrence") >= (e.chanceBps ?? 10000) / 10000) return false
  const start = e.startTick + Math.floor(draw(key, "episode/onset") * (latest - e.startTick + 1))
  return tick >= start && tick < start + e.durationTicks
}

function applyEpisode(weather: Climate, type: Episode["type"]) {
  weather.episode = type
  switch (type) {
    case "storm":
      weather.rain = 5
      weather.roadDelay = true
      break
    case "drySpell":
      weather.rain = 0
      break
    case "heatwave":
      weather.heat = true
      break
  }
}

export function weather(w: World): void {
  const c = risks(w)
  const config = w.initial.setup.climate
  const seed = config?.seed ?? w.seed
  const clock = { seed, tick: w.tick }
  if (draw(clock, "grid") < c.outage / 10000) w.outageUntil = Math.max(w.outageUntil, w.tick + 8)
  w.climate = {
    rain: draw(clock, "rain") < c.rain / 10000 ? 5 : 0,
    heat: draw(clock, "heat") < c.heat / 10000,
    roadDelay: draw(clock, "road") < c.road / 10000,
    outage: w.tick < w.outageUntil,
  }
  const episode = config?.episodes?.find((e) => active(e, seed, w.tick))
  if (episode) applyEpisode(w.climate, episode.type)
  const waterAdded = fillBasin(w, w.climate.rain, c.dry)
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
