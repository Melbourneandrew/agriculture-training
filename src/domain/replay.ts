import { Effect, Equal, Schema } from "effect"
import { planSchema, rulesVersion, scenarioSchema, type Plan } from "./catalog.ts"
import { createWorld } from "./opening.ts"
import { advance, dispatchOrder, RuleError } from "./step.ts"
import { worldSchema } from "./setup.ts"

import type { World } from "./world.ts"

// A log is private operator input. The action order and initial world are sufficient.
// Recognize the optional envelope from the operator export. Nested fields remain strict.
const replayInput = Schema.Struct({
  version: Schema.Literal(rulesVersion),
  ok: Schema.optionalKey(Schema.Literal(true)),
  seed: Schema.optionalKey(Schema.Int),
  participants: Schema.optionalKey(Schema.Natural),
  scenario: Schema.optionalKey(scenarioSchema),
  initial: worldSchema,
  tick: Schema.Natural,
  steps: Schema.Array(Schema.Array(planSchema).check(Schema.isMaxLength(12))),
})
const decode = Effect.fn("World.decodeLog")(function* (input: unknown) {
  const log = yield* Schema.decodeUnknownEffect(replayInput, { onExcessProperty: "error" })(input).pipe(
    Effect.mapError(() => new RuleError({ message: "Incompatible replay document" })),
  )
  if (log.steps.length !== log.tick) return yield* new RuleError({ message: "Incomplete replay" })
  if (log.seed !== undefined && log.seed !== log.initial.seed)
    return yield* new RuleError({ message: "Seed mismatch" })
  if (log.participants !== undefined && log.participants !== log.initial.setup.firms.length)
    return yield* new RuleError({ message: "Participant mismatch" })
  if (log.scenario && !Equal.equals(log.scenario, log.initial.setup.interventions ?? []))
    return yield* new RuleError({ message: "Scenario mismatch" })
  if (log.steps.some((plans, tick) => invalidBatch(plans, tick, log.initial.setup.firms.length)))
    return yield* new RuleError({ message: "Duplicate seat, unknown firm or mismatched boundary" })
  return log
})

function invalidBatch(plans: readonly Plan[], tick: number, seats: number) {
  return (
    new Set(plans.map((p) => p.seat)).size !== plans.length ||
    plans.some((p) => p.seat >= seats || p.tick !== tick)
  )
}

export const resumeCursorSchema = Schema.Union([
  Schema.Struct({ tick: Schema.Natural, seat: Schema.Natural, index: Schema.Natural }),
  Schema.Struct({ tick: Schema.Natural }),
])
export type ReplayCursor = typeof resumeCursorSchema.Type
export type ReplayLog = Pick<typeof replayInput.Type, "version" | "initial" | "tick" | "steps">
type Observer = (committed: World, plans: readonly Plan[]) => void

function through(plans: readonly Plan[], cursor: Extract<ReplayCursor, { seat: number }>) {
  const index = plans.findIndex((p) => p.seat === cursor.seat)
  const plan = plans[index]
  if (!plan || cursor.index >= plan.actions.length)
    return Effect.fail(new RuleError({ message: "Unknown action cursor" }))
  return Effect.succeed([
    ...plans.slice(0, index),
    { ...plan, actions: plan.actions.slice(0, cursor.index + 1) },
  ])
}

// A cursor selects inputs before dispatch. Every branch closes and verifies whole ticks.
export const resume = Effect.fn("World.resume")(function* (
  input: unknown,
  cursor?: unknown,
  onFrame?: Observer,
) {
  const source = yield* decode(input)
  const point = yield* Schema.decodeUnknownEffect(resumeCursorSchema, { onExcessProperty: "error" })(
    cursor === undefined ? { tick: source.tick } : cursor,
  ).pipe(Effect.mapError(() => new RuleError({ message: "Invalid replay cursor" })))
  const end = point.tick + ("seat" in point ? 1 : 0)
  if (end > source.tick) return yield* new RuleError({ message: "Replay cursor past the last commit" })
  let world = yield* createWorld(source.initial)
  const steps: (readonly Plan[])[] = []
  onFrame?.(structuredClone(world), [])
  for (const batch of source.steps.slice(0, end)) {
    const ordered = dispatchOrder(world, batch)
    const plans = world.tick === point.tick && "seat" in point ? yield* through(ordered, point) : ordered
    world = yield* advance(world, plans)
    steps.push(plans)
    if (onFrame) onFrame(structuredClone(world), structuredClone(plans))
  }
  const log: ReplayLog = { version: source.version, initial: source.initial, tick: world.tick, steps }
  return { world, log }
})

export const replay = Effect.fn("World.replay")(function* (input: unknown) {
  return (yield* resume(input)).world
})
