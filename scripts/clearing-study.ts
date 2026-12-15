// Fixed synthetic workload for the accounting study. It does not value the crop or score a seat.
import assert from "node:assert/strict"
import { Effect } from "effect"
import { advance, materialize, replay, type Manifest, type Plan } from "../src/engine.ts"
import { readWorld } from "./definition.ts"

const baseline = readWorld("worlds/harvest.yaml")
function opening(seed: number): Manifest {
  const { setup } = baseline
  return {
    ...baseline,
    seed,
    setup: {
      ...setup,
      indices: [
        {
          mode: "seeded",
          good: "grain",
          anchorCents: 200,
          cycleBps: [5000, 15000, 10000],
          stepTicks: 4,
          volatilityBps: 2000,
        },
        ...(setup.indices ?? []).slice(1),
      ],
      futures: (setup.futures ?? []).map((c) => ({ ...c, expiryTick: 40 })),
    },
  }
}

function sequence(seed: number) {
  let x = seed + 1
  function draw(n: number) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return x % n
  }
  return (tick: number): Plan[] =>
    [0, 1, 2].map((seat) => ({
      tick,
      seat,
      actions: [
        {
          type: "future",
          contract: "grain-d2",
          side: draw(9) < 4 ? "long" : "short",
          quantity: draw(20) + 1,
          limit: draw(201) + 100,
        },
      ],
    }))
}

function experiment(seed: number) {
  const initial = opening(seed)
  const batch = sequence(seed)
  const steps: Plan[][] = []
  let w = materialize(initial)
  const fills: { seat: number; units: number; price: number }[] = []
  while (w.tick < 40) {
    const plans = batch(w.tick)
    steps.push(plans)
    w = Effect.runSync(advance(w, plans))
    for (const e of w.events) {
      if (e.kind !== "futureFill") continue
      assert(e.seat !== null && typeof e.delta === "number" && typeof e.price === "number")
      fills.push({ seat: e.seat, units: e.delta, price: e.price })
    }
  }
  const index = w.events.find((e) => e.kind === "fixing")?.price
  assert(typeof index === "number")
  for (const f of w.firms) {
    // Sum each trade against the final fixing. No margin calculator or accounting events.
    const pnl: number = fills
      .filter((x) => x.seat === f.seat)
      .reduce((n, x) => n + x.units * (index - x.price), 0)
    assert.equal(f.cash, 10000 + pnl)
  }
  assert.deepEqual(w.positions, [])
  const log = { version: w.version, initial, tick: w.tick, steps }
  assert.deepEqual(w, Effect.runSync(replay(JSON.parse(JSON.stringify(log)) as unknown)))
  return fills.length
}
const runs = 60
const totals = Array.from({ length: runs }, (_, seed) => experiment(seed))
console.log({ runs, fills: totals.reduce((n, q) => n + q, 0) })
