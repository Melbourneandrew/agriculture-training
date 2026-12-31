import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { advance, materialize, replay, type Plan, type World } from "../src/engine.ts"
import { readWorld } from "../scripts/definition.ts"

const commons = readWorld("worlds/commons.yaml")

function checkBalances(w: World, units: number, spent: number, paid: number) {
  const [seller, buyer] = w.firms
  assert(seller && buyer)
  const grain = w.firms.map((f) => f.depots.commons?.stock.reduce((n, l) => n + l.quantity, 0))
  assert.deepEqual(grain, [25 - units, units])
  assert.equal(buyer.cash, 40000 - spent)
  assert.equal(seller.cash, 10000 + paid)
  assert.equal(
    seller.receipts.reduce((n, r) => n + r.cents, 0),
    spent - paid,
  )
  assert.equal(w.externalCash, 0)
}

function exercise(seed: number) {
  const delay = 1 + (seed % 5)
  const finance = { annualInterestBps: 0, settlementTicks: delay }
  const initial = { ...commons, seed, setup: { ...commons.setup, finance } }
  let w = materialize(initial)
  let units = 0,
    spent = 0
  const steps: Plan[][] = []
  const debits: number[] = []
  for (let tick = 0; tick < 12 + delay; tick++) {
    const quantity = 1 + ((seed * 13 + tick * 7) % 6)
    const limit = 1 + ((seed * 1031 + tick * 2671) % 6000)
    const order = { site: "commons", good: "grain", quantity, limit } as const
    const plans: Plan[] =
      tick < 12
        ? [
            { tick, seat: 0, actions: [{ ...order, type: "sell" }] },
            { tick, seat: 1, actions: [{ ...order, type: "buy" }] },
          ]
        : []
    const cost = quantity * limit
    if (plans.length && units + quantity <= 25 && spent + cost <= 40000) {
      units += quantity
      spent += cost
    }
    debits.push(spent)
    steps.push(plans)
    const before = structuredClone(w)
    const next = Effect.runSync(advance(w, plans))
    assert.deepEqual(w, before)
    assert.deepEqual(Effect.runSync(advance(before, plans.toReversed())), next)
    w = next
    checkBalances(w, units, spent, debits[w.tick - delay] ?? 0)
    if (tick === 5) w = JSON.parse(JSON.stringify(w)) as World
  }
  assert.deepEqual(Effect.runSync(replay({ initial, version: w.version, tick: w.tick, steps })), w)
}

await test("Seeded peer sales reconcile through rejected orders, delayed cash and restart", () => {
  for (let seed = 0; seed < 32; seed++) {
    try {
      exercise(seed)
    } catch (cause) {
      throw new Error(`commons seed ${String(seed)}`, { cause })
    }
  }
})
