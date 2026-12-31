import type { Action, Site } from "./catalog.ts"
import type { Route, Setup } from "./setup.ts"
import { grams } from "./materials.ts"
import { at, firm, payment, quantity, remove, type Firm, type World } from "./world.ts"

import { closure, interrupted, progress } from "./diversion.ts"
import { fleetRules } from "./fleet-rules.ts"
export interface TruckOptions {
  tankLitres?: number
  fuelLitres?: number
  payloadGrams?: number
  conditionBps?: number
}

export interface Trip {
  change?: {
    kind: "wait" | "detour"
    tick: number
    completedKm: number
    resume: number
    previousDue: number
  }
  from: Site
  to: Site
  departed: number
  due: number
  distanceKm: number
  loaded: boolean
}

export interface Truck extends Required<TruckOptions> {
  id: number
  owner: number
  site: Site | null
  trip: Trip | null
  odometerKm: number
}

type Ship = Extract<Action, { type: "ship" }>
type Dispatch = Ship | Extract<Action, { type: "reposition" }>
type Service = Extract<Action, { type: "refuel" | "repair" }>
type Outcome = string | undefined

// IDs are stable, one-based and allocated in insertion order. The depot count
// already includes the truck at setup or construction.
export function addTruck(w: World, owner: number, site: Site, options: TruckOptions = {}): void {
  const tankLitres = options.tankLitres ?? fleetRules.tankLitres
  w.trucks.push({
    id: w.trucks.length + 1,
    owner,
    site,
    trip: null,
    tankLitres,
    fuelLitres: options.fuelLitres ?? tankLitres,
    payloadGrams: options.payloadGrams ?? fleetRules.payloadGrams,
    conditionBps: options.conditionBps ?? fleetRules.conditionBps,
    odometerKm: 0,
  })
}

function parked(t: Truck, owner: number, site: Site): boolean {
  return t.owner === owner && t.site === site && t.trip === null
}

// The public offer is a count. Route, weight, time and fuel are checked at booking.
export function available(w: World, owner: number, site: Site): number {
  return w.trucks.filter(
    (t) => parked(t, owner, site) && t.fuelLitres > 0 && t.conditionBps >= fleetRules.wearBpsPerTick,
  ).length
}

function serviceCost(site: Setup["sites"][number], litres: number, restoredBps: number) {
  return (
    litres * (site.fuelCentsPerLitre ?? fleetRules.fuelCentsPerLitre) +
    restoredBps * (site.repairCentsPerBps ?? fleetRules.repairCentsPerBps)
  )
}

function service(w: World, f: Firm, a: Service): Outcome {
  const t = w.trucks[a.truck - 1]
  if (!t || !parked(t, f.seat, a.site)) return "truck unavailable"
  const site = w.initial.setup.sites.find((s) => s.id === a.site)
  if (!site) return "unknown site"
  const litres = a.type === "refuel" ? a.litres : 0
  const restoredBps = a.type === "repair" ? fleetRules.conditionBps - t.conditionBps : 0
  if (t.fuelLitres + litres > t.tankLitres) return "tank capacity"
  const cents = serviceCost(site, litres, restoredBps)
  if (!cents) return "service unavailable or unnecessary"
  if (f.cash < cents) return "working capital"
  payment(w, f, cents)
  t.fuelLitres += litres
  t.conditionBps += restoredBps
  w.events.push({ kind: a.type, seat: f.seat, site: a.site, truck: t.id, cents, litres, restoredBps })
  return undefined
}

function routeFor(w: World, a: Dispatch) {
  const routes = w.initial.setup.routes.filter((r) => r.from === a.site)
  if (a.to === undefined) return routes.length === 1 ? routes[0] : undefined
  return routes.find((r) => r.to === a.to)
}

function planTrip(w: World, r: Route, loaded: boolean): Trip {
  return {
    from: r.from,
    to: r.to,
    departed: w.tick,
    due: w.tick + r.transitTicks + Number(w.climate.roadDelay),
    distanceKm: r.distanceKm ?? r.transitTicks * fleetRules.defaultKmPerTransitTick,
    loaded,
  }
}

function select(w: World, carrier: Firm, a: Dispatch, p: Trip, mass: number) {
  const required = progress(p, p.due).litres
  const wear = (p.due - p.departed) * fleetRules.wearBpsPerTick
  return w.trucks.find(
    (t) =>
      (a.truck === undefined || t.id === a.truck) &&
      parked(t, carrier.seat, p.from) &&
      t.payloadGrams >= mass &&
      t.fuelLitres >= required &&
      t.conditionBps >= wear,
  )
}

function book(w: World, client: Firm, a: Ship, carrier: Firm, t: Truck, p: Trip, cost: number): Outcome {
  const tariff = at(carrier, a.site).tariff
  if (client !== carrier && !tariff) return "no service"
  const fee = client === carrier ? 0 : tariff * a.quantity
  if (fee > a.maxFee || client.cash < fee || carrier.cash + fee < cost) return "freight budget"
  const depot = at(client, a.site)
  if (quantity(depot, a.good) < a.quantity) return "missing cargo"
  const cargo = remove(depot, a.good, a.quantity)
  client.cash -= fee
  carrier.cash += fee
  const { from, to, due } = p
  w.shipments.push({ owner: client.seat, carrier: carrier.seat, truck: t.id, from, to, due, cargo })
  w.events.push({
    kind: "loaded",
    seat: client.seat,
    truck: t.id,
    site: from,
    good: a.good,
    quantity: a.quantity,
    grams: grams(a.good, a.quantity),
  })
  const receipt = { truck: t.id, from, to, due, fee }
  w.events.push({ kind: "freight", seat: carrier.seat, client: client.seat, ...receipt })
  if (client !== carrier)
    w.events.push({ kind: "booking", seat: client.seat, carrier: carrier.seat, ...receipt })
  return undefined
}

function load(a: Dispatch) {
  if (a.type === "reposition") return { mass: 0, units: 0 }
  return { mass: grams(a.good, a.quantity), units: a.quantity }
}

function fits(r: Route, mass: number, units: number) {
  return units <= r.capacity && mass <= (r.payloadGrams ?? Infinity)
}
function dispatch(w: World, f: Firm, a: Dispatch): Outcome {
  const r = routeFor(w, a)
  if (!r) return "unknown or ambiguous route"
  if (closure(w, r)) return "route closed"
  const carrier = a.type === "ship" ? w.firms[a.carrier] : f
  if (!carrier) return "unknown carrier"
  if (carrier !== f && a.truck !== undefined) return "only owner may select a truck"
  const { mass, units } = load(a)
  if (!fits(r, mass, units)) return "route capacity"
  const p = planTrip(w, r, a.type === "ship")
  const t = select(w, carrier, a, p, mass)
  if (!t) return "no eligible truck"
  const cost = r.baseCents + r.unitCents * units
  return depart(w, f, a, carrier, t, p, cost)
}

function depart(
  w: World,
  f: Firm,
  a: Dispatch,
  carrier: Firm,
  t: Truck,
  p: Trip,
  cost: number,
): Outcome {
  if (a.type === "ship") {
    const rejected = book(w, f, a, carrier, t, p, cost)
    if (rejected) return rejected
  } else if (f.cash < cost) return "freight budget"
  payment(w, carrier, cost)
  at(carrier, p.from).assets.truck--
  t.site = null
  t.trip = p
  w.events.push({ kind: "departure", seat: carrier.seat, truck: t.id, cost, ...p })
  return undefined
}

export function fleetAction(w: World, f: Firm, a: Action): Outcome {
  if (a.type === "repair" || a.type === "refuel") return service(w, f, a)
  if (a.type === "ship" || a.type === "reposition") return dispatch(w, f, a)
  return "invalid fleet action"
}

function drive(w: World, t: Truck, p: Trip, next: number): void {
  const start = progress(p, next - 1)
  const end = progress(p, next)
  const km = end.km - start.km
  const litres = end.litres - start.litres
  const wearBps = fleetRules.wearBpsPerTick
  t.fuelLitres -= litres
  t.conditionBps -= wearBps
  t.odometerKm += km
  w.events.push({ kind: "drive", seat: t.owner, truck: t.id, km, litres, wearBps })
}

function changeTrip(w: World, t: Truck, p: Trip) {
  const cargo = w.shipments.find((s) => s.truck === t.id)
  if (cargo) cargo.due = p.due
  const receipt = {
    kind: "journeyChange",
    truck: t.id,
    from: p.from,
    to: p.to,
    due: p.due,
    distanceKm: p.distanceKm,
    change: p.change,
  }
  w.events.push({ ...receipt, seat: t.owner })
  if (cargo && cargo.owner !== t.owner) w.events.push({ ...receipt, seat: cargo.owner })
}

// A truck stays occupied even if every unit of its cargo spoiled on the road.
export function moveTrucks(w: World, next: number): void {
  reportClosures(w)
  for (const t of w.trucks) {
    const p = t.trip
    if (!p) continue
    const adjusted = interrupted(w, t, p)
    if (adjusted !== p) {
      changeTrip(w, t, adjusted)
      t.trip = adjusted
    }
    if ((adjusted.change?.resume ?? 0) > w.tick) continue
    drive(w, t, adjusted, next)
    if (adjusted.due > next) continue
    t.site = p.to
    t.trip = null
    at(firm(w, t.owner), p.to).assets.truck++
    w.events.push({ kind: "parked", seat: t.owner, truck: t.id, site: p.to })
  }
  w.shipments = w.shipments.filter((s) => {
    if (s.due > next) return true
    at(firm(w, s.owner), s.to).stock.push(...s.cargo)
    w.events.push({ seat: s.owner, kind: "arrival", site: s.to, truck: s.truck, cargo: s.cargo })
    return false
  })
}

function reportClosures(w: World) {
  for (const c of w.initial.setup.commerce?.washouts ?? []) {
    if (c.tick === w.tick)
      w.events.push({
        kind: "washout",
        seat: null,
        from: c.from,
        to: c.to,
        reopens: c.tick + c.closedTicks,
      })
  }
}
