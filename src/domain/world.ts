import type { Incident } from "./incident.ts"
import type { Accounts } from "./rights.ts"
import type { Office } from "./office/types.ts"
import { pool } from "./margin.ts"
import type { Plot } from "./plot-state.ts"
import type { WaterBudget } from "./hydrology.ts"
import type { Truck } from "./fleet.ts"
import type { Machine } from "./equipment.ts"
import type { Episode, Manifest } from "./setup.ts"
import { goods, life, type Asset, type Good, type Recipe, type Site } from "./catalog.ts"
// Each fractional carry uses the same denominator. Under the schema bounds,
// both 800 × 10,000 × scale and (10,000,000 + 4,800) × scale are safe integers.
export const thermalScale = 100_000_000
export interface Lot {
  thermal?: {
    tempDeciC: number
    doseDeciCHours: number
    tempRemainder?: number
    doseRemainder?: number
  }
  outageStock?: true
  originJob?: number
  good: Good
  quantity: number
  remaining: number
}
export interface Facility {
  assets: Record<Asset, number>
  machines: Partial<Record<Asset, Machine[]>>
  stock: Lot[]
  tariff: number
  cooling: boolean
}
export interface Firm {
  seat: number
  creditLimitCents: number
  cash: number
  debt: number
  accrued: number
  depots: Record<Site, Facility>
  receipts: { due: number; cents: number; lossId?: string }[]
}
export interface Event {
  seat: number | null
  kind: string
  [key: string]: unknown
}
export interface Job {
  slot: number
  id: number
  moisture: number
  demand: number
  actual: number
  reading: { tick: number; moisture: number } | null
  owner: number
  site: Site
  recipe: Recipe
  due: number
  harvestPolicy?: "wait" | "proceed"
  harvestDelay?: number
  hailLossBps?: number
  stress: number
}
export interface Shipment {
  truck: number
  owner: number
  carrier: number
  to: Site
  from: Site
  due: number
  cargo: Lot[]
}
export interface World {
  incident?: Incident
  initial: Manifest
  version: string
  seed: number
  tick: number
  firms: Firm[]
  offices: Office[]
  events: Event[]
  plots: Plot[]
  jobs: Job[]
  trucks: Truck[]
  coldCase?: {
    lossId: string
    owner: number
    lostUnits: number
    cents: number
    due: number
    settled: boolean
  }
  rights?: Accounts
  runoffCarry?: number
  waterBudget: WaterBudget
  shipments: Shipment[]
  positions: { contract: string; seat: number; units: number }[]
  pressure: Record<string, number>
  nextJob: number
  externalCash: number
  water: number
  outageUntil: number
  market: Trade[]
  climate: Climate
}
export interface Trade {
  site: Site
  good: Good
  cents: number
  quantity: number
}
export interface Climate {
  episode?: Episode["type"]
  rain: number
  heat: boolean
  outage: boolean
  roadDelay: boolean
}

export function lot(good: Good, quantity: number): Lot {
  return { good, quantity, remaining: life[good] * 4 }
}

export function at(f: Firm, site: string): Facility {
  const d = f.depots[site]
  if (!Object.hasOwn(f.depots, site) || !d) throw new RangeError("Unknown site")
  return d
}

export function quantity(f: Facility, good: Good): number {
  return f.stock.reduce((n, l) => n + (l.good === good ? l.quantity : 0), 0)
}

// First expiry, first out. A partial sale inherits its original remaining life.
export function remove(f: Facility, good: Good, amount: number): Lot[] {
  const out: Lot[] = []
  for (const l of f.stock.toSorted((a, b) => a.remaining - b.remaining)) {
    if (l.good !== good || !amount) continue
    const n = Math.min(l.quantity, amount)
    const portion = { ...l, quantity: n }
    // Inventory cover stays with the original owner and depot.
    delete portion.outageStock
    out.push(portion)
    l.quantity -= n
    amount -= n
  }
  if (amount) throw new Error("internal stock mismatch")
  f.stock = f.stock.filter((l) => l.quantity > 0)
  return out
}

export function payment(w: World, f: Firm, cents: number): void {
  f.cash -= cents
  w.externalCash += cents
}

export function money(w: World): number {
  return (
    pool(w) +
    w.externalCash +
    w.firms.reduce((n, f) => n + f.cash + f.receipts.reduce((r, x) => r + x.cents, 0), 0)
  )
}

export function validate(w: World): boolean {
  return w.firms.every(
    (f) =>
      Number.isSafeInteger(f.cash) &&
      f.cash >= 0 &&
      Number.isSafeInteger(f.debt) &&
      w.initial.setup.sites.every(({ id: s }) =>
        at(f, s).stock.every((l) => l.quantity > 0 && l.remaining > 0 && goods.includes(l.good)),
      ),
  )
}

export function firm(w: World, seat: number): Firm {
  const f = w.firms[seat]
  if (!f) throw new RangeError("unknown seat")
  return f
}
