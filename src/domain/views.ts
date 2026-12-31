import { incidentView } from "./incident.ts"
import { coverView } from "./cold-cover.ts"
import { closureView } from "./commerce.ts"
import { rightsView } from "./rights.ts"
import { hailView } from "./hail.ts"
import { observations } from "./plot-state.ts"
import { quotes, publishedIndices } from "./pricing.ts"
import { clearingView } from "./margin.ts"
import { available } from "./fleet.ts"
import { calendar } from "./calendar.ts"
import { at, firm, type World, type Event } from "./world.ts"
export function visibleEvents(events: Event[], seat: number) {
  return structuredClone(events.filter((e) => e.seat === null || e.seat === seat))
}
// Define the participant shape explicitly so adding hidden fields to the world
// cannot accidentally publish them via observation.
function owned(w: World, f: World["firms"][number]) {
  const { seat, cash, debt, accrued, creditLimitCents, receipts } = f
  const rule = w.initial.setup.commerce?.coldChain
  const monitored = rule?.incident && rule.cover?.seat === seat ? rule.cover.site : undefined
  const depots = Object.fromEntries(
    Object.entries(f.depots).map(([id, d]) => {
      const { stock, assets, machines, tariff, cooling } = d
      const lots =
        id === monitored
          ? stock.map((lot) => {
              const copy = { ...lot }
              delete copy.thermal
              return copy
            })
          : stock
      return [id, { stock: lots, assets, machines, tariff, cooling }] as const
    }),
  )
  return { seat, cash, debt, accrued, creditLimitCents, receipts, depots }
}
function vehicle(t: World["trucks"][number]) {
  const { id, owner, site, tankLitres, fuelLitres, conditionBps, payloadGrams, odometerKm, trip } = t
  return { id, owner, site, tankLitres, fuelLitres, conditionBps, payloadGrams, odometerKm, trip }
}
function shipment(s: World["shipments"][number]) {
  const { owner, carrier, truck, from, to, due, cargo } = s
  return { owner, carrier, truck, from, to, due, cargo }
}
export function observe(w: World, seat: number) {
  const f = firm(w, seat)
  const freight = w.firms
    .flatMap((carrier) =>
      w.initial.setup.sites.map(({ id: site }) => ({
        seat: carrier.seat,
        site,
        tariff: at(carrier, site).tariff,
        trucks: available(w, carrier.seat, site),
      })),
    )
    .filter((q) => q.trucks > 0 && q.tariff > 0)
  return structuredClone({
    tick: w.tick,
    calendar: calendar(w),
    sites: w.initial.setup.sites,
    routes: w.initial.setup.routes,
    seat,
    version: w.version,
    firm: owned(w, f),
    plots: observations(w, seat),
    trucks: w.trucks.filter((t) => t.owner === seat).map(vehicle),
    water: w.water,
    ...rightsView(w, seat),
    ...closureView(w),
    ...coverView(w, seat),
    ...incidentView(w, seat),
    ...hailView(w),
    lastWeather: w.climate,
    indices: publishedIndices(w),
    futures: clearingView(w, seat),
    bidsAndAsks: quotes(w),
    lastTrades: w.market,
    freight,
    jobs: w.jobs
      .filter((j) => j.owner === seat)
      .map((j) => ({
        id: j.id,
        slot: j.slot,
        recipe: j.recipe,
        site: j.site,
        due: j.due,
        reading: j.reading,
        ...(j.harvestPolicy
          ? { harvestPolicy: j.harvestPolicy, harvestDelay: j.harvestDelay ?? 0 }
          : {}),
      })),
    cargo: w.shipments.filter((s) => s.owner === seat || s.carrier === seat).map(shipment),
    events: visibleEvents(w.events, seat),
  })
}
