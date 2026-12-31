import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { readWorld } from "../scripts/definition.ts"
import { advance, createWorld, observe, type Action, type World } from "../src/engine.ts"
import { verifyPlots } from "../src/domain/plot-audit.ts"

const initial = readWorld("worlds/rotation.yaml")
const site = "terrace"
function run(w: World, actions: readonly Action[], count: number) {
  let next = Effect.runSync(advance(w, [{ seat: 0, tick: w.tick, actions }]))
  while (next.tick < w.tick + count) next = Effect.runSync(advance(next, []))
  return next
}

await test("Bloom frost affects one fruit crop, independently of hail passage, maturity and recovery", () => {
  function pick(startDay: number) {
    const setup = {
      ...initial.setup,
      agronomy: { bloomStartDay: 365, bloomDays: 60, frostLossBps: 5000 },
      water: { ...initial.setup.water, pulses: [{ tick: 18, plotUnits: 10, basinUnits: 0 }] },
      climate: {
        ...initial.setup.climate,
        startDay,
        episodes: [{ type: "frost", startTick: 1, durationTicks: 64 }],
        hailFronts: [
          {
            id: "front",
            warnings: [],
            passages: [{ site, arrivalMinute: 500, clearMinute: 1800, lossBps: 5000 }],
          },
        ],
      },
    } as const
    const w = Effect.runSync(createWorld({ ...initial, setup }))
    const first = run(w, [{ type: "start", site, slot: 1, recipe: "picking" }], 2)
    assert.equal(
      observe(first, 1).events.some((e) => e.kind === "cropHail" || e.kind === "bloomFrost"),
      false,
    )
    const after = run(first, [], 35)
    assert(!after.events.some((e) => e.kind === "bloomFrost"))
    return after.plots.find((p) => p.asset === "orchard" && p.slot === 1)
  }
  const outside = pick(60),
    inside = pick(1)
  assert(inside && outside)
  assert.deepEqual(inside.orchard, outside.orchard)
  assert.equal(inside.frostExpires, undefined)
  assert.deepEqual([outside.history[0]?.quantity, inside.history[0]?.quantity], [20, 10])
})

await test("Only excess water exports nitrogen and even a balanced fabricated export fails verification", () => {
  const setup = {
    ...initial.setup,
    agronomy: { leachingBps: 10000 },
    climate: { rainBps: 0, heatBps: 0 },
    water: {
      ...initial.setup.water,
      deliveryBps: 10000,
      pulses: [{ tick: 0, plotUnits: 10, basinUnits: 0 }],
    },
  }
  const w = Effect.runSync(createWorld({ ...initial, setup }))
  const after = run(
    w,
    [
      { type: "fertilize", site, asset: "field", slot: 0, grams: 400 },
      { type: "start", site, recipe: "cereal", slot: 0, water: 30 },
    ],
    1,
  )
  const [a, b] = after.plots
  assert(a && b)
  assert.equal(b.soil.flow.leached, undefined)
  assert.equal(a.soil.flow.leached, 1500)
  assert.equal(a.soil.mineralNGrams + a.soil.cropNGrams, 1500)
  assert(!("soil" in (observe(after, 0).plots[0] ?? {})))
  a.soil.flow.leached++
  a.soil.mineralNGrams--
  assert(!verifyPlots(w, after))
})

await test("Waiting holds one wet field while proceeding penalizes only the following harvest", () => {
  const setup = {
    ...initial.setup,
    agronomy: { compactionBps: 1000 },
    climate: { rainBps: 0, heatBps: 0 },
    water: { ...initial.setup.water, pulses: [{ tick: 447, plotUnits: 25, basinUnits: 0 }] },
  }
  const w = Effect.runSync(createWorld({ ...initial, setup }))
  const cereal = { type: "start", site, recipe: "cereal", water: 8 } as const
  const due = run(
    w,
    [
      { ...cereal, slot: 0, harvestPolicy: "wait" },
      { ...cereal, slot: 1, harvestPolicy: "proceed" },
    ],
    448,
  )
  assert.equal(due.jobs[0]?.due, 449)
  assert.equal(due.plots[1]?.compactionBps, 1000)
  const prior = run(due, [], 4)
  assert.equal(prior.plots[0]?.compactionBps, undefined)
  const next = run(
    prior,
    [
      { ...cereal, slot: 0 },
      { ...cereal, slot: 1 },
    ],
    448,
  )
  const [a, b] = next.plots
  assert(a && b)
  const [first, second] = a.history
  const [fast, damaged] = b.history
  assert(first && second && fast && damaged)
  assert.equal(first.quantity, fast.quantity)
  assert.equal(first.tick, 452)
  assert.equal(fast.tick, 448)
  assert(second.quantity > damaged.quantity)
  assert.equal(b.compactionBps, undefined)
})
