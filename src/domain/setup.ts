import { minutesPerTick, yearTicks, ticksPerDay } from "./calendar.ts"
import { commerceSchema, commerceIssue } from "./commerce.ts"
import { hailFronts, hailIssue } from "./hail.ts"
import { rightsSchema, rightsIssue } from "./rights.ts"
import { Effect, Schema } from "effect"
import { officeTerms, termsIssue } from "./office/types.ts"
import { fleetRules } from "./fleet-rules.ts"
import { orchardRules } from "./orchard.ts"
import { definition } from "../core/kernel.ts"
import {
  recipe,
  assets,
  goods,
  life,
  rulesVersion,
  scenarioSchema,
  site,
  type Scenario,
} from "./catalog.ts"

const range = (min: number, max: number) =>
  Schema.Int.check(Schema.isBetween({ minimum: min, maximum: max }))
const c = range(0, 100_000_000)
const risk = Schema.optionalKey(range(0, 10000))
const episode = Schema.Struct({
  type: Schema.Literals(["storm", "drySpell", "heatwave", "frost"]),
  startTick: range(0, 1_000_000),
  latestStartTick: Schema.optionalKey(range(0, 1_000_000)),
  durationTicks: range(1, yearTicks),
  chanceBps: risk,
})
export type Episode = typeof episode.Type
const climate = Schema.Struct({
  seed: Schema.optionalKey(Schema.Int.check(Schema.isUint32())),
  hailFronts: Schema.optionalKey(hailFronts),
  episodes: Schema.optionalKey(Schema.Array(episode).check(Schema.isMaxLength(64))),
  startDay: Schema.optionalKey(range(1, 365)),
  startQuarter: Schema.optionalKey(range(0, 3)),
  dryDays: Schema.optionalKey(range(0, 365)),
  rainBps: risk,
  heatBps: risk,
  roadDelayBps: risk,
  outageBps: risk,
  initialOutageTicks: Schema.optionalKey(range(0, yearTicks)),
})
const finance = Schema.Struct({
  annualInterestBps: risk,
  settlementTicks: Schema.optionalKey(range(1, yearTicks)),
})
const vehicle = Schema.Struct({
  tankLitres: Schema.optionalKey(range(1, 10000)),
  fuelLitres: Schema.optionalKey(range(0, 10000)),
  payloadGrams: Schema.optionalKey(range(1, 1000000000)),
  conditionBps: risk,
})
const openingPlot = Schema.Struct({
  asset: Schema.Literals(["field", "orchard"]),
  slot: range(0, 3),
  moisture: Schema.optionalKey(Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 30 }))),
  mineralNGrams: Schema.optionalKey(range(0, 100000)),
  organicNGrams: Schema.optionalKey(range(0, 100000)),
  orchard: Schema.optionalKey(
    Schema.Struct({
      ageTicks: Schema.optionalKey(range(0, 1000000)),
      reservesBps: risk,
      recoveryTicks: Schema.optionalKey(range(0, orchardRules.recoveryTicks)),
    }),
  ),
})
const facility = Schema.Struct({
  site,
  plots: Schema.optionalKey(Schema.Array(openingPlot).check(Schema.isMaxLength(8))),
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
const good = Schema.Literals(goods)
const series = {
  stepTicks: range(1, yearTicks),
  cycleBps: Schema.Array(range(5000, 15000)).check(Schema.isBetweenLength(1, 366)),
}
const indexBase = { good, anchorCents: range(10, 2500) }
const priceIndex = Schema.Union([
  Schema.Struct({ ...indexBase, mode: Schema.Literal("fixed") }),
  Schema.Struct({ ...indexBase, ...series, mode: Schema.Literal("schedule") }),
  Schema.Struct({
    ...indexBase,
    ...series,
    mode: Schema.Literal("seeded"),
    volatilityBps: range(0, 3000),
  }),
])
const localBook = Schema.Struct({
  good,
  buys: Schema.optionalKey(range(0, 10000)),
  sells: Schema.optionalKey(range(0, 10000)),
  spreadBps: Schema.optionalKey(range(1, 2000)),
  depthNoiseBps: Schema.optionalKey(range(0, 5000)),
  impactBpsPerUnit: Schema.optionalKey(range(0, 5000)),
  pressureCapBps: Schema.optionalKey(range(0, 5000)),
  recoveryBps: risk,
})
const future = Schema.Struct({
  id: site,
  good,
  expiryTick: range(4, 1000000),
  floorCents: range(1, 99999),
  capCents: range(2, 100000),
  positionLimit: range(1, 100000),
})
export type Contract = typeof future.Type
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
      books: Schema.optionalKey(Schema.Array(localBook).check(Schema.isMaxLength(goods.length))),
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
  transitTicks: range(1, yearTicks),
  capacity: range(1, 1000),
  baseCents: c,
  unitCents: range(0, 100000),
})
export const worldSchema = definition(
  rulesVersion,
  Schema.Struct({
    climate: Schema.optionalKey(climate),
    agronomy: Schema.optionalKey(
      Schema.Struct({
        bloomStartDay: Schema.optionalKey(range(1, 365)),
        bloomDays: Schema.optionalKey(range(1, 60)),
        frostLossBps: risk,
        leachingBps: risk,
        compactionBps: risk,
      }),
    ),
    commerce: Schema.optionalKey(commerceSchema),
    office: Schema.optionalKey(officeTerms),
    indices: Schema.optionalKey(Schema.Array(priceIndex).check(Schema.isMaxLength(goods.length))),
    futures: Schema.optionalKey(Schema.Array(future).check(Schema.isMaxLength(24))),
    fertilizerSource: Schema.optionalKey(Schema.Literals(["direct", "inventory"])),
    finance: Schema.optionalKey(finance),
    sites: Schema.Array(location).check(Schema.isBetweenLength(1, 32)),
    routes: Schema.Array(lane).check(Schema.isMaxLength(256)),
    firms: Schema.Array(startup).check(Schema.isBetweenLength(1, 12)),
    water: Schema.Struct({
      initial: c,
      capacity: c,
      catchment: Schema.optionalKey(range(0, 1000000)),
      rights: Schema.optionalKey(rightsSchema),
      deliveryBps: risk,
      infiltrationLimit: Schema.optionalKey(range(0, 1000)),
      routeRainRunoff: Schema.optionalKey(Schema.Boolean),
      pulses: Schema.optionalKey(
        Schema.Array(
          Schema.Struct({ tick: range(0, 1000000), basinUnits: c, plotUnits: range(0, 1000) }),
        ).check(Schema.isMaxLength(64)),
      ),
    }),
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

function episodeIssue(episodes: readonly Episode[] = []) {
  let end = 0
  for (const e of episodes.toSorted((a, b) => a.startTick - b.startTick)) {
    const latest = e.latestStartTick ?? e.startTick
    if (latest < e.startTick) return "Weather onset window is reversed"
    if (e.startTick < end) return "Possible weather episodes overlap"
    end = latest + e.durationTicks
  }
  return undefined
}

function overlappingHail(s: Setup) {
  if (!s.office) return
  const minute = s.office.hailTick * minutesPerTick
  const overlap = s.climate?.hailFronts?.some((f) =>
    f.passages.some((p) => p.arrivalMinute <= minute && minute < p.clearMinute && p.lossBps > 0),
  )
  return overlap ? "A damaging local passage overlaps the office cereal hail shock" : undefined
}

function environmentalIssue(s: Setup, ids: string[]) {
  return (
    hailIssue(s.climate?.hailFronts, ids) ??
    overlappingHail(s) ??
    rightsIssue(s.water.rights, s.firms.length) ??
    commerceIssue(s)
  )
}

function problem(s: Setup): string | undefined {
  const ids = s.sites.map((x) => x.id)
  if (ids.includes("constructor")) return "Reserved site name"
  if (s.water.initial > s.water.capacity) return "Initial water exceeds capacity"
  return (
    (s.office && termsIssue(s.office, recipe("cereal").ticks)) ??
    episodeIssue(s.climate?.episodes) ??
    environmentalIssue(s, ids) ??
    checkMarkets(s) ??
    checkSites(s, ids) ??
    checkFirms(s, ids)
  )
}
function checkMarkets(s: Setup) {
  if (
    s.fertilizerSource !== "inventory" &&
    s.sites.some((x) => !x.market?.goods && x.market?.books?.some((b) => b.good === "fertilizer"))
  )
    return "List fertilizer explicitly in a direct world"
  const indices = (s.indices ?? []).map((i) => i.good)
  const contracts = s.futures ?? []
  for (const c of contracts) {
    if (!indices.includes(c.good)) return "A future requires an explicit index"
    if (c.expiryTick % ticksPerDay) return "Expiry must be a daily settlement boundary"
    if (c.floorCents >= c.capCents) return "Invalid settlement range"
  }
  return (
    unique(indices, "price index") ??
    unique(
      contracts.map((c) => c.id),
      "contract",
    )
  )
}
function capIssue(m: NonNullable<(typeof location.Type)["market"]>) {
  for (const b of m.books ?? []) {
    if (
      (b.buys ?? m.buys) > 0 &&
      (b.sells ?? m.sells) > 0 &&
      (b.pressureCapBps ?? 0) > (b.spreadBps ?? 800)
    )
      return "Two-sided pressure cap exceeds half-spread"
  }
  return undefined
}
function siteIssue(x: typeof location.Type) {
  const m = x.market
  const assetIssue = unique(x.buildable ?? [], "buildable asset")
  if (assetIssue || !m) return assetIssue
  const books = (m.books ?? []).map((b) => b.good)
  if (books.some((g) => !(m.goods ?? goods).includes(g))) return "Book outside market goods"
  return capIssue(m) ?? unique(books, "local book") ?? unique(m.goods ?? [], "market product")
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
function exceedsOrchardCapacity(x = 0) {
  return x > 10
}
function checkPlots(d: typeof facility.Type) {
  const plots = d.plots ?? []
  for (const p of plots) {
    const slots = d.assets?.find((a) => a.asset === p.asset)
    if (!slots || p.slot >= slots.count) return "Unknown plot slot"
    if (p.asset === "field" && p.orchard) return "Orchard state on a field"
    if (p.asset === "orchard" && exceedsOrchardCapacity(p.moisture))
      return "Moisture exceeds orchard capacity"
  }
  return unique(
    plots.map((p) => p.asset + String(p.slot)),
    "plot",
  )
}
function checkDepot(d: typeof facility.Type) {
  if (d.stock?.some((l) => (l.remainingTicks ?? 0) > life[l.good]))
    return "Stock exceeds full shelf life"
  return (
    checkPlots(d) ??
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

const validated = worldSchema.check(Schema.makeFilter((m) => problem(m.setup)))
export const decodeManifestSync = Schema.decodeUnknownSync(validated, { onExcessProperty: "error" })
export const decodeManifest = Effect.fn("World.decode")(function* (input: unknown) {
  const manifest = yield* Schema.decodeUnknownEffect(validated, { onExcessProperty: "error" })(
    input,
  ).pipe(Effect.mapError((error) => new InvalidSetup({ message: error.message })))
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

const shortcut = Schema.Struct({
  seed: Schema.Int.check(Schema.isUint32()),
  scenario: Schema.optionalKey(scenarioSchema),
  participants: range(1, 12),
})

export const decodeStart = Effect.fn("World.decodeStart")(function* (body: unknown) {
  if (typeof body === "object" && body !== null && "version" in body) return yield* decodeManifest(body)
  const legacy = yield* Schema.decodeUnknownEffect(shortcut, { onExcessProperty: "error" })(body).pipe(
    Effect.mapError((error) => new InvalidSetup({ message: error.message })),
  )
  return yield* decodeManifest(classic(legacy.seed, legacy.participants, legacy.scenario))
})
