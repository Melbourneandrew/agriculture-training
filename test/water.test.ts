import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { advance, materialize, observe } from "../src/engine.ts"
import { verifyWater, soilMoisture } from "../src/domain/hydrology.ts"
import { classic } from "../src/domain/setup.ts"

await test("A saturated field and a full basin account separately for rain, pumping and withdrawals", () => {
  const spec = classic(79, 2, [{ type: "waterCut", tick: 0, percent: 10 }])
  const initial = materialize({
    ...spec,
    setup: {
      ...spec.setup,
      water: { initial: 100, capacity: 100, catchment: 2 },
      climate: { rainBps: 10000, dryDays: 365 },
    },
  })
  const next = Effect.runSync(
    advance(initial, [
      {
        tick: 0,
        seat: 0,
        actions: [
          { type: "build", site: "valley", asset: "field" },
          { type: "build", site: "valley", asset: "barn" },
          { type: "start", site: "valley", recipe: "cereal" },
          { type: "start", site: "valley", recipe: "milking" },
          { type: "irrigate", job: 1, quantity: 30 },
        ],
      },
    ]),
  )
  const b = next.waterBudget
  assert.equal(next.water, 100 - 10 - 30 - 3 - 30)
  assert.equal(b.overflow, 10)
  assert.equal(b.processUse, 3)
  assert.equal(b.conveyanceLoss, 9)
  assert.equal(b.irrigationRunoff, 21)
  assert(Math.abs(b.rainRunoff - b.fieldRain) < 1e-10)
  assert(b.evapotranspiration > 0)
  const owner = observe(next, 0)
  const pump = owner.events.find((e) => e.kind === "pump")
  assert(pump && !("delivered" in pump) && !("loss" in pump))
  assert(!("waterBudget" in owner))
  assert(!observe(next, 1).events.some((e) => e.kind === "pump"))
  assert(verifyWater(initial, next))
  assert(!verifyWater(initial, { ...next, water: next.water + 1 }))
  assert(!verifyWater(initial, { ...next, waterBudget: { ...b, rainRunoff: 0 } }))
})

await test("Residual field water crosses harvest, idle evaporation and a zero-withdrawal restart exactly once", () => {
  const spec = classic(91, 1)
  const start = materialize({
    ...spec,
    setup: {
      ...spec.setup,
      climate: { rainBps: 0, heatBps: 0 },
      water: { initial: 30, capacity: 30, catchment: 0 },
    },
  })
  const first = Effect.runSync(
    advance(start, [
      {
        seat: 0,
        tick: 0,
        actions: [
          { type: "build", site: "valley", asset: "field" },
          { type: "start", site: "valley", recipe: "cereal" },
        ],
      },
    ]),
  )
  const job = first.jobs[0]
  assert(job)
  let harvested = first
  while (harvested.tick < job.due) harvested = Effect.runSync(advance(harvested, []))
  const residual = harvested.plots[0]?.moisture
  assert(residual !== undefined && residual > 0.03)
  assert.equal(harvested.jobs.length, 0)
  const idle = Effect.runSync(advance(harvested, []))
  assert.equal(idle.waterBudget.idleEvaporation, 0.03)
  assert.equal(idle.plots[0]?.moisture, residual - 0.03)
  const second = Effect.runSync(
    advance(idle, [
      {
        seat: 0,
        tick: idle.tick,
        actions: [{ type: "start", site: "valley", recipe: "pulse", water: 0 }],
      },
    ]),
  )
  const next = second.jobs[0]
  const plot = second.plots[0]
  assert(next && plot)
  assert.equal(second.water, 0)
  assert.equal(plot.moisture, 0)
  assert.equal(soilMoisture(second, plot), next.moisture)
  assert(next.actual > 0)
  assert(Math.abs(next.moisture + next.actual - (residual - 0.03)) < 1e-10)
  plot.moisture = next.moisture
  assert(!verifyWater(idle, second))
})
