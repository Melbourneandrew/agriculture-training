import { accounts } from "./rights.ts"
import { openOffice } from "./office/records.ts"
import { Effect } from "effect"
import { createPlots } from "./plot-state.ts"
import { emptyWaterBudget } from "./hydrology.ts"
import { addTruck } from "./fleet.ts"
import { install } from "./equipment.ts"
import { classic, decodeStart, decodeManifestSync, type Setup, type Manifest } from "./setup.ts"
import { assets, life, rulesVersion, type Asset, type Scenario } from "./catalog.ts"
import { firm, at, type World, type Facility, type Firm } from "./world.ts"
function depot(): Facility {
  return {
    stock: [],
    machines: {},
    tariff: 0,
    cooling: false,
    assets: Object.fromEntries(assets.map((k) => [k, 0])) as Record<Asset, number>,
  }
}

function startup(seat: number, f: Setup["firms"][number], setup: Setup): Firm {
  const depots: Record<string, Facility> = Object.fromEntries(setup.sites.map((s) => [s.id, depot()]))
  const result = {
    seat,
    cash: f.cashCents,
    creditLimitCents: f.creditLimitCents ?? 120000,
    debt: f.debtCents ?? 0,
    depots,
    accrued: 0,
    receipts: (f.receivables ?? []).map((x) => ({ due: x.dueTick, cents: x.cents })),
  }
  for (const entry of f.depots) {
    const d = at(result, entry.site)
    d.tariff = entry.tariffCents ?? 0
    d.cooling = entry.cooling ?? false
    d.stock = (entry.stock ?? []).map((x) => ({
      good: x.good,
      quantity: x.quantity,
      remaining: (x.remainingTicks ?? life[x.good]) * 4,
    }))
    installAssets(d, entry)
  }
  return result
}

function installAssets(d: Facility, entry: Setup["firms"][number]["depots"][number]) {
  for (const x of entry.assets ?? []) {
    d.assets[x.asset] = x.count
    if (x.asset !== "truck") {
      for (let slot = 0; slot < x.count; slot++) install(d, x.asset, x.conditionBps?.[slot])
    }
  }
}

export function initialize(seed: number, participants: number, scenario: Scenario = []) {
  return materialize(classic(seed, participants, scenario))
}

// Only this private constructor accepts a decoded value. Both adapters revalidate.
export const createWorld = Effect.fn("World.create")(function* (input: unknown) {
  return fromDefinition(yield* decodeStart(input))
})

// Synchronous compatibility entrypoint for existing trusted callers.
export function materialize(manifest: Manifest): World {
  return fromDefinition(decodeManifestSync(manifest))
}
function fromDefinition(validated: Manifest): World {
  const initial = structuredClone(validated)
  const { seed, setup } = initial
  const w: World = {
    initial,
    plots: createPlots(setup),
    offices: setup.firms.flatMap((_, seat) => (setup.office ? [openOffice(setup.office, seat)] : [])),
    trucks: [],
    ...(setup.water.rights ? { rights: accounts(setup.water.rights) } : {}),
    waterBudget: emptyWaterBudget(),
    version: rulesVersion,
    seed,
    tick: 0,
    firms: setup.firms.map((f, i) => startup(i, f, setup)),
    events: [],
    jobs: [],
    nextJob: 1,
    positions: [],
    pressure: {},
    shipments: [],
    market: [],
    externalCash: 0,
    water: setup.water.initial,
    outageUntil: setup.climate?.initialOutageTicks ?? 0,
    climate: {
      rain: 0,
      heat: false,
      outage: Boolean(setup.climate?.initialOutageTicks),
      roadDelay: false,
    },
  }
  for (const [owner, f] of setup.firms.entries()) {
    for (const d of f.depots) {
      const n = at(firm(w, owner), d.site).assets.truck
      for (let slot = 0; slot < n; slot++) addTruck(w, owner, d.site, d.trucks?.[slot])
    }
  }
  return w
}
