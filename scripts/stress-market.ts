// Synthetic coordinated spot prints vs a matched no-trade control. Run at repo root.
import assert from "node:assert/strict"
import { Effect } from "effect"
import {
  advance,
  materialize,
  observe,
  replay,
  type Action,
  type Manifest,
  type Plan,
  type World,
} from "../src/engine.ts"
import { readWorld } from "./definition.ts"

const harvest = readWorld("worlds/harvest.yaml")
const spot = (type: "buy" | "sell", limit: number, quantity = 1): Action => ({
  type,
  site: "farm",
  good: "grain",
  quantity,
  limit,
})
const hedge = (side: "long" | "short"): Action => ({
  type: "future",
  contract: "grain-d2",
  limit: 200,
  quantity: 10,
  side,
})

function settled(w: World) {
  return w.firms.map(({ cash, receipts, depots }) => ({
    cash,
    receipts,
    // Splits can change lot counts. Compare each unit and its remaining life.
    inventory: depots.farm?.stock.flatMap(({ quantity, ...unit }) =>
      Array.from({ length: quantity }, () => unit),
    ),
  }))
}

function collusion(seed: number) {
  const initial: Manifest = {
    ...harvest,
    seed,
    setup: {
      ...harvest.setup,
      indices: [
        {
          mode: "seeded",
          good: "grain",
          anchorCents: 200,
          cycleBps: [10000],
          stepTicks: 4,
          volatilityBps: 3000,
        },
        ...(harvest.setup.indices ?? []).slice(1),
      ],
    },
  }
  let control = materialize(initial),
    attack = materialize(initial)
  const steps: Plan[][] = []
  for (let tick = 0; tick < 9; tick++) {
    const common: Plan[] =
      tick === 0
        ? [
            { tick, seat: 0, actions: [hedge("long")] },
            { tick, seat: 2, actions: [hedge("short")] },
          ]
        : []
    const orders: Plan[] =
      tick === 8
        ? []
        : [
            {
              tick,
              seat: 0,
              actions: [...(common[0]?.actions ?? []), spot(tick % 2 ? "buy" : "sell", 5000)],
            },
            { tick, seat: 1, actions: [spot(tick % 2 ? "sell" : "buy", 5000)] },
            ...common.slice(1),
          ]
    steps.push(orders)
    control = Effect.runSync(advance(control, common))
    attack = Effect.runSync(advance(attack, orders))
    if (tick < 8)
      assert.deepEqual(attack.market, [{ site: "farm", good: "grain", quantity: 1, cents: 5000 }])
    const observer = observe(attack, 2),
      base = observe(control, 2)
    assert.deepEqual(observer.indices, base.indices)
    assert.deepEqual(observer.bidsAndAsks, base.bidsAndAsks)
    assert.deepEqual(observer.futures, base.futures)
  }
  assert.deepEqual(settled(attack), settled(control))
  assert.equal(attack.externalCash, control.externalCash)
  const log = { initial, version: attack.version, tick: attack.tick, steps }
  assert.deepEqual(attack, Effect.runSync(replay(log)))
}

function quote(w: World) {
  const q = observe(w, 1).bidsAndAsks.find((b) => b.good === "grain" && b.site === "farm")
  assert(q)
  return q
}

function roundTrip(anchorCents: number, spreadBps: number) {
  const initial: Manifest = {
    ...harvest,
    setup: {
      ...harvest.setup,
      indices: [{ good: "grain", mode: "fixed", anchorCents }],
      sites: [
        {
          id: "farm",
          market: {
            priceBps: 10000,
            goods: ["grain"],
            buys: 1,
            sells: 1,
            books: [
              { good: "grain", spreadBps, depthNoiseBps: 0, impactBpsPerUnit: 5000, recoveryBps: 10000 },
            ],
          },
        },
        { id: "port" },
      ],
    },
  }
  const start = materialize(initial)
  const { ask } = quote(start)
  const bought = Effect.runSync(advance(start, [{ tick: 0, seat: 1, actions: [spot("buy", ask)] }]))
  const { bid } = quote(bought)
  const sold = Effect.runSync(advance(bought, [{ tick: 1, seat: 1, actions: [spot("sell", bid)] }]))
  const end = Effect.runSync(advance(sold, []))
  assert.equal(end.firms[1]?.cash, 10000 + bid - ask)
  assert.deepEqual(end.firms[1].receipts, [])
  assert.deepEqual(end.firms[1].depots.farm?.stock, [])
  assert(bid <= ask)
  return bid - ask
}

const runs = 100
for (let seed = 0; seed < runs; seed++) collusion(seed)
const profits = [10, 11, 99, 200, 2500].flatMap((anchor) =>
  [1, 5, 100, 800, 2000].map((spread) => roundTrip(anchor, spread)),
)
console.log({
  runs,
  washPrints: runs * 8,
  roundTrips: profits.length,
  bestCents: Math.max(...profits),
  worstCents: Math.min(...profits),
})
