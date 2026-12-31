// Opt-in long run. Simulate persistence separately from replaying the entire action log.
import assert from "node:assert/strict"
import { Effect } from "effect"
import { advance, materialize, resume, rulesVersion, type Action, type Plan } from "../src/engine.ts"
import { project } from "../src/runtime/observation.ts"
import { valley, warmup } from "../src/runtime/valley.ts"

const horizon = 150_000
const checkpoints = new Set([4095, 4096, 4097, horizon])
const steps: Plan[][] = []
const sample: Action = { type: "sample_soil", site: "riverbend", asset: "field", slot: 0 }
let world = materialize(valley)
let view = project(world)
for (let tick = 0; tick < horizon; tick++) {
  const actions = warmup[tick] ?? (tick % 149 === 0 ? [sample] : [])
  const plans = actions.length ? [{ seat: 0, tick, actions }] : []
  steps.push(plans)
  world = Effect.runSync(advance(world, plans))
  view = project(world, view)
  assert.equal(view.tick, tick + 1)
  assert.ok(view.history.length <= 96 && view.log.length <= 300)
  if (tick % 2000 === 0) {
    world = JSON.parse(JSON.stringify(world)) as typeof world
    view = JSON.parse(JSON.stringify(view)) as typeof view
  }
  if (checkpoints.has(world.tick)) {
    const log = { version: rulesVersion, tick: world.tick, initial: valley, steps }
    const replayed = Effect.runSync(resume(JSON.parse(JSON.stringify(log))))
    assert.deepEqual(replayed.world, world)
    console.log("Replay matched at tick", world.tick)
  }
}
