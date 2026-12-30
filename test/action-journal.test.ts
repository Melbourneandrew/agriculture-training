import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { actionFrame, advance, materialize, replay, resume, type Plan } from "../src/engine.ts"
import { readWorld } from "../scripts/definition.ts"

await test("An action cut recomputes clearing, preserves rejections and closes the tick once", () => {
  const initial = readWorld("worlds/commons.yaml")
  const order = { site: "commons", good: "grain", quantity: 2, limit: 200 } as const
  const orders: Plan[] = [0, 1].map((seat) => {
    const a = { ...order, type: seat === 0 ? ("sell" as const) : ("buy" as const) }
    return { seat, tick: 0, actions: [a, a] }
  })
  const input = { initial, version: initial.ruleset, tick: 2, steps: [orders, []] }
  const original = Effect.runSync(resume(input, { tick: 1 }))
  const [plans] = original.log.steps
  assert(plans)
  const frame = actionFrame(original.world, plans)
  const [first, second] = frame.actions
  assert(first && second)
  assert.equal(first.receipt?.kind, "order")
  assert.equal(second.receipt?.kind, "rejected")
  assert(frame.events.some((e) => e.kind === "fill"))
  const cursor = { tick: 0, seat: second.seat, index: 1 }
  const branch = Effect.runSync(resume({ ...input, steps: [orders.toReversed(), []] }, cursor))
  assert.equal(branch.world.tick, 1)
  assert.equal(branch.log.steps[0]?.length, 1)
  assert(!branch.world.events.some((e) => e.kind === "fill"))
  assert.equal(
    branch.world.events.some((e) => e.kind === "rejected"),
    true,
  )
  const [retained] = plans
  assert(retained)
  assert.deepEqual(branch.world, Effect.runSync(advance(materialize(initial), [retained])))
  assert.deepEqual(Effect.runSync(replay(JSON.parse(JSON.stringify(branch.log)))), branch.world)
  assert.deepEqual(Effect.runSync(advance(original.world, [])), Effect.runSync(replay(input)))
  for (const invalid of [
    { tick: 3 },
    { tick: 0, index: 0 },
    { ...cursor, index: 2 },
    { ...cursor, unexpected: true },
  ]) {
    assert.equal(Effect.runSync(Effect.flip(resume(input, invalid)))._tag, "RuleError")
  }
})
