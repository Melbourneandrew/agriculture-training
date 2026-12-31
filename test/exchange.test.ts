import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { readWorld } from "../scripts/definition.ts"
import { nev } from "../scripts/nev.ts"
import { advance, createWorld, materialize, observe, type Action, type World } from "../src/engine.ts"
import { verifyClearing } from "../src/domain/clearing-audit.ts"

const manifest = readWorld("worlds/harvest.yaml")
const future = (side: "long" | "short", quantity = 10, limit = 200): Action => ({
  type: "future",
  contract: "grain-d2",
  side,
  quantity,
  limit,
})
const sale = { type: "sell", site: "farm", good: "grain", limit: 184, quantity: 12 } as const
const buy = { type: "buy", site: "farm", good: "fertilizer", quantity: 5, limit: 110 } as const
const apply = { type: "fertilize", site: "farm", asset: "field", slot: 0, grams: 500 } as const
function step(w: World, ...orders: Action[][]) {
  return Effect.runSync(
    advance(
      w,
      orders.map((actions, seat) => ({ tick: w.tick, seat, actions })),
    ),
  )
}
function bid(w: World, site = "farm") {
  return observe(w, 0).bidsAndAsks.find((q) => q.site === site && q.good === "grain")?.bid
}

await test("Only outside fills move the local bid. Purchased supplies enter soil once, after clearing.", () => {
  const start = materialize(manifest)
  const w = step(start, [sale, buy, apply])
  assert.equal(bid(start), 184)
  assert.equal(bid(w), 165)
  assert.equal(bid(w, "port"), 184)
  assert.equal(w.firms[0]?.receipts[0]?.cents, 1840)
  assert.equal(w.firms[0].cash, 9450)
  assert.equal(w.plots[0]?.soil.flow.purchased, 0)
  const next = step(w, [apply, apply])
  assert.equal(bid(next), 174)
  assert.equal(next.plots[0]?.soil.flow.purchased, 500)
  assert.equal(next.firms[0]?.cash, 11290)
  assert(!next.firms[0].depots.farm?.stock.some((l) => l.good === "fertilizer"))
  const peer = step(start, [{ ...sale, limit: 190 }], [{ ...sale, type: "buy", limit: 195 }])
  assert.equal(bid(peer), 184)
  const altered = structuredClone(peer)
  altered.pressure["farm/grain"] = 100
  assert(!verifyClearing(start, altered))
  const tape = structuredClone(w)
  const report = tape.events.find((e) => e.kind === "auction")
  const trade = tape.market[0]
  assert(report && trade)
  report.quantity = ++trade.quantity
  assert(!verifyClearing(start, tape))
  assert.deepEqual(observe(peer, 0).indices, observe(w, 0).indices)
})

await test("Partial offset preserves net exposure, daily variation stays restricted and final release is exact", () => {
  const start = materialize(manifest)
  let w = step(start, [future("short")], [future("long")])
  assert.deepEqual(
    w.firms.map((f) => f.cash),
    [9000, 9000, 10000],
  )
  assert.equal(observe(w, 2).futures[0]?.units, 0)
  while (w.tick < 4) w = step(w)
  assert.equal(nev(observe(w, 0)).restrictedCents, 700)
  assert.equal(nev(observe(w, 1)).netFinancialCents, 10300)
  const before = w
  w = step(w, [future("long", 4, 240)], [], [future("short", 4, 240)])
  assert.equal(observe(w, 0).futures[0]?.units, -6)
  assert.equal(nev(observe(w, 0)).netFinancialCents, 9660)
  const bad = structuredClone(w)
  const receipt = bad.events.find((e) => e.kind === "futureFill")
  assert(receipt)
  receipt.cashDelta = 0
  assert(!verifyClearing(before, bad))
  while (w.tick < 8) w = step(w)
  assert.deepEqual(
    w.firms.map((f) => f.cash),
    [10200, 9400, 10400],
  )
  assert.deepEqual(w.positions, [])
  const expired = step(w, [future("long")], [future("short")])
  assert.equal(expired.events.filter((e) => e.reason === "expired contract").length, 2)
  assert.deepEqual(expired.firms, step(w).firms)
})

await test("Spot consumes budget first, no self-fill, and a reversible trade cannot pump its own exit", () => {
  const setup = manifest.setup
  const firms = setup.firms.map((f, i) => (i === 0 ? { ...f, cashCents: 1000 } : f))
  const w = materialize({ ...manifest, setup: { ...setup, firms } })
  const short = step(w, [future("long"), buy], [future("short")])
  assert.equal(short.firms[0]?.cash, 450)
  assert.deepEqual(short.positions, [])
  assert.deepEqual(step(w, [future("long"), future("short")]).positions, [])
  const market = {
    priceBps: 10000,
    buys: 30,
    sells: 30,
    goods: ["grain"],
    books: [{ good: "grain", depthNoiseBps: 0, impactBpsPerUnit: 100, pressureCapBps: 3000 }],
  }
  const raw = { ...manifest, setup: { ...setup, sites: [{ id: "farm", market }, { id: "port" }] } }
  assert.equal(Effect.runSync(Effect.flip(createWorld(raw)))._tag, "InvalidSetup")
  market.books = [{ good: "grain", depthNoiseBps: 0, impactBpsPerUnit: 100, pressureCapBps: 800 }]
  const entry = Effect.runSync(createWorld(raw))
  const bought = step(entry, [{ ...sale, type: "buy", quantity: 30, limit: 216 }])
  assert.equal(bought.firms[0]?.cash, 3520)
  assert.equal(bid(bought), 198)
})

await test("Expiry reconciles public open interest before release and all unfilled private orders", () => {
  let before = materialize(manifest)
  while (before.tick < 7) before = step(before)
  const expiry = step(before, [future("long", 12)], [future("short")])
  assert.deepEqual(expiry.positions, [])
  assert(verifyClearing(before, expiry))
  for (const [kind, patch] of [
    ["futureAuction", { openInterest: 0 }],
    ["fixing", { openInterest: 0 }],
    ["futureExpired", { unfilled: 3 }],
    ["futureOrder", { limit: 199 }],
  ] as const) {
    const bad = structuredClone(expiry)
    const receipt = bad.events.find((e) => e.kind === kind)
    assert(receipt)
    Object.assign(receipt, patch)
    assert(!verifyClearing(before, bad), kind)
  }
})
