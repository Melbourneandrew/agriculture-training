import { tend, grow } from "./water.ts"
import { costs, recipe, sites, type Action, type Site } from "./catalog.ts"
import { firm, lot, other, payment, quantity, remove, type World, type Firm, type Lot } from "./world.ts"

type Command<T extends string> = Extract<Action, { type: T }>
type Outcome = string | undefined

function start(w: World, f: Firm, a: Command<"start">): Outcome {
  const depot = f.depots[a.site],
    r = recipe(a.recipe)
  const busy = w.jobs.filter(
    (j) => j.owner === f.seat && j.site === a.site && recipe(j.recipe).asset === r.asset,
  ).length
  if (busy >= depot.assets[r.asset]) return "no available facility"
  if (f.cash < r.cents) return "working capital"
  if (w.water < r.water) return "water unavailable"
  if (r.input && quantity(depot, r.input) < r.units) return "missing input"
  if (r.input) remove(depot, r.input, r.units)
  payment(w, f, r.cents)
  w.water -= r.water
  w.jobs.push({
    id: w.nextJob++,
    reading: null,
    moisture: r.water * 0.85,
    demand: 0,
    actual: 0,
    owner: f.seat,
    site: a.site,
    recipe: a.recipe,
    due: w.tick + r.ticks,
    stress: 0,
  })
  return undefined
}

function build(w: World, f: Firm, a: Command<"build">): Outcome {
  const amount = costs[a.asset],
    site = f.depots[a.site]
  if (f.cash < amount) return "working capital"
  if (site.assets[a.asset] >= 4) return "site limit"
  payment(w, f, amount)
  site.assets[a.asset]++
  return undefined
}

function priceOfTrip(f: Firm, carrier: Firm, a: Command<"ship">): number {
  return carrier === f ? 0 : carrier.depots[a.site].tariff * a.quantity
}

function canFund(f: Firm, carrier: Firm, fee: number, cap: number, fuel: number): boolean {
  return fee <= cap && f.cash >= fee && carrier.cash + fee >= fuel
}

function ship(w: World, f: Firm, a: Command<"ship">): Outcome {
  const carrier = w.firms[a.carrier]
  if (!carrier) return "unknown carrier"
  const depot = carrier.depots[a.site]
  const busy = w.shipments.filter((s) => s.carrier === a.carrier && s.from === a.site).length
  if (busy >= depot.assets.truck || a.quantity > 40) return "truck capacity"
  if (carrier !== f && !depot.tariff) return "no service"
  const fee = priceOfTrip(f, carrier, a)
  const fuel = 50 + 3 * a.quantity
  if (!canFund(f, carrier, fee, a.maxFee, fuel)) return "freight budget"
  if (quantity(f.depots[a.site], a.good) < a.quantity) return "missing cargo"
  const cargo = remove(f.depots[a.site], a.good, a.quantity)
  f.cash -= fee
  carrier.cash += fee
  payment(w, carrier, fuel)
  const due = w.tick + (w.climate.roadDelay ? 3 : 2)
  w.shipments.push({ owner: f.seat, carrier: a.carrier, from: a.site, due, cargo })
  w.events.push({ kind: "freight", seat: a.carrier, client: f.seat, fee, fuel, due })
  return undefined
}

function credit(w: World, f: Firm, a: Command<"borrow" | "repay">): Outcome {
  const cents = a.type === "borrow" ? a.cents : -a.cents
  if (f.debt + cents > 120_000 && cents > 0) return "credit limit"
  if (f.debt + cents < 0 || f.cash + cents < 0) return "repayment exceeds available funds or debt"
  f.debt += cents
  payment(w, f, -cents)
  return undefined
}

export function operate(w: World, f: Firm, a: Action): Outcome {
  if (a.type === "inspect" || a.type === "irrigate") return tend(w, f, a)
  switch (a.type) {
    case "build":
      return build(w, f, a)
    case "start":
      return start(w, f, a)
    case "ship":
      return ship(w, f, a)
    case "borrow":
    case "repay":
      return credit(w, f, a)
    case "cool":
      f.depots[a.site].cooling = a.enabled
      return undefined
    default:
      return "invalid phase"
  }
}

function age(w: World, seat: number, stock: Lot[], capacity: number, place: string): Lot[] {
  const result: Lot[] = []
  const rate = w.climate.heat ? 6 : 4
  for (const l of stock.toSorted((a, b) => a.remaining - b.remaining)) {
    const protectedUnits = Math.min(capacity, l.quantity)
    capacity -= protectedUnits
    for (const [n, loss] of [
      [protectedUnits, 1],
      [l.quantity - protectedUnits, rate],
    ] as const) {
      if (n === 0) continue
      if (l.remaining > loss) result.push({ ...l, remaining: l.remaining - loss, quantity: n })
      else w.events.push({ seat, kind: "spoilage", place, good: l.good, quantity: n })
    }
  }
  return result
}

function cool(w: World, f: Firm, site: Site): void {
  const d = f.depots[site]
  const n = d.cooling && !w.climate.outage ? Math.min(d.assets.chiller, Math.floor(f.cash / 65)) : 0
  if (n) payment(w, f, n * 65)
  if (d.cooling) w.events.push({ seat: f.seat, kind: "cooling", site, active: n, fee: n * 65 })
  d.stock = age(w, f.seat, d.stock, n * 40, site)
}

// Interest uses an integer carry in cent-ticks. Cash and external settlement move separately.
function settle(w: World, f: Firm, next: number): void {
  f.accrued += f.debt
  const interest = Math.floor(f.accrued / 14600)
  f.debt += interest
  f.accrued %= 14600
  if (interest) w.events.push({ seat: f.seat, kind: "interest", cents: interest })
  f.receipts = f.receipts.filter((r) => {
    if (r.due > next) return true
    f.cash += r.cents
    w.events.push({ seat: f.seat, kind: "settlement", cents: r.cents })
    return false
  })
}

function process(w: World, next: number): void {
  w.jobs = w.jobs.filter((j) => {
    const r = recipe(j.recipe)
    grow(w, j)
    const exposed = r.asset === "pond"
    if (w.climate.heat && exposed) j.stress++
    if (j.due > next) return true
    const factor = j.demand ? Math.max(0, 1 - 1.25 * (1 - j.actual / j.demand)) : 1
    const amount = Math.floor(r.yield * factor * (1 - (0.45 * j.stress) / r.ticks))
    if (amount) firm(w, j.owner).depots[j.site].stock.push(lot(r.good, amount))
    w.events.push({
      seat: j.owner,
      kind: "output",
      recipe: j.recipe,
      good: r.good,
      quantity: amount,
      site: j.site,
      stress: j.stress,
      waterUsed: j.actual,
      demand: j.demand,
    })
    return false
  })
}

export function elapse(w: World): void {
  const next = w.tick + 1
  for (const f of w.firms) {
    for (const s of sites) cool(w, f, s)
    settle(w, f, next)
  }
  w.shipments = w.shipments.filter((s) => {
    s.cargo = age(w, s.owner, s.cargo, 0, "road")
    if (s.due > next) return true
    const site = other(s.from)
    firm(w, s.owner).depots[site].stock.push(...s.cargo)
    w.events.push({ seat: s.owner, kind: "arrival", site, cargo: s.cargo })
    return false
  })
  process(w, next)
  w.tick = next
}
