import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { readWorld } from "../scripts/definition.ts"
import { advance, createWorld, observe, materialize, type Plan, type World } from "../src/engine.ts"
import { verifyPlots } from "../src/domain/plot-audit.ts"

const site = "terrace"
const first = { type: "start", site, slot: 0, water: 0, recipe: "cereal" } as const
const second = { ...first, slot: 1 }

function run(initial: World, actions: Plan["actions"], ticks: number) {
  let w = Effect.runSync(advance(initial, [{ seat: 0, tick: initial.tick, actions }]))
  while (w.tick < initial.tick + ticks) w = Effect.runSync(advance(w, []))
  return w
}

await test("Rotation effects follow carried pools, including across a JSON restart, without a history bonus", () => {
  const initial = materialize(readWorld("worlds/rotation.yaml"))
  const previous = run(initial, [first, { ...second, recipe: "pulse" }], 1460)
  const resumed = JSON.parse(JSON.stringify(previous)) as World
  const next = run(resumed, [first, second], 448)
  const [a, b] = next.plots.map((p) => p.history.at(-1)?.quantity)
  assert(a !== undefined && b !== undefined && a < b)
  const left = previous.plots[0],
    right = previous.plots[1]
  assert(left && right)
  right.soil = structuredClone(left.soil)
  right.moisture = left.moisture
  const equal = run(previous, [first, second], 448)
  assert.deepEqual(
    equal.plots.slice(0, 2).map((p) => p.history.at(-1)?.quantity),
    [a, a],
  )
})

await test("N flows reconcile by plot and sampling is private, repeatable and isolated from true state", () => {
  const opening = readWorld("worlds/rotation.yaml")
  const w = Effect.runSync(createWorld(opening))
  const sample = { site, asset: "field", slot: 1, type: "sample_soil" } as const
  const pulse = { ...first, recipe: "pulse" } as const
  const after = run(w, [{ ...sample, type: "fertilize", grams: 600 }, sample, sample, pulse], 1)
  const view = observe(after, 0)
  const readings = view.events.filter((e) => e.kind === "soilSample")
  assert.equal(readings.length, 2)
  assert.deepEqual(readings[0], readings[1])
  assert(!("soil" in (view.plots[1] ?? {})))
  assert.deepEqual(observe(after, 1).plots, [])
  const [a, b] = after.plots
  assert(a && b && verifyPlots(w, after))
  assert(a.soil.cropFixedGrams > 0)
  a.soil.cropFixedGrams--
  assert(!verifyPlots(w, after))
  a.soil.cropFixedGrams++
  a.soil.releaseCarry++
  assert(!verifyPlots(w, after))
  a.soil.releaseCarry--
  a.soil.mineralNGrams++
  b.soil.mineralNGrams--
  assert(!verifyPlots(w, after))
})

await test("Late nitrogen cannot restore missed growth intervals", () => {
  const initial = materialize(readWorld("worlds/rotation.yaml"))
  const p = initial.plots[0]
  assert(p)
  p.soil.mineralNGrams = 0
  p.soil.organicNGrams = 0
  const buy = { type: "fertilize", asset: "field", slot: 0, site, grams: 2800 } as const
  const early = run(initial, [buy, first], 448)
  const late = run(run(initial, [first], 447), [buy], 1)
  assert.equal(early.plots[0]?.history[0]?.quantity, 140)
  assert.equal(late.plots[0]?.history[0]?.quantity, 0)
  assert(late.plots[0].soil.mineralNGrams > 2700)
})
