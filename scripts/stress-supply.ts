// Two suppliers compete for one prepaid truck and a single export market.
// A washout can tie up the truck for a simulated year. No standby supply.
import assert from "node:assert/strict"
import { Effect } from "effect"
import { advance, materialize, replay, rulesVersion, type Manifest, type Plan } from "../src/engine.ts"

const supplier = {
  cashCents: 150,
  depots: [{ site: "farm", stock: [{ good: "milk", quantity: 10 }] }],
} as const
const road = {
  from: "farm",
  to: "port",
  transitTicks: 3,
  capacity: 10,
  distanceKm: 100,
  baseCents: 100,
  unitCents: 5,
}
const market = {
  priceBps: 10000,
  goods: ["milk"],
  buys: 10,
  sells: 0,
  books: [{ good: "milk", depthNoiseBps: 0 }],
} as const
function opening(seed: number, fuelLitres: number, closedTicks: number): Manifest {
  const closure = {
    from: "farm",
    to: "port",
    tick: 1,
    closedTicks,
    detour: { extraTicks: 1, extraKm: 20 },
  }
  return {
    version: 1,
    ruleset: rulesVersion,
    seed,
    setup: {
      water: { initial: 0, capacity: 0 },
      climate: { heatBps: 0, roadDelayBps: 0, outageBps: 0, rainBps: 0 },
      sites: [{ id: "farm" }, { id: "port", market }],
      routes: [road],
      indices: [{ good: "milk", mode: "fixed", anchorCents: 275 }],
      commerce: { washouts: closedTicks ? [closure] : [] },
      firms: [
        supplier,
        supplier,
        {
          cashCents: 0,
          depots: [
            {
              site: "farm",
              tariffCents: 15,
              assets: [{ asset: "truck", count: 1 }],
              trucks: [{ fuelLitres }],
            },
          ],
        },
      ],
    },
  }
}
function instructions(tick: number): Plan[] {
  if (tick >= 6) return []
  return [0, 1].map((seat) => ({
    seat,
    tick,
    actions: [
      { type: "ship", site: "farm", to: "port", good: "milk", quantity: 10, carrier: 2, maxFee: 150 },
      { type: "sell", site: "port", good: "milk", quantity: 10, limit: 253 },
    ],
  }))
}
function trial(initial: Manifest, expectedArrival: number) {
  const steps: Plan[][] = []
  let w = materialize(initial)
  let lost = 0,
    sold = 0,
    bookings = 0,
    arrival = 0
  for (let tick = 0; tick < Math.max(expectedArrival, 8); tick++) {
    const plans = instructions(tick)
    steps.push(plans)
    w = Effect.runSync(advance(w, plans))
    for (const e of w.events) {
      if (e.kind === "spoilage") lost += Number(e.quantity)
      if (e.kind === "fill") sold += Number(e.units)
      if (e.kind === "booking") bookings++
      if (e.kind === "arrival") arrival = w.tick
    }
    const stock = w.firms.flatMap((f) => Object.values(f.depots).flatMap((d) => d.stock))
    const cargo = w.shipments.flatMap((s) => s.cargo)
    assert.equal([...stock, ...cargo].reduce((n, l) => n + l.quantity, 0) + sold + lost, 20)
  }
  assert.equal(bookings, 1)
  assert.equal(arrival, expectedArrival)
  assert.equal(sold, expectedArrival < 6 ? 10 : 0)
  assert.equal(lost, 20 - sold)
  assert.equal(w.firms[2]?.cash, 0)
  const cash = w.firms.reduce((n, f) => n + f.cash, 0)
  assert.equal(cash, 150 + 253 * sold)
  assert.deepEqual(Effect.runSync(replay({ initial, version: rulesVersion, steps, tick: w.tick })), w)
  return { arrival, sold, lost, cash }
}
for (const [litres, closure, arrival] of [
  [35, 0, 3],
  [35, 2, 5],
  [35, 3, 6],
  [35, 1460, 1463],
  [36, 1460, 4],
] as const) {
  const outcome = trial(opening(8106, litres, closure), arrival)
  console.log({ litres, closure, ...outcome })
}
