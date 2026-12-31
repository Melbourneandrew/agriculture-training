import { calendar } from "./calendar.ts"
import { activeWindow } from "../core/schedule.ts"
import { draw } from "../core/kernel.ts"
import type { Episode } from "./setup.ts"
import type { Climate, World } from "./world.ts"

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
    case "frost":
      weather.heat = false
      break
    case "heatwave":
      weather.heat = true
      break
  }
}

export function weather(w: World) {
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
  const episode = config?.episodes?.find((e) => activeWindow(e, seed, w.tick, "episode"))
  if (episode) applyEpisode(w.climate, episode.type)
  return c.dry
}
