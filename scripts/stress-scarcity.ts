// Synthetic farm -> mill -> buyer. Hold bids, input needs and weather constant.
import assert from "node:assert/strict"
import { Effect } from "effect"
import { advance, materialize, rulesVersion, type Plan } from "../src/engine.ts"

const site = "basin"
const climate = { rainBps: 0, heatBps: 0, outageBps: 0 }
function trade(tick: number, good: "grain" | "flour", quantity: number, seat: number): Plan[] {
  const offer = { site, good, quantity, limit: 200 }
  return [
    { seat, tick, actions: [{ ...offer, type: "sell" }] },
    { seat: seat + 1, tick, actions: [{ ...offer, type: "buy" }] },
  ]
}

function run(initial: number, reserve: number) {
  const firms = [
    { cashCents: 13000, depots: [{ site, assets: [{ asset: "field", count: 1 }] }] },
    {
      cashCents: 2480,
      depots: [
        {
          site,
          assets: [{ asset: "mill", count: 1 }],
          stock: reserve ? [{ good: "grain" as const, quantity: reserve }] : [],
        },
      ],
    },
    { cashCents: 1600, depots: [] },
  ] as const
  const water = { initial, capacity: 30, catchment: 0 }
  const setup = { firms, water, climate, sites: [{ id: site }], routes: [] }
  let world = materialize({ version: 1, ruleset: rulesVersion, seed: 98306, setup })
  const plans = new Map<number, Plan[]>([
    [0, [{ seat: 0, tick: 0, actions: [{ type: "start", site, recipe: "cereal", water: initial }] }]],
    [448, trade(448, "grain", 10, 0)],
    [449, [{ seat: 1, tick: 449, actions: [{ type: "start", site, recipe: "milling" }] }]],
    [451, trade(451, "flour", 8, 1)],
  ])
  for (let t = 0; t < 453; t++) {
    world = Effect.runSync(advance(world, plans.get(t) ?? []))
    assert.equal(
      world.firms.reduce(
        (n, f) => n + f.cash + f.receipts.reduce((s, r) => s + r.cents, 0),
        world.externalCash,
      ),
      17080,
    )
  }
  const delivered =
    world.firms[2]?.depots[site]?.stock
      .filter((l) => l.good === "flour")
      .reduce((n, l) => n + l.quantity, 0) ?? 0
  console.log({ initial, reserve, grain: world.plots[0]?.history[0]?.quantity, delivered })
  return delivered
}
assert.equal(run(30, 0), 8)
assert.equal(run(0, 0), 0)
assert.equal(run(0, 9), 0)
assert.equal(run(0, 10), 8)
