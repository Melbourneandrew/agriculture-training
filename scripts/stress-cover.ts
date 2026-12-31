import assert from "node:assert/strict"
import { Effect } from "effect"
import { advance, createWorld, rulesVersion } from "../src/engine.ts"
const site = "dairy",
  good = "milk" as const
const cover = {
  seat: 0,
  site,
  unitCents: 500,
  deductibleCents: 0,
  limitCents: 20000,
  settlementTicks: 2,
}
const coldChain = {
  good,
  coldDeciC: 40,
  ambientDeciC: 160,
  responseBps: 5000,
  rejectDeciCHours: 180,
  cover,
}
const setup = {
  water: { initial: 0, capacity: 0 },
  climate: { heatBps: 0, outageBps: 0 },
  interventions: [{ type: "outage", tick: 1, duration: 4 }],
  commerce: { coldChain },
  sites: [
    {
      id: site,
      market: {
        priceBps: 10000,
        buys: 0,
        sells: 40,
        goods: [good],
        books: [{ good, depthNoiseBps: 0 }],
      },
    },
  ],
  indices: [{ good, mode: "fixed", anchorCents: 275 }],
  routes: [],
  firms: [
    { cashCents: 50000, depots: [{ site, cooling: true, assets: [{ asset: "chiller", count: 1 }] }] },
  ],
}
// Tick 1 starts the outage. At tick 2 the interruption is public.
for (const buy of [-1, 0, 1, 2]) {
  let w = Effect.runSync(createWorld({ version: 1, ruleset: rulesVersion, seed: 98309, setup }))
  for (let tick = 0; tick < 7; tick++) {
    w = Effect.runSync(
      advance(
        w,
        tick === buy
          ? [{ seat: 0, tick, actions: [{ type: "buy", site, good, quantity: 40, limit: 297 }] }]
          : [],
      ),
    )
  }
  const award = buy === 0 ? 20000 : 0
  assert.equal(w.coldCase?.cents ?? 0, award)
  assert.equal(w.firms[0]?.cash, 50000 - 3 * 65 - (buy < 0 ? 0 : 40 * 297) + award)
  assert.deepEqual(w.firms[0].receipts, [])
  console.log({ buyTick: buy < 0 ? null : buy, award, cash: w.firms[0].cash })
}

// A peer buys part of the eligible lot during the outage, then sells it back.
// Only the portion continuously held through the interruption can pay out.
const dairy = {
  site,
  cooling: true,
  assets: [{ asset: "chiller", count: 1 }],
  stock: [{ good, quantity: 40 }],
}
const closed = {
  ...setup,
  sites: [{ id: site }],
  commerce: { coldChain: { ...coldChain, rejectDeciCHours: 1100 } },
  firms: [
    { cashCents: 50000, depots: [dairy] },
    { cashCents: 50000, depots: [] },
  ],
}
let state = Effect.runSync(
  createWorld({ version: 1, ruleset: rulesVersion, seed: 98309, setup: closed }),
)
for (let tick = 0; tick < 8; tick++) {
  const plans = [1, 2].includes(tick)
    ? [0, 1].map((seat) => ({
        seat,
        tick,
        actions: [
          {
            type: seat === tick - 1 ? ("sell" as const) : ("buy" as const),
            site,
            good,
            quantity: 15,
            limit: 297,
          },
        ],
      }))
    : []
  state = Effect.runSync(advance(state, plans))
}
assert.equal(state.coldCase?.lostUnits, 25)
assert.equal(state.coldCase.settled, true)
console.log({ held: 25, repurchased: 15, paid: state.coldCase.cents })
