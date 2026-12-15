import { Schema } from "effect"
import {
  assets,
  goods,
  rulesVersion,
  sites,
  life,
  type Asset,
  type Good,
  type Recipe,
  type Site,
  type Scenario,
  scenarioSchema,
} from "./catalog.ts"

export interface Lot {
  good: Good
  quantity: number
  remaining: number
}
export interface Facility {
  assets: Record<Asset, number>
  stock: Lot[]
  tariff: number
  cooling: boolean
}
export interface Firm {
  seat: number
  cash: number
  debt: number
  accrued: number
  depots: Record<Site, Facility>
  receipts: { due: number; cents: number }[]
}
export interface Event {
  seat: number | null
  kind: string
  [key: string]: unknown
}
export interface Job {
  id: number
  moisture: number
  demand: number
  actual: number
  reading: { tick: number; moisture: number } | null
  owner: number
  site: Site
  recipe: Recipe
  due: number
  stress: number
}
export interface Shipment {
  owner: number
  carrier: number
  from: Site
  due: number
  cargo: Lot[]
}
export interface World {
  scenario: Scenario
  version: string
  seed: number
  tick: number
  firms: Firm[]
  events: Event[]
  jobs: Job[]
  shipments: Shipment[]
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
  rain: number
  heat: boolean
  outage: boolean
  roadDelay: boolean
}

export function lot(good: Good, quantity: number): Lot {
  return { good, quantity, remaining: life[good] * 4 }
}

function depot(): Facility {
  return {
    stock: [],
    tariff: 0,
    cooling: false,
    assets: Object.fromEntries(assets.map((k) => [k, 0])) as Record<Asset, number>,
  }
}

function startup(seat: number): Firm {
  const valley = depot()
  valley.stock.push(lot("grain", 20), lot("feed", 12), lot("fruit", 10))
  return { seat, cash: 180_000, debt: 0, accrued: 0, depots: { valley, city: depot() }, receipts: [] }
}

export function initialize(seed: number, participants: number, scenario: Scenario = []): World {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError("seed must be uint32")
  if (!Number.isInteger(participants) || participants < 1 || participants > 12)
    throw new RangeError("1..12 firms")
  return {
    version: rulesVersion,
    scenario: Schema.decodeUnknownSync(scenarioSchema)(scenario),
    seed,
    tick: 0,
    firms: Array.from({ length: participants }, (_, i) => startup(i)),
    events: [],
    jobs: [],
    nextJob: 1,
    pressure: {},
    shipments: [],
    market: [],
    externalCash: 0,
    water: 60 * participants,
    outageUntil: 0,
    climate: { rain: 0, heat: false, outage: false, roadDelay: false },
  }
}

// FNV-1a key and avalanche mixer. Draws are independent of read or submission order.
export function draw(w: World, key: string): number {
  let x = 2166136261
  for (const ch of [w.seed, w.tick, key].join("/")) x = Math.imul(x ^ ch.charCodeAt(0), 16777619)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function interventions(w: World): void {
  for (const e of w.scenario) {
    if (e.tick !== w.tick) continue
    if (e.type === "outage") {
      w.outageUntil = Math.max(w.outageUntil, w.tick + e.duration)
      w.climate.outage = true
      w.events.push({ seat: null, kind: "outage", duration: e.duration })
    } else {
      const removed = Math.floor((w.water * e.percent) / 100)
      w.water -= removed
      w.events.push({ seat: null, kind: "waterCut", removed })
    }
  }
}

export function weather(w: World): void {
  const dry = w.tick % 1460 < 480
  const rain = draw(w, "rain") < (dry ? 0.06 : 0.28) ? 5 : 0
  if (draw(w, "grid") < 0.012) w.outageUntil = Math.max(w.outageUntil, w.tick + 8)
  w.climate = {
    rain,
    heat: draw(w, "heat") < (dry ? 0.48 : 0.12),
    roadDelay: draw(w, "road") < 0.12,
    outage: w.tick < w.outageUntil,
  }
  const before = w.water
  w.water = Math.min(w.firms.length * 60, w.water + (rain + (dry ? 0 : 1)) * w.firms.length)
  const waterAdded = w.water - before
  interventions(w)
  w.events.push({ seat: null, kind: "weather", ...w.climate, waterAdded })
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
    out.push({ ...l, quantity: n })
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

export function other(site: Site): Site {
  return site === "valley" ? "city" : "valley"
}

export function money(w: World): number {
  return (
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
      sites.every((s) =>
        f.depots[s].stock.every((l) => l.quantity > 0 && l.remaining > 0 && goods.includes(l.good)),
      ),
  )
}

export function firm(w: World, seat: number): Firm {
  const f = w.firms[seat]
  if (!f) throw new RangeError("unknown seat")
  return f
}
