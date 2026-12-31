// Synthetic liquidity stress. The participant attempts a repayment at a chosen
// deadline. The engine has funded spot sales and no legal default procedure.
import assert from "node:assert/strict"
import { Effect } from "effect"
import { advance, materialize, replay, type Action, type Plan, type World } from "../src/engine.ts"
import { readWorld } from "./definition.ts"

const commons = readWorld("worlds/commons.yaml")
const seats = Array.from({ length: 12 }, (_, i) => i)
const debt = 1_000_000
const rate = 9999
const denominator = 14_600_000n

type Variant = "funded" | "short" | "bridge"

function chain(seed: number, delay: number, variant: Variant) {
  const funded = variant !== "short"
  // Ambient grain expires after 480 ticks. Seller i offers at (i-1) * delay.
  const reachable = funded ? Math.min(11, Math.ceil(480 / delay)) : 0
  const price = 1000
  const firms = seats.map((seat) => ({
    cashCents: seat ? 0 : variant === "funded" ? price : price - 1,
    creditLimitCents: debt + Number(seat === 0 && variant === "bridge"),
    debtCents: debt,
    depots: seat ? [{ site: "commons", stock: [{ good: "grain" as const, quantity: 1 }] }] : [],
  }))
  const finance = { annualInterestBps: rate, settlementTicks: delay }
  const initial = {
    ...commons,
    seed,
    setup: { ...commons.setup, climate: { heatBps: 0 }, finance, firms },
  }
  let w = materialize(initial)
  const steps: Plan[][] = []
  let fills = 0
  let missed = 0
  for (let tick = 0; tick <= 11 * delay; tick++) {
    const plans = chainPlans(tick, delay, price)
    steps.push(plans)
    w = Effect.runSync(advance(w, plans))
    fills += w.market.length
    missed += w.events.filter(
      (e) => e.kind === "rejected" && e.index === 0 && e.seat === tick / delay && tick > 0,
    ).length
    const available = w.firms.reduce((sum, f) => sum + f.cash, 0)
    const held = w.firms.flatMap((f) => f.receipts).reduce((sum, r) => sum + r.cents, 0)
    const paid = Math.min(reachable, Math.floor(tick / delay))
    assert.equal(available + held, price - Number(!funded) - paid)
    assert.equal(w.externalCash, paid - Number(variant === "bridge"))
  }
  assert.equal(fills, reachable)
  assert.equal(missed, 11 - reachable)
  assert.deepEqual(Effect.runSync(replay({ initial, steps, tick: w.tick, version: w.version })), w)
  return { fills, missed }
}

function chainPlans(tick: number, delay: number, price: number): Plan[] {
  if (tick % delay) return []
  const seat = tick / delay
  const first: Action = { type: seat ? "repay" : "borrow", cents: 1 }
  const order = { site: "commons", good: "grain", quantity: 1, limit: price - seat } as const
  if (seat === 11) return [{ tick, seat, actions: [first] }]
  return [
    { tick, seat, actions: [first, { type: "buy", ...order }] },
    { tick, seat: seat + 1, actions: [{ type: "sell", ...order }] },
  ]
}

// Everyone sells and buys a different book. All cash is tied up until
// maturity. All twelve must fail to repay immediately, then recover together.
function ring(seed: number, delay: number) {
  const sites = seats.map((seat) => ({ id: "node-" + String(seat) }))
  const firms = sites.map(({ id }) => ({
    cashCents: 1000,
    debtCents: debt,
    creditLimitCents: debt,
    depots: [{ site: id, stock: [{ good: "grain" as const, quantity: 1 }] }],
  }))
  const finance = { annualInterestBps: rate, settlementTicks: delay }
  let w = materialize({ ...commons, seed, setup: { ...commons.setup, sites, firms, finance } })
  let total = BigInt(debt) * denominator
  for (let tick = 0; tick <= delay; tick++) {
    const plans = seats.map((seat) => ({ seat, tick, actions: ringActions(seat, tick, delay) }))
    w = Effect.runSync(advance(w, plans))
    if (tick === 0) assert.equal(w.market.length, 12)
    if (tick === 1) assert.equal(w.events.filter((e) => e.kind === "rejected").length, 12)
    if (tick === delay) total -= 1000n * denominator
    total += (total / denominator) * BigInt(rate)
    checkRing(w, delay, total)
  }
}

function ringActions(seat: number, tick: number, delay: number): Action[] {
  if (tick === 1 || tick === delay) return [{ type: "repay", cents: 1000 }]
  if (tick) return []
  const terms = { good: "grain", quantity: 1, limit: 1000 } as const
  return [
    { type: "sell", site: "node-" + String(seat), ...terms },
    { type: "buy", site: "node-" + String((seat + 1) % 12), ...terms },
  ]
}

function checkRing(w: World, delay: number, total: bigint) {
  for (const f of w.firms) {
    assert.equal(f.cash, w.tick === delay ? 1000 : 0)
    assert.deepEqual(f.receipts, w.tick < delay ? [{ due: delay, cents: 1000 }] : [])
    assert.equal(BigInt(f.debt) * denominator + BigInt(f.accrued), total)
  }
  assert.equal(w.externalCash, w.tick > delay ? 12000 : 0)
}

for (const delay of [2, 3, 8, 32, 47, 48, 128, 1460]) {
  const seed = 7300 + delay
  const baseline = chain(seed, delay, "funded")
  const shock = chain(seed, delay, "short")
  const rescue = chain(seed, delay, "bridge")
  assert.deepEqual(rescue, baseline)
  ring(seed, delay)
  console.log({ seed, delay, baseline, shock, rescue, ringRepaymentsRecovered: 12 })
}
