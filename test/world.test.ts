import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { initialize, advance, observe, type Plan, type World } from "../src/engine.ts"
import { at, firm, money, quantity } from "../src/domain/world.ts"

function next(w: World, plans: Plan[] = []) {
  return Effect.runSync(advance(w, plans))
}

await test("A sale moves stock once and releases the reserved payment one boundary later", () => {
  const start = initialize(1729, 2)
  const outside = observe(start, 0).bidsAndAsks.find((q) => q.good === "grain" && q.site === "valley")
  assert(outside)
  const price = Math.floor((outside.ask + outside.bid) / 2)
  const order = { good: "grain", site: "valley", quantity: 9, limit: price } as const
  const sell: Plan = { seat: 0, tick: 0, actions: [{ type: "sell", ...order }] }
  const buy: Plan = { seat: 1, tick: 0, actions: [{ type: "buy", ...order }] }
  const trades = next(start, [sell, buy])
  assert.deepEqual(next(start, [buy, sell]), trades)
  assert.deepEqual(start, initialize(1729, 2))
  assert.equal(quantity(at(firm(trades, 0), "valley"), "grain"), 11)
  assert.equal(quantity(at(firm(trades, 1), "valley"), "grain"), 29)
  assert.equal(firm(trades, 0).cash, 180000)
  assert.equal(firm(trades, 1).cash, 180000 - 9 * price)
  assert.deepEqual(firm(trades, 0).receipts, [{ due: 2, cents: 9 * price }])
  const paid = next(trades)
  assert.equal(firm(paid, 0).cash, 180000 + 9 * price)
  assert.equal(money(paid), money(start))
  assert.deepEqual(firm(paid, 0).receipts, [])
  assert.throws(() => next(trades, [sell]))
  assert.throws(() => next(start, [sell, sell]))
})

await test("Freight locks the truck, preserves product age and charges actual dispatch once", () => {
  let w = next(initialize(12, 2), [
    {
      tick: 0,
      seat: 1,
      actions: [
        { type: "build", asset: "truck", site: "valley" },
        { type: "tariff", site: "valley", cents: 20 },
      ],
    },
  ])
  const trip = {
    type: "ship",
    site: "valley",
    good: "grain",
    quantity: 6,
    carrier: 1,
    maxFee: 120,
  } as const
  w = next(w, [{ tick: 1, seat: 0, actions: [trip, trip] }])
  assert.equal(w.shipments.length, 1)
  assert.equal(w.events.filter((x) => x.kind === "rejected").length, 1)
  assert.equal(firm(w, 1).cash, 180000 - 37000 + 120 - 68)
  assert.equal(firm(w, 0).cash, 180000 - 120)
  assert.equal(quantity(at(firm(w, 0), "valley"), "grain"), 14)
  w = next(next(w))
  assert.equal(quantity(at(firm(w, 0), "city"), "grain"), 6)
  assert.equal(
    at(firm(w, 0), "city").stock[0]?.remaining,
    at(firm(w, 0), "valley").stock.find((x) => x.good === "grain")?.remaining,
  )
})

await test("Crop histories branch on withdrawals without changing exogenous weather or exposing private telemetry", () => {
  const w = next(initialize(73, 2), [
    {
      seat: 0,
      tick: 0,
      actions: [
        { type: "build", asset: "field", site: "valley" },
        { type: "start", recipe: "cereal", site: "valley" },
      ],
    },
  ])
  let wet = w,
    dry = w
  for (let tick = 1; tick < 448; tick++) {
    const actions: Plan["actions"] =
      tick % 100 === 0
        ? [
            { type: "inspect", job: 1 },
            { type: "irrigate", job: 1, quantity: 9 },
          ]
        : []
    wet = next(wet, [{ seat: 0, tick, actions }])
    dry = next(dry)
    assert.deepEqual(wet.climate, dry.climate)
    if (tick === 100) {
      const job = observe(wet, 0).jobs[0]
      assert(job?.reading)
      assert(!("moisture" in job))
      assert.equal(observe(wet, 1).jobs.length, 0)
      assert(!observe(wet, 1).events.some((x) => x.kind === "measurement"))
    }
  }
  assert(wet.events.some((e) => e.kind === "output"))
  assert(quantity(at(firm(wet, 0), "valley"), "grain") > quantity(at(firm(dry, 0), "valley"), "grain"))
})

await test("An announced outage becomes visible only when triggered and interrupts automatic chilling", () => {
  const branch = initialize(48, 1, [
    { type: "outage", tick: 1, duration: 8 },
    { type: "waterCut", tick: 1, percent: 30 },
  ])
  const baseline = initialize(48, 1)
  assert.deepEqual(observe(branch, 0), observe(baseline, 0))
  const opening: Plan = {
    seat: 0,
    tick: 0,
    actions: [
      { type: "build", site: "city", asset: "chiller" },
      { type: "cool", site: "city", enabled: true },
      { type: "buy", good: "milk", site: "city", quantity: 4, limit: 500 },
    ],
  }
  let cold = next(baseline, [opening]),
    hot = next(branch, [opening])
  assert.equal(quantity(at(firm(hot, 0), "city"), "milk"), 4)
  for (let t = 1; t <= 8; t++) {
    cold = next(cold)
    hot = next(hot)
    if (t === 1) assert.equal(cold.water - hot.water, 18)
    assert.equal(hot.climate.outage, true)
  }
  assert.equal(quantity(at(firm(hot, 0), "city"), "milk"), 0)
  assert.equal(quantity(at(firm(cold, 0), "city"), "milk"), 4)
})
