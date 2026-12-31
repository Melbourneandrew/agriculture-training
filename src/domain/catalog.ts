import { yearTicks } from "./calendar.ts"
import { filing } from "./office/types.ts"
import { Schema } from "effect"

export const goods = [
  "grain",
  "flour",
  "feed",
  "milk",
  "cheese",
  "greens",
  "fish",
  "fruit",
  "juice",
  "pulses",
  "fertilizer",
] as const
export type Good = (typeof goods)[number]
export type Site = string
export const assets = [
  "field",
  "mill",
  "barn",
  "dairy",
  "glasshouse",
  "pond",
  "orchard",
  "press",
  "truck",
  "chiller",
] as const
export type Asset = (typeof assets)[number]
export const costs: Record<Asset, number> = {
  field: 82000,
  mill: 46000,
  barn: 68000,
  dairy: 48000,
  glasshouse: 52000,
  pond: 67000,
  orchard: 97000,
  press: 31000,
  truck: 37000,
  chiller: 23000,
}
// Saleable units per batch. Input/output units are product-specific and exclude residuals.
interface Process {
  asset: Asset
  ticks: number
  input?: Good
  units: number
  good: Good
  yield: number
  water: number
  cents: number
}
export const processes = {
  cereal: { asset: "field", ticks: 448, units: 0, good: "grain", yield: 140, water: 30, cents: 13000 },
  pulse: { asset: "field", ticks: 448, units: 0, good: "pulses", yield: 75, water: 30, cents: 11000 },
  milling: {
    asset: "mill",
    ticks: 2,
    input: "grain",
    units: 10,
    good: "flour",
    yield: 8,
    water: 0,
    cents: 480,
  },
  blending: {
    asset: "mill",
    ticks: 1,
    input: "grain",
    units: 8,
    good: "feed",
    yield: 10,
    water: 0,
    cents: 320,
  },
  milking: {
    asset: "barn",
    ticks: 2,
    input: "feed",
    units: 6,
    good: "milk",
    yield: 10,
    water: 3,
    cents: 610,
  },
  curing: {
    asset: "dairy",
    ticks: 6,
    input: "milk",
    units: 8,
    good: "cheese",
    yield: 3,
    water: 1,
    cents: 320,
  },
  hydroponics: {
    asset: "glasshouse",
    ticks: 112,
    units: 0,
    good: "greens",
    yield: 24,
    water: 6,
    cents: 2770,
  },
  fishery: {
    asset: "pond",
    ticks: 240,
    input: "feed",
    units: 20,
    good: "fish",
    yield: 20,
    water: 12,
    cents: 2880,
  },
  picking: { asset: "orchard", ticks: 36, units: 0, good: "fruit", yield: 40, water: 10, cents: 3630 },
  pressing: {
    asset: "press",
    ticks: 2,
    input: "fruit",
    units: 10,
    good: "juice",
    yield: 7,
    water: 1,
    cents: 530,
  },
} as const satisfies Record<string, Process>
export type Recipe = keyof typeof processes
export function recipe(key: Recipe): Process {
  return processes[key]
}

export const life: Record<Good, number> = {
  fertilizer: 5840,
  pulses: 360,
  grain: 480,
  flour: 200,
  feed: 240,
  milk: 6,
  cheese: 60,
  greens: 8,
  fruit: 20,
  fish: 6,
  juice: 18,
}
export const base: Record<Good, number> = {
  fertilizer: 200,
  pulses: 285,
  grain: 180,
  flour: 345,
  feed: 201,
  milk: 275,
  cheese: 1040,
  greens: 252,
  fish: 600,
  fruit: 221,
  juice: 455,
}
const positive = (maximum: number) =>
  Schema.Number.check(Schema.isInt(), Schema.isBetween({ minimum: 1, maximum }))
const index = (maximum: number) =>
  Schema.Number.check(Schema.isInt(), Schema.isBetween({ minimum: 0, maximum }))
export const scenarioSchema = Schema.Array(
  Schema.Union([
    Schema.Struct({
      tick: index(1_000_000_000),
      type: Schema.Literal("waterCut"),
      percent: positive(100),
    }),
    Schema.Struct({
      tick: index(1_000_000_000),
      type: Schema.Literal("outage"),
      duration: positive(yearTicks),
    }),
  ]),
).check(Schema.isMaxLength(24))
export type Scenario = typeof scenarioSchema.Type

const quantity = positive(1000)
export const site = Schema.String.check(Schema.isPattern(/^[a-z][a-z0-9-]{0,31}$/))
const good = Schema.Literals(goods)
const terms = { good, site, quantity, limit: positive(100_000) }
const currencies = { cents: positive(1_000_000) }
const traded = Schema.Union([
  Schema.Struct({ type: Schema.Literal("buy"), ...terms }),
  Schema.Struct({ type: Schema.Literal("sell"), ...terms }),
])
export type Offer = typeof traded.Type
const truck = positive(1_000_000_000)
const plotAddress = { site, asset: Schema.Literals(["field", "orchard"]), slot: index(3) }
const maxCents = positive(100_000_000)
const evidenceKey = Schema.String.check(Schema.isBetweenLength(1, 160))
export const incidentActions = Schema.Union([
  Schema.Struct({ type: Schema.Literal("subscribe_monitor"), maxCents }),
  Schema.Struct({
    type: Schema.Literal("arm_monitor"),
    thresholdDeciC: Schema.Int.check(Schema.isBetween({ minimum: -300, maximum: 500 })),
  }),
  Schema.Struct({ type: Schema.Literal("rent_backup"), maxCents }),
  Schema.Struct({ type: Schema.Literal("inspect_loss"), maxCents }),
  Schema.Struct({
    type: Schema.Literal("file_loss"),
    lossId: evidenceKey,
    evidenceId: evidenceKey,
    units: positive(100_000_000),
  }),
])
export type IncidentAction = typeof incidentActions.Type
const actionSchema = Schema.Union([
  incidentActions,
  filing,
  Schema.Struct({
    type: Schema.Literal("irrigate"),
    job: positive(1_000_000_000),
    quantity: positive(30),
  }),
  Schema.Struct({ type: Schema.Literal("inspect"), job: positive(1_000_000_000) }),
  traded,
  Schema.Struct({
    type: Schema.Literal("future"),
    contract: site,
    side: Schema.Literals(["long", "short"]),
    quantity,
    limit: positive(100000),
  }),
  Schema.Struct({ type: Schema.Literal("sample_soil"), ...plotAddress }),
  Schema.Struct({ type: Schema.Literal("fertilize"), ...plotAddress, grams: positive(5000) }),
  Schema.Struct({ type: Schema.Literal("build"), asset: Schema.Literals(assets), site }),
  Schema.Struct({
    type: Schema.Literal("start"),
    recipe: Schema.Literals(Object.keys(processes) as Recipe[]),
    slot: Schema.optionalKey(index(3)),
    water: Schema.optionalKey(index(30)),
    harvestPolicy: Schema.optionalKey(Schema.Literals(["wait", "proceed"])),
    site,
  }),
  Schema.Struct({
    type: Schema.Literal("ship"),
    truck: Schema.optionalKey(truck),
    to: Schema.optionalKey(site),
    site,
    good,
    quantity,
    carrier: index(11),
    maxFee: index(100000),
  }),
  Schema.Struct({ type: Schema.Literal("reposition"), site, to: site, truck }),
  Schema.Struct({ type: Schema.Literal("repair"), site, truck }),
  Schema.Struct({ type: Schema.Literal("refuel"), site, truck, litres: positive(10000) }),
  Schema.Struct({
    type: Schema.Literal("service"),
    site,
    asset: Schema.Literals(assets.filter((x) => x !== "truck")),
    slot: index(3),
  }),
  Schema.Struct({ type: Schema.Literal("tariff"), site, cents: index(10000) }),
  Schema.Struct({ type: Schema.Literal("cool"), site, enabled: Schema.Boolean }),
  Schema.Struct({ type: Schema.Literal("borrow"), ...currencies }),
  Schema.Struct({ type: Schema.Literal("repay"), ...currencies }),
])
export const planSchema = Schema.Struct({
  seat: index(11),
  tick: index(1_000_000_000),
  actions: Schema.Array(actionSchema).check(Schema.isMaxLength(24)),
})
export type Action = typeof actionSchema.Type
export type Plan = typeof planSchema.Type
export const rulesVersion = "acreworld/0.8.0"
export const catalog = {
  rulesVersion,
  goods,
  assets,
  costs,
  processes,
  base,
  life,
  units:
    "All money in integer cents, lots in product-specific units. One tick = 6 hours. All numbers are synthetic.",
  timing:
    "Queue one immutable batch per firm for current tick. Tick driver advances independently. Nonmarket actions run before single-tick orders. Output and deliveries available at following boundaries. Read history for execution.",
  logistics:
    "Ship one directed edge. Select a carrier and optionally a truck ID for self-carriage. Check unit and mass limits, fuel and condition. maxFee is total. Tariff in cents per unit applies from next tick. Zero closes service. The truck stays at destination. Use reposition for empty journeys. refuel and repair require a parked truck you own and an enabled service at that site.",
  incident:
    "If observe.incident is present, see monitoring, response and claims in the office. Service fees are capped by maxCents. File the exact lost units and evidence by the deadline.",
  cooling:
    "One chiller protects up to 40 oldest units per tick at its site. Operating fee 65 cents per chiller per tick. Shelf life in nominal ambient ticks.",
  credit:
    "See firm.creditLimitCents and catalog.finance. Interest accrues each tick on principal plus capitalized interest.",
  water:
    "Cereal, pulse and orchard jobs inherit plot moisture. start.water is an optional initial withdrawal from zero to recipe capacity. Use inspect for a paid reading at the next boundary (25 cents). Irrigate up to 30 water units at 15 cents each, subject to basin balance and any withdrawal rights. See waterRules.deliveryBps for outdoor conveyance. Job IDs come from observe.",
  exchange:
    "One order per site and good. Limit in cents per unit. Outside bidder/seller has seat -1. Unfilled orders expire. Seller proceeds release after finance.settlementTicks. Lot remaining is quarter-ticks at ambient temperature.",
  examples: [
    { type: "inspect", job: 1 },
    { type: "sample_soil", site: "valley", asset: "field", slot: 0 },
    { type: "fertilize", site: "valley", asset: "field", slot: 0, grams: 500 },
    { type: "start", site: "valley", slot: 0, recipe: "pulse", water: 10 },
    { type: "irrigate", job: 1, quantity: 8 },
    { type: "build", asset: "mill", site: "city" },
    { type: "start", recipe: "milling", site: "valley" },
    { type: "buy", good: "grain", site: "valley", quantity: 10, limit: 230 },
    { type: "sell", good: "flour", site: "city", quantity: 8, limit: 280 },
    { type: "ship", site: "valley", good: "flour", quantity: 8, carrier: 0, maxFee: 200 },
    { type: "reposition", site: "valley", to: "city", truck: 1 },
    { type: "refuel", site: "valley", truck: 1, litres: 10 },
    { type: "repair", site: "valley", truck: 1 },
    { type: "service", site: "valley", asset: "mill", slot: 0 },
    { type: "tariff", site: "valley", cents: 12 },
    { type: "cool", site: "city", enabled: true },
    { type: "borrow", cents: 10000 },
    { type: "repay", cents: 10000 },
  ],
}
