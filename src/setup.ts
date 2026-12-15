import { Effect, Schema } from "effect"
import { unitGrams, boundaryGrams } from "./materials.ts"
import { fleetRules } from "./fleet.ts"
import { equipmentRules } from "./equipment.ts"
import { definition } from "./core/kernel.ts"
import {
  assets,
  goods,
  life,
  rulesVersion,
  scenarioSchema,
  site,
  catalog,
  type Scenario,
} from "./catalog.ts"

const range = (min: number, max: number) =>
  Schema.Int.check(Schema.isBetween({ minimum: min, maximum: max }))
const c = range(0, 100_000_000)
const risk = Schema.optionalKey(range(0, 10000))
const climate = Schema.Struct({
  startDay: Schema.optionalKey(range(1, 365)),
  startQuarter: Schema.optionalKey(range(0, 3)),
  dryDays: Schema.optionalKey(range(0, 365)),
  rainBps: risk,
  heatBps: risk,
  roadDelayBps: risk,
  outageBps: risk,
  initialOutageTicks: Schema.optionalKey(range(0, 1460)),
})
const finance = Schema.Struct({
  annualInterestBps: risk,
  settlementTicks: Schema.optionalKey(range(1, 1460)),
})
const vehicle = Schema.Struct({
  tankLitres: Schema.optionalKey(range(1, 10000)),
  fuelLitres: Schema.optionalKey(range(0, 10000)),
  payloadGrams: Schema.optionalKey(range(1, 1000000000)),
  conditionBps: risk,
})
const facility = Schema.Struct({
  site,
  trucks: Schema.optionalKey(Schema.Array(vehicle).check(Schema.isMaxLength(4))),
  tariffCents: Schema.optionalKey(range(0, 10000)),
  cooling: Schema.optionalKey(Schema.Boolean),
  stock: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        good: Schema.Literals(goods),
        quantity: range(1, 1000000),
        remainingTicks: Schema.optionalKey(range(1, 10000)),
      }),
    ).check(Schema.isMaxLength(goods.length)),
  ),
  assets: Schema.optionalKey(
    Schema.Array(
      Schema.Struct({
        asset: Schema.Literals(assets),
        count: range(1, 4),
        conditionBps: Schema.optionalKey(Schema.Array(range(0, 10000)).check(Schema.isMaxLength(4))),
      }),
    ).check(Schema.isMaxLength(assets.length)),
  ),
})
const startup = Schema.Struct({
  cashCents: c,
  debtCents: Schema.optionalKey(c),
  creditLimitCents: Schema.optionalKey(c),
  receivables: Schema.optionalKey(
    Schema.Array(Schema.Struct({ dueTick: range(1, 1000000), cents: range(1, 100000000) })).check(
      Schema.isMaxLength(32),
    ),
  ),
  depots: Schema.Array(facility).check(Schema.isMaxLength(32)),
})
const location = Schema.Struct({
  id: site,
  fuelCentsPerLitre: Schema.optionalKey(range(0, 10000)),
  repairCentsPerBps: Schema.optionalKey(range(0, 10000)),
  buildable: Schema.optionalKey(
    Schema.Array(Schema.Literals(assets)).check(Schema.isMaxLength(assets.length)),
  ),
  market: Schema.optionalKey(
    Schema.Struct({
      goods: Schema.optionalKey(
        Schema.Array(Schema.Literals(goods)).check(Schema.isBetweenLength(1, goods.length)),
      ),
      priceBps: range(1000, 100000),
      buys: range(0, 10000),
      sells: range(0, 10000),
    }),
  ),
})
const lane = Schema.Struct({
  from: site,
  to: site,
  distanceKm: Schema.optionalKey(range(1, 100000)),
  payloadGrams: Schema.optionalKey(range(1, 1000000000)),
  transitTicks: range(1, 1460),
  capacity: range(1, 1000),
  baseCents: c,
  unitCents: range(0, 100000),
})
export const worldSchema = definition(
  rulesVersion,
  Schema.Struct({
    climate: Schema.optionalKey(climate),
    finance: Schema.optionalKey(finance),
    sites: Schema.Array(location).check(Schema.isBetweenLength(1, 32)),
    routes: Schema.Array(lane).check(Schema.isMaxLength(256)),
    firms: Schema.Array(startup).check(Schema.isBetweenLength(1, 12)),
    water: Schema.Struct({ initial: c, capacity: c, catchment: Schema.optionalKey(range(0, 1000000)) }),
    interventions: Schema.optionalKey(scenarioSchema),
  }),
)
export type Manifest = typeof worldSchema.Type
export type Setup = Manifest["setup"]
export type Route = typeof lane.Type
export class InvalidSetup extends Schema.TaggedError<InvalidSetup>()("InvalidSetup", {
  message: Schema.String,
}) {}

function unique(keys: readonly string[], label: string) {
  if (new Set(keys).size !== keys.length) return "Duplicate " + label
  return undefined
}

function problem(s: Setup): string | undefined {
  const ids = s.sites.map((x) => x.id)
  if (ids.includes("constructor")) return "Reserved site name"
  if (s.water.initial > s.water.capacity) return "Initial water exceeds capacity"
  return checkSites(s, ids) ?? checkFirms(s, ids)
}
function siteIssue(x: typeof location.Type) {
  return unique(x.buildable ?? [], "buildable asset") ?? unique(x.market?.goods ?? [], "market product")
}
function checkSites(s: Setup, ids: string[]) {
  for (const x of s.sites) {
    const issue = siteIssue(x)
    if (issue) return issue
  }
  for (const r of s.routes) {
    if (r.from === r.to || !ids.includes(r.from) || !ids.includes(r.to))
      return "Invalid route " + r.from + " to " + r.to
  }
  return (
    unique(ids, "site") ??
    unique(
      s.routes.map((r) => r.from + "/" + r.to),
      "route",
    )
  )
}

function checkTrucks(d: typeof facility.Type) {
  if (!d.trucks) return undefined
  const trucks = d.assets?.find((x) => x.asset === "truck")?.count ?? 0
  if (trucks !== d.trucks.length) return "Truck list must match owned truck count"
  for (const truck of d.trucks) {
    if ((truck.fuelLitres ?? 0) > (truck.tankLitres ?? fleetRules.tankLitres))
      return "Fuel exceeds tank capacity"
  }
  return undefined
}
function checkEquipment(d: typeof facility.Type) {
  for (const a of d.assets ?? []) {
    if (!a.conditionBps) continue
    if (a.asset === "truck" || a.conditionBps.length !== a.count)
      return "Supply one condition per stationary asset and specify trucks separately"
  }
  return undefined
}
function checkDepot(d: typeof facility.Type) {
  if (d.stock?.some((l) => (l.remainingTicks ?? 0) > life[l.good]))
    return "Stock exceeds full shelf life"
  return (
    checkTrucks(d) ??
    checkEquipment(d) ??
    unique(
      (d.stock ?? []).map((x) => x.good),
      "stock",
    ) ??
    unique(
      (d.assets ?? []).map((x) => x.asset),
      "asset",
    )
  )
}
function checkFirms(s: Setup, ids: string[]) {
  for (const f of s.firms) {
    if (
      unique(
        f.depots.map((d) => d.site),
        "depot",
      )
    )
      return "Duplicate depot for one firm"
    for (const d of f.depots) {
      if (!ids.includes(d.site)) return "Unknown depot site " + d.site
      const issue = checkDepot(d)
      if (issue) return issue + " at " + d.site
    }
  }
  return undefined
}

export const decodeManifest = Effect.fn("World.decode")(function* (input: unknown) {
  const manifest = yield* Schema.decodeUnknownEffect(worldSchema, { onExcessProperty: "error" })(
    input,
  ).pipe(Effect.mapError((error) => new InvalidSetup({ message: error.message })))
  const issue = problem(manifest.setup)
  if (issue) return yield* new InvalidSetup({ message: issue })
  return manifest
})

export function classic(seed: number, participants: number, interventions: Scenario = []): Manifest {
  if (!Number.isInteger(participants) || participants < 1 || participants > 12)
    throw new RangeError("1..12 firms")
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError("seed must be uint32")
  const route = { transitTicks: 2, capacity: 40, baseCents: 50, unitCents: 3 }
  return {
    version: 1,
    ruleset: rulesVersion,
    seed,
    setup: {
      water: { initial: 60 * participants, capacity: 60 * participants, catchment: participants },
      sites: [
        { id: "valley", market: { priceBps: 9600, buys: 15, sells: 30 } },
        { id: "city", market: { priceBps: 13000, buys: 42, sells: 12 } },
      ],
      routes: [
        { from: "valley", to: "city", ...route },
        { from: "city", to: "valley", ...route },
      ],
      firms: Array.from({ length: participants }, () => ({
        cashCents: 180000,
        depots: [
          {
            site: "valley",
            stock: [
              { good: "grain", quantity: 20 },
              { good: "feed", quantity: 12 },
              { good: "fruit", quantity: 10 },
            ],
          },
        ],
      })),
      interventions: Schema.decodeUnknownSync(scenarioSchema, { onExcessProperty: "error" })(
        interventions,
      ),
    },
  }
}

export function terms(s: Setup) {
  return {
    settlementTicks: s.finance?.settlementTicks ?? 2,
    annualInterestBps: s.finance?.annualInterestBps ?? 1000,
  }
}

export function publicCatalog(setup: Setup) {
  const { sites, routes } = setup
  const origin = routes[0]?.from ?? sites[0]?.id
  const destination = routes[0]?.to
  const examples = catalog.examples.flatMap<unknown>((a) => {
    if ((a.type === "ship" || a.type === "reposition") && !destination) return []
    if (!a.site) return [a]
    return [
      {
        ...a,
        site: a.site === "city" ? (destination ?? origin) : origin,
        ...(a.type === "ship" || a.type === "reposition" ? { to: destination } : {}),
      },
    ]
  })
  return {
    ...catalog,
    unitGrams,
    boundaryGrams,
    fleetRules,
    equipmentRules,
    finance: terms(setup),
    examples,
    sites: sites.map((s) => s.id),
    locations: sites,
    routes,
  }
}
