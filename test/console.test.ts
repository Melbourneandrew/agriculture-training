import test from "node:test"
import assert from "node:assert/strict"
import { Effect } from "effect"
import {
  materialize,
  advance,
  resume,
  rulesVersion,
  type Action,
  type Plan,
  type ReplayCursor,
  type World,
} from "../src/engine.ts"
import { project, type Snapshot } from "../src/runtime/observation.ts"
import { valley, warmup } from "../src/runtime/valley.ts"

function createSimulation() {
  let w = materialize(valley)
  let snapshot = project(w)
  const steps: Plan[][] = []
  function act(...actions: Action[]) {
    const plans = actions.length ? [{ tick: w.tick, seat: 0, actions }] : []
    w = Effect.runSync(advance(w, plans))
    steps.push(plans)
    snapshot = project(w, snapshot)
    return snapshot
  }
  for (let t = 0; t < 24; t++) act(...(warmup[t] ?? []))
  function importLog(log: unknown, cursor?: ReplayCursor) {
    let prior: Snapshot | undefined
    function record(value: World) {
      w = value
      snapshot = project(w, prior)
      prior = snapshot
    }
    Effect.runSync(resume(log, cursor, record))
    return snapshot
  }
  return {
    act,
    step: () => act(),
    snapshot: () => snapshot,
    importLog,
    exportLog: () => ({ initial: w.initial, version: rulesVersion, tick: w.tick, steps }),
  }
}

await test("Console rewind drops a trade and preserves the same heatwave and shipment", () => {
  const sim = createSimulation()
  const before = sim.snapshot()
  const sold = sim.act({ type: "sell", site: "riverbend", good: "grain", quantity: 10, limit: 1 })
  assert.ok(sold.log.some((e) => e.kind === "fill" && e.tick === before.tick))
  const log = sim.exportLog()
  const restored = createSimulation()
  assert.deepEqual(restored.importLog(log), sold)
  assert.deepEqual(restored.importLog(log, { tick: before.tick }), before)
  const held = restored.step()
  assert.deepEqual(held.lastWeather, sold.lastWeather)
  assert.equal(held.lastWeather.episode, "heatwave")
  assert.equal(held.cargo.length, 1)
  assert.deepEqual(held.cargo, sold.cargo)
  assert.equal((held.history.at(-1)?.inventory ?? 0) - (sold.history.at(-1)?.inventory ?? 0), 10)
})

await test("Plot receipts survive journal eviction and stay with the harvested plot on replay", () => {
  const sim = createSimulation()
  const [field, other] = sim.snapshot().plots
  assert.ok(field && other)
  sim.act({ type: "sample_soil", site: field.site, asset: field.asset, slot: field.slot })
  let current = sim.snapshot()
  for (let i = current.tick; i < 448; i++) current = sim.step()
  assert.ok(!current.log.some((e) => e.kind === "soilSample"))
  const receipts = current.receipts[0]
  assert.ok(receipts)
  assert.ok(receipts.some((e) => e.kind === "soilSample"))
  assert.ok(!current.receipts[1]?.some((e) => e.kind === "soilSample"))
  const output = receipts.find((e) => e.kind === "output")
  assert.ok(output)
  assert.equal(output["quantity"], current.plots[0]?.history.at(-1)?.quantity)
  const restored = createSimulation()
  restored.importLog(sim.exportLog())
  assert.deepEqual(restored.snapshot().receipts[0], receipts)
})

await test("A frost receipt belongs to the bearing orchard and never a field sharing its slot", () => {
  const world = materialize({
    ...valley,
    setup: {
      ...valley.setup,
      climate: { startDay: 100, episodes: [{ type: "frost", startTick: 0, durationTicks: 1 }] },
      agronomy: { frostLossBps: 1000 },
      firms: [
        {
          cashCents: 10000,
          depots: [
            {
              site: "highland",
              assets: [
                { asset: "field", count: 1 },
                { asset: "orchard", count: 1 },
              ],
            },
          ],
        },
      ],
    },
  })
  const shown = project(Effect.runSync(advance(world, [])), project(world))
  const [field, orchard] = shown.receipts
  assert.ok(field && orchard)
  assert.equal(orchard.filter((e) => e.kind === "bloomFrost").length, 1)
  assert.ok(!field.some((e) => e.kind === "bloomFrost"))
})
