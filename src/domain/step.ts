import { Effect, Schema } from "effect"
import { planSchema, rulesVersion, type Plan } from "./catalog.ts"
import { advanceOffices } from "./office/season.ts"
import { verifyOffices } from "./office/audit.ts"
import { clearFutures, markFutures, type FutureIntent } from "./futures.ts"
import { verifyClearing } from "./clearing-audit.ts"
import { publishedIndices } from "./pricing.ts"
import { clear, type Intent } from "./market.ts"
import { operate, elapse } from "./operations.ts"
import { openInterval } from "./plots.ts"
import { verifyPlots } from "./plot-audit.ts"
import { routeRunoff, verifyWater } from "./hydrology.ts"
import { verifyMaterials } from "./materials.ts"
import { validFleet } from "./fleet-audit.ts"
import { verifyFinance } from "./finance.ts"
import { validEquipment } from "./equipment.ts"
import { draw, transition } from "../core/kernel.ts"
import { openEnvironment } from "./environment.ts"
import { at, firm, money, validate, type World } from "./world.ts"

export class RuleError extends Schema.TaggedError<RuleError>()("RuleError", {
  message: Schema.String,
}) {}

export const parsePlan = (input: unknown) =>
  Schema.decodeUnknownEffect(planSchema, { onExcessProperty: "error" })(input).pipe(
    Effect.mapError(
      () =>
        new RuleError({ message: "Invalid plan. Check the catalog for names, quantities and limits." }),
    ),
  )

function unknownSite(w: World, seat: number, a: Plan["actions"][number]) {
  return "site" in a && !Object.hasOwn(firm(w, seat).depots, a.site)
}
function dispatch(w: World, plans: readonly Plan[]) {
  const futures: FutureIntent[] = []
  const intents: Intent[] = []
  const tariffs: { seat: number; site: string; cents: number }[] = []
  for (const { seat, actions } of plans) {
    for (const [index, a] of actions.entries()) {
      if (unknownSite(w, seat, a)) {
        w.events.push({ seat, index, kind: "rejected", reason: "unknown site" })
        continue
      }
      if (a.type === "future") {
        futures.push({ seat, index, offer: a })
        continue
      }
      if (a.type === "buy" || a.type === "sell") {
        intents.push({ seat, offer: a, index })
        continue
      }
      if (a.type === "tariff") {
        tariffs.push({ seat, site: a.site, cents: a.cents })
        w.events.push({ seat, index, kind: "tariff", site: a.site, cents: a.cents })
        continue
      }
      const reason = operate(w, firm(w, seat), a)
      w.events.push(
        reason
          ? { seat, index, kind: "rejected", reason, action: a }
          : { seat, index, kind: "executed", action: a },
      )
    }
  }
  for (const t of tariffs) at(firm(w, t.seat), t.site).tariff = t.cents
  return { intents, futures }
}

function currentRules(version: string, initial: string) {
  return version === rulesVersion && initial === rulesVersion
}

function balanced(before: World, after: World) {
  return validate(after) && money(after) === money(before)
}

const admit = Effect.fn("World.admit")(function* (w: World, inputs: readonly Plan[]) {
  if (!currentRules(w.version, w.initial.ruleset))
    return yield* new RuleError({ message: "Unknown ruleset" })
  if (!Array.isArray(inputs)) return yield* new RuleError({ message: "Expected a list of plans" })
  const seen = new Set<number>()
  const plans: Plan[] = []
  for (const input of inputs) {
    const p = yield* parsePlan(input)
    if (p.tick !== w.tick || p.seat >= w.firms.length || seen.has(p.seat)) {
      return yield* new RuleError({ message: "Duplicate seat, unknown firm or mismatched boundary" })
    }
    seen.add(p.seat)
    plans.push(p)
  }
  return dispatchOrder(w, plans)
})

export function dispatchOrder(w: World, plans: readonly Plan[]) {
  const priority = (p: Plan) => draw(w, "priority/" + String(p.seat))
  return [...plans].sort((a, b) => priority(a) - priority(b) || a.seat - b.seat)
}

/** No network, wall clock, policies, score, terminal state or mutations of prior snapshots. */
export const advance = transition<World, readonly Plan[], Plan[], RuleError>({
  admit,
  execute(w, plans) {
    w.events = []
    const revisions = w.offices.map((o) => o.documents.length)
    openInterval(w)
    openEnvironment(w)
    const { intents, futures } = dispatch(w, plans)
    clear(w, intents)
    clearFutures(w, futures)
    elapse(w)
    routeRunoff(w)
    markFutures(w)
    advanceOffices(w, revisions)
    if (w.initial.setup.indices?.length)
      w.events.push({
        kind: "indices",
        seat: null,
        effectiveTick: w.tick + 1,
        values: publishedIndices(w, w.tick + 1),
      })
  },
  verify(world, w) {
    const invalid = (name: string) => Effect.fail(new RuleError({ message: "Inconsistent " + name }))
    if (!balanced(world, w)) return invalid("inventory or cash ledger")
    if (!verifyClearing(world, w)) return invalid("futures clearing")
    if (!verifyOffices(world, w)) return invalid("insurance and evidence")
    if (!verifyFinance(world, w)) return invalid("financial postings")
    if (!verifyPlots(world, w)) return invalid("plot history or nitrogen balance")
    if (!verifyWater(world, w)) return invalid("water budget")
    if (!validFleet(w, world)) return invalid("fleet state")
    if (!validEquipment(world, w)) return invalid("equipment reservations")
    if (!verifyMaterials(world, w)) return invalid("material balance")
    return Effect.void
  },
})
