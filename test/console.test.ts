import test from "node:test"
import assert from "node:assert/strict"
import { createSimulation } from "../ui/console/simulation.ts"

await test("Console rewind drops a trade and preserves the same heatwave and shipment", () => {
  const sim = createSimulation()
  const before = sim.snapshot()
  const sold = sim.act({ type: "sell", site: "riverbend", good: "grain", quantity: 10, limit: 1 })
  assert.ok(sold.events.some((e) => e.kind === "fill"))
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
  const receipts = sim.receipts(field)
  assert.ok(receipts.some((e) => e.kind === "soilSample"))
  assert.ok(!sim.receipts(other).some((e) => e.kind === "soilSample"))
  const output = receipts.find((e) => e.kind === "output")
  assert.ok(output)
  assert.equal(output["quantity"], current.plots[0]?.history.at(-1)?.quantity)
  const restored = createSimulation()
  restored.importLog(sim.exportLog())
  assert.deepEqual(restored.receipts(field), receipts)
})
