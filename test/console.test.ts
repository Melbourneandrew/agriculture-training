import test from "node:test"
import assert from "node:assert/strict"
import { createSimulation } from "../ui/console/simulation.ts"

await test("Console rewind drops a trade and preserves the same heatwave and shipment", () => {
  const sim = createSimulation()
  const before = sim.snapshot()
  const sell = before.actions.find((a) => a.id === "sell")
  assert.ok(sell)
  const sold = sim.act(sell.action)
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
