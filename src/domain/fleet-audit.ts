import { Equal } from "effect"
import { interrupted, progress } from "./diversion.ts"
import { Balance } from "../core/balance.ts"
import type { Route } from "./setup.ts"
import type { Trip, Truck } from "./fleet.ts"
import { fleetRules } from "./fleet-rules.ts"
import { grams } from "./materials.ts"
import type { Event, Shipment, World } from "./world.ts"

function inRange(n: number, min: number, max: number) {
  return Number.isSafeInteger(n) && n >= min && n <= max
}

function validTruck(t: Truck) {
  return (
    inRange(t.conditionBps, 0, fleetRules.conditionBps) &&
    inRange(t.fuelLitres, 0, t.tankLitres) &&
    inRange(t.tankLitres, 1, 10000) &&
    inRange(t.payloadGrams, 1, 1_000_000_000) &&
    inRange(t.odometerKm, 0, Number.MAX_SAFE_INTEGER)
  )
}

function carries(t: Truck, s: Shipment) {
  const p = t.trip
  return (
    p?.loaded &&
    t.owner === s.carrier &&
    s.from === p.from &&
    s.to === p.to &&
    s.due === p.due &&
    s.cargo.reduce((total, l) => total + grams(l.good, l.quantity), 0) <= t.payloadGrams
  )
}

// Parked counts and in-flight manifests are independent projections of the
// fleet. Each loaded truck must have exactly one shipment, even after spoilage.
function depotCounts(w: World) {
  const parking = new Balance()
  for (const f of w.firms) {
    for (const [site, d] of Object.entries(f.depots)) {
      parking.post([f.seat, site].join("/"), d.assets.truck)
    }
  }
  return parking
}

function track(w: World, t: Truck, parking: Balance, loaded: Set<number>) {
  const f = w.firms[t.owner]
  if (!f || !validTruck(t)) return false
  if (t.trip) {
    if (!onRoad(w, t)) return false
    if (t.trip.loaded) loaded.add(t.id)
  } else {
    if (t.site === null || !Object.hasOwn(f.depots, t.site)) return false
    parking.post([f.seat, t.site].join("/"), -1)
  }
  return true
}

function locations(w: World) {
  const parking = depotCounts(w)
  const loaded = new Set<number>()
  for (const [index, t] of w.trucks.entries()) {
    if (t.id !== index + 1 || !track(w, t, parking, loaded)) return false
  }
  if (!parking.balanced() || loaded.size !== w.shipments.length) return false
  return w.shipments.every((s) => {
    const t = w.trucks[s.truck - 1]
    return t && w.firms[s.owner] && loaded.delete(s.truck) && carries(t, s)
  })
}

function onRoad(w: World, t: Truck) {
  const p = t.trip
  if (!p || t.site !== null || p.departed >= w.tick || p.due <= w.tick) return false
  const r = w.initial.setup.routes.find((r) => r.from === p.from && r.to === p.to)
  if (!r) return false
  return feasible(w, t, p, r)
}

function extraKm(w: World, p: Trip) {
  return p.change?.kind === "detour"
    ? (w.initial.setup.commerce?.washouts?.find((c) => c.from === p.from && c.to === p.to)?.detour
        ?.extraKm ?? 0)
    : 0
}

function feasible(w: World, t: Truck, p: Trip, r: Route) {
  const extra = extraKm(w, p)
  const delay = (p.change?.previousDue ?? p.due) - p.departed - r.transitTicks
  const drivingTicks = p.due - Math.max(w.tick, p.change?.resume ?? 0)
  // Fuel is rounded over the whole trip, including any completed detour segment.
  const remainingLitres = progress(p, p.due).litres - progress(p, w.tick).litres
  return (
    (delay === 0 || delay === 1) &&
    p.distanceKm === extra + (r.distanceKm ?? r.transitTicks * fleetRules.defaultKmPerTransitTick) &&
    inRange(remainingLitres, 0, t.fuelLitres) &&
    t.conditionBps >= drivingTicks * fleetRules.wearBpsPerTick
  )
}

function physical(residual: Balance, id: number, litres: number, condition: number, km: number) {
  residual.post([id, "fuel"].join("/"), litres)
  residual.post([id, "condition"].join("/"), condition)
  residual.post([id, "odometer"].join("/"), km)
}

function receipt(residual: Balance, e: Event) {
  if (typeof e.truck !== "number") return
  if (e.kind === "departure") {
    residual.post([e.truck, "at", e.from].join("/"), -1)
    residual.post([e.truck, "at", e.to].join("/"), 1)
  }
  if (e.kind === "drive")
    physical(residual, e.truck, -Number(e.litres), -Number(e.wearBps), Number(e.km))
  if (e.kind === "refuel" || e.kind === "repair")
    physical(residual, e.truck, Number(e.litres), Number(e.restoredBps), 0)
}

function truckBuild(a: unknown): a is { site: string } {
  if (typeof a !== "object" || a === null) return false
  return (
    "type" in a &&
    a.type === "build" &&
    "asset" in a &&
    a.asset === "truck" &&
    "site" in a &&
    typeof a.site === "string"
  )
}

function openingSites(w: World, residual: Balance, nextId: number) {
  for (const e of w.events) {
    receipt(residual, e)
    if (e.kind !== "executed" || !truckBuild(e.action)) continue
    if (w.trucks[nextId - 1]?.owner !== e.seat) return false
    residual.post([nextId++, "at", e.action.site].join("/"), 1)
  }
  return nextId === w.trucks.length + 1
}

// On dispatch move the truck's accounting address to the destination. The
// physical parking balance remains separate until the trip reaches its due tick.
function position(residual: Balance, t: Truck, sign: number) {
  residual.post([t.id, "at", t.site ?? t.trip?.to].join("/"), sign)
}

function staysOnCourse(prior: World, prev: Truck, t: Truck, tick: number) {
  if (!prev.trip) return true
  const expected = interrupted(prior, prev, prev.trip)
  return expected.due === tick ? t.site === expected.to : Equal.equals(t.trip, expected)
}

function sameVehicle(prev: Truck, t: Truck) {
  return (
    prev.id === t.id &&
    prev.owner === t.owner &&
    prev.payloadGrams === t.payloadGrams &&
    prev.tankLitres === t.tankLitres
  )
}

function beginning(residual: Balance, id: number, prev: Truck | undefined) {
  physical(
    residual,
    id,
    prev?.fuelLitres ?? fleetRules.tankLitres,
    prev?.conditionBps ?? fleetRules.conditionBps,
    prev?.odometerKm ?? 0,
  )
}

type DispatchRecord = Partial<Record<"loaded" | "freight" | "booking" | "departure", Event>>

function matchesTicket(ticket: Event, departure: Event, fee: number) {
  return (
    ticket.from === departure.from &&
    ticket.to === departure.to &&
    ticket.due === departure.due &&
    ticket.fee === fee
  )
}

function loadQuantity(route: Route, loaded: Event, departure: Event) {
  const { quantity } = loaded
  if (loaded.site !== route.from || typeof quantity !== "number") return undefined
  if (!inRange(quantity, 1, route.capacity)) return undefined
  return departure.cost === route.baseCents + route.unitCents * quantity ? quantity : undefined
}

// A tariff change applies after dispatch. A pair of matching receipts alone
// cannot show that either party paid the published opening tariff.
function openingFee(prior: World, route: Route, carrier: number, client: number, units: number) {
  if (carrier === client) return 0
  const tariff = prior.firms[carrier]?.depots[route.from]?.tariff
  return tariff ? tariff * units : undefined
}

function mirrored(booking: Event | undefined, departure: Event, client: number, fee: number) {
  if (client === departure.seat) return booking === undefined
  return (
    booking?.seat === client &&
    booking.carrier === departure.seat &&
    matchesTicket(booking, departure, fee)
  )
}

function invoiced(prior: World, route: Route, record: DispatchRecord, departure: Event) {
  const { loaded, freight, booking } = record
  if (!loaded || !freight || departure.seat === null || loaded.seat === null) return false
  if (freight.seat !== departure.seat || freight.client !== loaded.seat) return false
  const units = loadQuantity(route, loaded, departure)
  if (!units) return false
  const fee = openingFee(prior, route, departure.seat, loaded.seat, units)
  if (fee === undefined || !matchesTicket(freight, departure, fee)) return false
  return mirrored(booking, departure, loaded.seat, fee)
}

function charged(prior: World, record: DispatchRecord) {
  const { departure } = record
  if (!departure) return false
  const route = prior.initial.setup.routes.find(
    (r) => r.from === departure.from && r.to === departure.to,
  )
  if (!route) return false
  if (departure.loaded === true) return invoiced(prior, route, record, departure)
  return (
    departure.loaded === false &&
    departure.cost === route.baseCents &&
    !record.loaded &&
    !record.booking &&
    !record.freight
  )
}

function isDispatch(kind: string): kind is keyof DispatchRecord {
  return kind === "loaded" || kind === "freight" || kind === "booking" || kind === "departure"
}

function validCharges(w: World, prior: World) {
  const dispatches = new Map<number, DispatchRecord>()
  for (const e of w.events) {
    const { kind, truck } = e
    if (!isDispatch(kind)) continue
    if (typeof truck !== "number" || !w.trucks[truck - 1]) return false
    const record = dispatches.get(truck) ?? {}
    if (record[kind]) return false
    record[kind] = e
    dispatches.set(truck, record)
  }
  for (const record of dispatches.values()) if (!charged(prior, record)) return false
  return true
}

export function validFleet(w: World, prior?: World): boolean {
  if (!locations(w)) return false
  if (!prior) return true
  if (!validCharges(w, prior)) return false
  const residual = new Balance()
  if (!openingSites(w, residual, prior.trucks.length + 1)) return false
  for (const [i, t] of w.trucks.entries()) {
    const prev = prior.trucks[i]
    if (prev) {
      if (!sameVehicle(prev, t) || !staysOnCourse(prior, prev, t, w.tick)) return false
      position(residual, prev, 1)
    }
    position(residual, t, -1)
    beginning(residual, t.id, prev)
    physical(residual, t.id, -t.fuelLitres, -t.conditionBps, -t.odometerKm)
  }
  return residual.balanced()
}
