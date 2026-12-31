// One shipment, identical weather, two financing decisions. Run with a local Worker.
import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync } from "node:fs"
import { Effect } from "effect"
import { z } from "zod"
import { resume, type Plan } from "../src/engine.ts"
import { readWorld } from "./definition.ts"
import { download, journal, readLog } from "./journal.ts"
import { root, key, post } from "./local-worker.ts"

const initial = readWorld("worlds/storm.yaml")
const steps: Plan[][] = Array.from({ length: 13 }, () => [])
steps[1] = [
  {
    seat: 0,
    tick: 1,
    actions: [
      { type: "ship", site: "farm", to: "town", good: "grain", quantity: 6, carrier: 0, maxFee: 0 },
      { type: "borrow", cents: 10000 },
    ],
  },
]
const log = { version: initial.ruleset, initial, tick: steps.length, steps }
const created = z.object({ id: z.string().regex(/^[a-f0-9]{64}$/), tick: z.int() })
const source = created.parse(await post("/import", { log }))
const child = created.parse(
  await post("/" + source.id + "/fork", { cursor: { tick: 1, seat: 0, index: 0 } }),
)
assert.equal(source.tick, steps.length)
assert.equal(child.tick, 2)
for (let tick = child.tick; tick < steps.length; tick++) {
  const result = z.object({ tick: z.int() }).parse(await post("/" + child.id + "/step", { tick }))
  assert.equal(result.tick, tick + 1)
}

mkdirSync("tmp", { recursive: true, mode: 0o700 })
const dir = mkdtempSync("tmp/storm-")
async function report(id: string, name: string) {
  const path = dir + "/" + name
  await download(new URL("/worlds/" + id + "/log", root), key(), path + ".json")
  journal(path + ".json", path + ".jsonl")
  const weather: string[] = []
  const { world, log: exported } = Effect.runSync(
    resume(readLog(path + ".json"), undefined, (frame) => {
      if (frame.tick === 2) assert.equal(frame.shipments[0]?.due, 4)
      if (frame.tick === 3) assert.equal(frame.waterBudget.overflow, 5)
      if (frame.climate.episode) weather.push(String(frame.tick - 1) + " " + frame.climate.episode)
    }),
  )
  const firm = world.firms[0]
  assert(firm)
  assert.equal(world.tick, steps.length)
  return {
    weather,
    actions: exported.steps[1]?.[0]?.actions.map((a) => a.type),
    cash: firm.cash,
    debt: firm.debt,
  }
}
const financed = await report(source.id, "financed")
const unfinanced = await report(child.id, "unfinanced")
assert.deepEqual(financed.weather, unfinanced.weather)
assert.deepEqual(financed.actions, ["ship", "borrow"])
assert.deepEqual(unfinanced.actions, ["ship"])
assert.equal(unfinanced.debt, 0)
assert(financed.debt >= 10000)
console.log({ dir, financed, unfinanced })
