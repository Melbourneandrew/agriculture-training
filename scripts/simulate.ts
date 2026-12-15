/** Example client policies. None of these decisions are part of world physics. */
import { Effect } from "effect"
import { initialize, advance, observe, type World, type Plan } from "../src/engine.ts"
import type { Action } from "../src/catalog.ts"

type View = ReturnType<typeof observe>
type Client = (obs: View) => Action[]

function grainPrice(o: View): number {
  const q = o.bidsAndAsks.find((x) => x.site === "valley" && x.good === "grain")
  if (!q) throw new Error("Missing valley grain book")
  return Math.floor((q.ask + q.bid) / 2)
}

function available(o: View) {
  return o.firm.depots.valley?.stock.find((x) => x.good === "grain")
}
const producer: Client = (o) => {
  const site = "valley"
  if (o.tick === 0)
    return [
      { type: "build", site, asset: "field" },
      { type: "start", site, recipe: "cereal" },
      { type: "sell", site, good: "grain", quantity: 10, limit: grainPrice(o) },
    ]
  const job = o.jobs[0]
  if (job && o.tick % 48 === 0) return [{ type: "inspect", job: job.id }]
  if (job?.reading && job.reading.tick === o.tick - 1 && job.reading.moisture < 14)
    return [{ type: "irrigate", job: job.id, quantity: 10 }]
  if (o.tick >= 448) {
    const stock = available(o)
    if (stock) return [{ type: "sell", site, good: "grain", quantity: stock.quantity, limit: 105 }]
  }
  return []
}

const merchant: Client = (o) => {
  const site = "valley"
  if (!o.tick)
    return [
      { type: "build", site, asset: "mill" },
      { type: "buy", site, good: "grain", quantity: 10, limit: grainPrice(o) },
    ]
  if (o.tick === 1) return [{ type: "start", site, recipe: "milling" }]
  if (o.tick === 3) return [{ type: "ship", site, good: "flour", quantity: 8, carrier: 2, maxFee: 128 }]
  const lot = o.firm.depots.city?.stock.find((x) => x.good === "flour")
  return lot ? [{ type: "sell", site: "city", good: "flour", quantity: lot.quantity, limit: 300 }] : []
}

const carrier: Client = (o) =>
  o.tick
    ? []
    : [
        { type: "build", site: "valley", asset: "truck" },
        { type: "tariff", site: "valley", cents: 16 },
      ]
const clients = [producer, merchant, carrier]
function orders(w: World): Plan[] {
  return clients
    .map((policy, seat) => ({ seat, tick: w.tick, actions: policy(observe(w, seat)) }))
    .filter((p) => p.actions.length)
}

function path(seed: number, trace: boolean) {
  let w = initialize(seed, clients.length)
  let harvested = 0,
    used = 0,
    arrival = 0
  for (let step = 0; step < 464; step++) {
    w = Effect.runSync(advance(w, orders(w)))
    for (const event of w.events) {
      if (event.kind === "arrival") arrival = w.tick
      if (event.kind === "output" && event.good === "grain") harvested += Number(event.quantity)
      if (event.kind === "pump") used += Number(event.withdrawn)
      if (trace && event.kind !== "weather") console.log(JSON.stringify({ tick: w.tick, ...event }))
    }
  }
  return {
    seed,
    arrival,
    harvested,
    withdrawn: used,
    cashCents: w.firms.map((f) => f.cash),
    water: w.water,
  }
}

const runs = Number(process.argv[2] ?? 1)
if (!Number.isInteger(runs) || runs < 1 || runs > 10000)
  throw new RangeError("1..10000 independent paths")
for (let i = 0; i < runs; i++) console.log(JSON.stringify(path(73 + i, runs === 1)))
