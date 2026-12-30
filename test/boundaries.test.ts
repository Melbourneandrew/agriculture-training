import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { transition } from "../src/core/kernel.ts"
import { classic, createWorld, observe, publicCatalog, replay, visibleEvents } from "../src/engine.ts"

await test("A rejected tick isolates both draft writes and verifier mutations from the saved world", () => {
  const saved = Effect.runSync(createWorld(classic(5, 1)))
  const before = structuredClone(saved)
  const reject = transition<typeof saved, undefined, undefined, "rejected">({
    admit: () => Effect.succeed(undefined),
    execute: (draft) => {
      draft.firms.length = 0
    },
    verify: (prior) => {
      prior.firms.length = 0
      return Effect.fail("rejected" as const)
    },
  })
  assert.equal(Effect.runSync(Effect.flip(reject(saved, undefined))), "rejected")
  assert.deepEqual(saved, before)
})

await test("Public snapshots detach and replay rejects stale rules, incomplete logs and unknown nested fields", () => {
  const initial = classic(5, 1)
  const action = { type: "build", site: "valley", asset: "field" }
  const plan = { seat: 0, tick: 0, actions: [action] }
  const log = { version: initial.ruleset, initial, tick: 1, steps: [[plan]] }
  const w = Effect.runSync(replay(log))
  assert.equal(w.tick, 1)
  const frame = observe(w, 0)
  const e = visibleEvents(w.events, 0)[0]
  assert(e)
  e.kind = "edited"
  assert.deepEqual(observe(w, 0), frame)
  const ref = publicCatalog(initial.setup)
  assert.notEqual(ref.locations, initial.setup.sites)
  assert.notEqual(ref.processes, publicCatalog(initial.setup).processes)
  const old = { ...initial, ruleset: "acreworld/0.3.0" }
  assert.equal(Effect.runSync(Effect.flip(createWorld(old)))._tag, "InvalidSetup")
  for (const bad of [
    { ...log, tick: 2 },
    { ...log, initial: old },
    { ...log, scenario: [{ type: "outage", tick: 0, duration: 1 }] },
    { ...log, initial: { ...initial, setup: { ...initial.setup, unknown: true } } },
    { ...log, steps: [[{ ...plan, actions: [{ ...action, costOverride: 0 }] }]] },
  ])
    assert.equal(Effect.runSync(Effect.flip(replay(bad)))._tag, "RuleError")
})
