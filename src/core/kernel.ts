import { Effect, Schema } from "effect"

export function definition<const Name extends string, S extends Schema.Top>(name: Name, setup: S) {
  return Schema.Struct({
    version: Schema.Literal(1),
    ruleset: Schema.Literal(name),
    seed: Schema.Int.check(Schema.isUint32()),
    setup,
  })
}

interface Clock {
  tick: number
  seed: number
}

// Stable noise indexed by purpose, independent of how many other systems draw.
export function draw(w: Clock, key: string): number {
  let x = 2166136261
  for (const ch of [w.seed, w.tick, key].join("/")) x = Math.imul(x ^ ch.charCodeAt(0), 16777619)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

// Only compiled code defines the schedule. A rejected step leaves its input untouched.
export function transition<State extends Clock, Input, Admitted, Failure>(rules: {
  admit: (prior: Readonly<State>, input: Input) => Effect.Effect<Admitted, Failure>
  execute: (draft: State, admitted: Admitted) => void
  verify: (prior: Readonly<State>, next: Readonly<State>) => Effect.Effect<void, Failure>
}) {
  return Effect.fn("Kernel.step")(function* (prior: State, input: Input) {
    const reference = structuredClone(prior)
    const admitted = yield* rules.admit(reference, input)
    const draft = structuredClone(prior)
    rules.execute(draft, admitted)
    draft.tick = prior.tick + 1
    yield* rules.verify(reference, draft)
    return draft
  })
}
