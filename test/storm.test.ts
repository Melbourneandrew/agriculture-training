import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { advance, createWorld, materialize, observe, replay, type Plan } from "../src/engine.ts"
import { readWorld } from "../scripts/definition.ts"

await test("A hidden storm delays dispatch and spills water, then replays the same heatwave", () => {
  const initial = readWorld("worlds/storm.yaml")
  const climate = initial.setup.climate
  assert(climate?.episodes)
  const control = (episodes: typeof climate.episodes) => ({
    ...initial,
    setup: { ...initial.setup, climate: { ...climate, episodes } },
  })
  const steps: Plan[][] = Array.from({ length: 13 }, () => [])
  steps[1] = [
    {
      seat: 0,
      tick: 1,
      actions: [
        { type: "ship", site: "farm", to: "town", good: "grain", quantity: 6, carrier: 0, maxFee: 0 },
      ],
    },
  ]
  let wet = materialize(initial)
  let clear = materialize(control([]))
  const hotTicks: number[] = []
  for (const [tick, plans] of steps.entries()) {
    if (tick <= 1) assert.deepEqual(observe(wet, 0), observe(clear, 0))
    wet = Effect.runSync(advance(wet, plans))
    clear = Effect.runSync(advance(clear, plans))
    if (tick === 1) {
      assert.equal(wet.shipments[0]?.due, 4)
      assert.equal(clear.shipments[0]?.due, 3)
      assert.equal(wet.water, 10)
    }
    if (tick === 2) {
      assert.equal(wet.water, 15)
      assert.equal(wet.waterBudget.overflow, 5)
      assert.equal(clear.water, 0)
    }
    if (wet.climate.episode === "heatwave") hotTicks.push(tick)
  }
  assert.deepEqual(hotTicks, [8, 9, 10, 11])
  const log = { version: initial.ruleset, initial, steps, tick: steps.length }
  assert.deepEqual(Effect.runSync(replay(JSON.parse(JSON.stringify(log)))), wet)
  const overlap = [...climate.episodes, { type: "drySpell" as const, startTick: 11, durationTicks: 2 }]
  assert.equal(Effect.runSync(Effect.flip(createWorld(control(overlap))))._tag, "InvalidSetup")
})
