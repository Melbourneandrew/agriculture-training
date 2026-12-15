import { Effect, Schema } from "effect"
import { planSchema, rulesVersion, type Plan } from "./catalog.ts"
import { clear, quotes, type Intent } from "./market.ts"
import { operate, elapse } from "./operations.ts"
import { verifyWater } from "./hydrology.ts"
import { verifyMaterials } from "./materials.ts"
import { available, validFleet } from "./fleet.ts"
import { validEquipment } from "./equipment.ts"
import { draw, transition } from "./core/kernel.ts"
import { calendar, at, firm, money, validate, weather, type World } from "./world.ts"

export { initialize, materialize, type World } from "./world.ts"
export type { Plan } from "./catalog.ts"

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

function dispatch(w: World, plans: readonly Plan[]): Intent[] {
  const intents: Intent[] = []
  const tariffs: { seat: number; site: string; cents: number }[] = []
  for (const { seat, actions } of plans) {
    for (const [index, a] of actions.entries()) {
      if ("site" in a && !Object.hasOwn(firm(w, seat).depots, a.site)) {
        w.events.push({ seat, index, kind: "rejected", reason: "unknown site" })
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
  return intents
}

const admit = Effect.fn("World.admit")(function* (w: World, inputs: readonly Plan[]) {
  if (w.version !== rulesVersion) return yield* new RuleError({ message: "Unknown ruleset" })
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
  const priority = (p: Plan) => draw(w, "priority/" + String(p.seat))
  return plans.sort((a, b) => priority(a) - priority(b) || a.seat - b.seat)
})

/** No network, wall clock, policies, score, terminal state or mutations of prior snapshots. */
export const advance = transition<World, readonly Plan[], Plan[], RuleError>({
  admit,
  execute(w, plans) {
    w.events = []
    weather(w)
    clear(w, dispatch(w, plans))
    elapse(w)
  },
  verify(world, w) {
    const invalid = (name: string) => Effect.fail(new RuleError({ message: "Inconsistent " + name }))
    if (!validate(w) || money(w) !== money(world)) return invalid("inventory or cash ledger")
    if (!verifyWater(world, w)) return invalid("water budget")
    if (!validFleet(w, world)) return invalid("fleet state")
    if (!validEquipment(world,w)) return invalid("equipment reservations")
    if (!verifyMaterials(world, w)) return invalid("material balance")
    return Effect.void
  },
})

export function observe(w: World, seat: number) {
  const f = firm(w, seat)
  const freight = w.firms
    .flatMap((carrier) =>
      w.initial.setup.sites.map(({ id: site }) => ({
        seat: carrier.seat,
        site,
        tariff: at(carrier, site).tariff,
        trucks: available(w, carrier.seat, site),
      })),
    )
    .filter((q) => q.trucks > 0 && q.tariff > 0)
  return structuredClone({
    tick: w.tick,
    calendar: calendar(w),
    sites: w.initial.setup.sites,
    routes: w.initial.setup.routes,
    seat,
    version: w.version,
    firm: f,
    trucks: w.trucks.filter((t) => t.owner === seat),
    water: w.water,
    lastWeather: w.climate,
    bidsAndAsks: quotes(w),
    lastTrades: w.market,
    freight,
    jobs: w.jobs
      .filter((j) => j.owner === seat)
      .map((j) => ({
        id: j.id,
        slot: j.slot,
        recipe: j.recipe,
        site: j.site,
        due: j.due,
        reading: j.reading,
      })),
    cargo: w.shipments.filter((s) => s.owner === seat || s.carrier === seat),
    events: w.events.filter((e) => e.seat === null || e.seat === seat),
  })
}
