import { Effect, Equal, Schema } from "effect"
import { planSchema, rulesVersion, scenarioSchema } from "./catalog.ts"
import { createWorld } from "./opening.ts"
import { advance, RuleError } from "./step.ts"
import { worldSchema } from "./setup.ts"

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
  steps: Schema.Array(Schema.Array(planSchema)),
})
export const replay = Effect.fn("World.replay")(function* (input: unknown) {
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
  let state = yield* createWorld(log.initial)
  for (const plans of log.steps) state = yield* advance(state, plans)
  return state
})
