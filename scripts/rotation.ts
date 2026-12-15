// Operator experiment. No policy code runs inside the engine.
import { Effect } from "effect"
import { advance, materialize, type Plan } from "../src/engine.ts"
import { readWorld } from "./definition.ts"
const site = "terrace"
let w = materialize(readWorld("worlds/rotation.yaml"))
for (let year = 0; year < 3; year++) {
  const actions: Plan["actions"] = [
    { type: "start", site, recipe: "cereal", slot: 0, water: 0 },
    { type: "start", site, recipe: year === 0 ? "pulse" : "cereal", slot: 1, water: 0 },
    { type: "start", site, recipe: "picking", slot: 0 },
    { type: "start", site, recipe: "picking", slot: 1 },
  ]
  for (let tick = 0; tick < 1460; tick++) {
    w = Effect.runSync(advance(w, tick === 0 ? [{ tick: w.tick, seat: 0, actions }] : []))
  }
  for (const p of w.plots) {
    const last = p.history.at(-1)
    console.log(
      JSON.stringify({
        year: year + 1,
        asset: p.asset,
        slot: p.slot,
        harvest: last && last.tick > year * 1460 ? last : null,
        mineralNGrams: p.soil.mineralNGrams,
        organicNGrams: p.soil.organicNGrams,
        moisture: p.moisture,
      }),
    )
  }
}
