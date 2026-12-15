import { fleetRules } from "../fleet-rules.ts"
import { goods } from "../catalog.ts"
import { desk, operation, reports, siteField, table, type View } from "./contract.ts"

const vehicle = { site: siteField, truck: "Owned truck ID" }
const to = { label: "Destination", options: "sites" } as const
const pages = {
  desk: desk(
    "Transport",
    "Read routes and capacity before dispatch. Check the manifest for customer freight, owned cargo and arrival ticks. Use history to confirm individual departures and charges.",
  ),
  shipment: operation(
    "ship",
    "Ship goods",
    "Use your own seat for self-carriage or select a carrier by seat from freight offers. The carrier assigns a truck. Maximum fee applies to the entire load.",
    {
      site: siteField,
      to,
      carrier: "Carrier seat",
      good: { label: "Product", options: goods },
      quantity: "Units",
      maxFee: "Total fee ceiling (cents)",
    },
  ),
  move: operation(
    "reposition",
    "Empty run",
    "Relocate a parked truck. It needs fuel and service life for the route.",
    { ...vehicle, to },
  ),
  fuel: operation("refuel", "Refuel", "Buy fuel for a parked truck at its current site.", {
    ...vehicle,
    litres: "Litres",
  }),
  repair: operation(
    "repair",
    "Repair",
    "Restore one parked truck at the current site's repair rate.",
    vehicle,
  ),
  tariff: operation(
    "tariff",
    "Freight offer",
    "Publish a per-unit fee at this site for the next tick. Zero closes the service.",
    { site: siteField, cents: "Cents per unit" },
  ),
}
function manifest(v: View) {
  const rows = v.cargo.flatMap((s) =>
    s.cargo.map((l) => [
      s.owner === v.seat ? "Owned" : "Customer custody",
      s.owner,
      s.carrier,
      s.truck,
      s.from,
      s.to,
      s.due,
      l.good,
      l.quantity,
    ]),
  )
  return table(["Title", "Owner", "Carrier", "Truck", "From", "To", "Due", "Good", "Units"], rows)
}
function trucks(v: View) {
  return table(
    ["Truck", "Site", "Destination", "Due", "Fuel L", "Tank L", "Payload g", "Condition bps"],
    v.trucks.map((t) => [
      t.id,
      t.site ?? "On road",
      t.trip?.to ?? "—",
      t.trip?.due ?? "—",
      t.fuelLitres,
      t.tankLitres,
      t.payloadGrams,
      t.conditionBps,
    ]),
  )
}
function lanes(v: View) {
  return [
    table(
      ["From", "To", "Ticks", "Km", "Unit cap", "Payload g", "Base ¢", "Per unit ¢"],
      v.routes.map((r) => [
        r.from,
        r.to,
        r.transitTicks,
        r.distanceKm ?? r.transitTicks * fleetRules.defaultKmPerTransitTick,
        r.capacity,
        r.payloadGrams ?? "—",
        r.baseCents,
        r.unitCents,
      ]),
    ),
    "Station prices. Zero means unavailable.",
    table(
      ["Site", "¢/litre", "¢/condition bp"],
      v.sites.map((s) => [
        s.id,
        s.fuelCentsPerLitre ?? fleetRules.fuelCentsPerLitre,
        s.repairCentsPerBps ?? fleetRules.repairCentsPerBps,
      ]),
    ),
    "Public freight offers",
    table(
      ["Carrier seat", "Site", "Trucks", "Fee ¢/unit"],
      v.freight.map((q) => [q.seat, q.site, q.trucks, q.tariff]),
    ),
  ].join("\n\n")
}
export const dispatch = reports("dispatch", "Dispatch", pages, (v) => ({
  status: v.trucks.length === 1 ? "1 truck" : String(v.trucks.length) + " trucks",
  reports: [
    { name: "routes", title: "Routes and carriers", body: lanes(v) },
    { name: "manifest", title: "Manifest and custody", body: manifest(v) },
    { name: "fleet", title: "Fleet register", body: trucks(v) },
  ],
}))
