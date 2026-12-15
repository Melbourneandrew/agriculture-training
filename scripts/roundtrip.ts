/** A fixed action trace for an operator's local world. No decisions run on the server. */
import { Effect } from "effect"
import { advance, materialize } from "../src/engine.ts"
import { readWorld } from "./definition.ts"

import { trace } from "./roundtrip-plan.ts"

let world = materialize(readWorld("worlds/roundtrip.yaml"))
for (const actions of trace) {
  world = Effect.runSync(advance(world, [{ tick: world.tick, seat: 0, actions }]))
  const truck = world.trucks[0]
  const firm = world.firms[0]
  if (!truck || !firm) throw new Error("Missing opening fleet or firm")
  console.log(
    JSON.stringify({
      tick: world.tick,
      cashCents: firm.cash,
      millConditionBps: firm.depots.mill?.machines.mill?.[0]?.conditionBps,
      location: truck.site ?? "in transit",
      km: truck.odometerKm,
      fuelLitres: truck.fuelLitres,
      truckConditionBps: truck.conditionBps,
      townStock: firm.depots.town?.stock,
      rejected: world.events.filter((e) => e.kind === "rejected").map((e) => e.reason),
      conversions: world.events.filter((e) => e.kind === "conversion"),
    }),
  )
}
