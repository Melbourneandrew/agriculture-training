import { ticksPerDay } from "./calendar.ts"
import { match, type Orders } from "./auction.ts"
import { hold, fixing, net, openInterest } from "./margin.ts"
import type { Action } from "./catalog.ts"
import type { Contract } from "./setup.ts"
import { firm, type World } from "./world.ts"

export interface FutureIntent {
  seat: number
  index: number
  offer: Extract<Action, { type: "future" }>
}

function invalidOrder(w: World, c: Contract, i: FutureIntent) {
  const { seat, offer: a } = i
  if (w.tick >= c.expiryTick) return "expired contract"
  if (a.limit < c.floorCents || a.limit > c.capCents) return "outside settlement bounds"
  const current = net(w, c.id, seat)
  const next = current + (a.side === "long" ? a.quantity : -a.quantity)
  if (Math.abs(next) > c.positionLimit) return "position limit"
  // Convex in fill size. Zero and full execution at the limit bound every partial fill.
  const needed = hold(c, next, a.limit) - hold(c, current, a.limit)
  if (needed > firm(w, seat).cash) return "insufficient collateral"
  return undefined
}

function reject(w: World, i: FutureIntent, reason: string) {
  w.events.push({ kind: "rejected", seat: i.seat, index: i.index, reason })
}

function orders(w: World, c: Contract, intents: FutureIntent[]) {
  const book: Orders = { bids: [], asks: [] }
  const seen = new Set<number>()
  for (const i of intents) {
    const { seat, offer: a } = i
    if (a.contract !== c.id) continue
    const error = seen.has(seat) ? "one order per contract" : invalidOrder(w, c, i)
    if (error) {
      reject(w, i, error)
      continue
    }
    seen.add(seat)
    const list = a.side === "long" ? book.bids : book.asks
    list.push({ owner: seat, limit: a.limit, amount: a.quantity })
    w.events.push({ kind: "futureOrder", seat, index: i.index, ...a })
  }
  return book
}

function trade(w: World, c: Contract, seat: number, delta: number, price: number) {
  const previous = net(w, c.id, seat)
  const units = previous + delta
  const cashDelta = hold(c, previous, price) - hold(c, units, price)
  firm(w, seat).cash += cashDelta
  w.positions = w.positions.filter((p) => p.contract !== c.id || p.seat !== seat)
  if (units) w.positions.push({ contract: c.id, seat, units })
  const markCents = fixing(w, c, w.tick)
  w.events.push({
    kind: "futureFill",
    seat,
    contract: c.id,
    delta,
    price,
    cashDelta,
    units,
    markCents,
    valuationCents: delta * (markCents - price) || 0,
  })
}

function auction(w: World, c: Contract, book: Orders) {
  const { fills, price } = match(book)
  for (const f of fills) {
    trade(w, c, f.buyer, f.units, price)
    trade(w, c, f.seller, -f.units, price)
  }
  for (const o of [...book.bids, ...book.asks]) {
    w.events.push({ kind: "futureExpired", contract: c.id, seat: o.owner, unfilled: o.amount })
  }
  if (!fills.length) return
  w.events.push({
    kind: "futureAuction",
    seat: null,
    contract: c.id,
    price,
    volume: fills.reduce((n, f) => n + f.units, 0),
    openInterest: openInterest(w, c.id),
  })
}

// Spot debits have posted. Contract declaration order determines cash priority.
// One order per seat in this auction precludes self-trading and duplicate reservations.
export function clearFutures(w: World, intents: FutureIntent[]) {
  const series = w.initial.setup.futures ?? []
  for (const i of intents)
    if (!series.some((c) => c.id === i.offer.contract)) reject(w, i, "unknown contract")
  for (const c of series) auction(w, c, orders(w, c, intents))
}

function mark(w: World, c: Contract, next: number) {
  const prior = fixing(w, c, w.tick)
  const price = fixing(w, c, next)
  const final = next === c.expiryTick
  w.events.push({
    kind: "fixing",
    contract: c.id,
    seat: null,
    price,
    final,
    openInterest: openInterest(w, c.id),
  })
  for (const p of w.positions) {
    if (p.contract !== c.id) continue
    const { seat, contract, units } = p
    const variationCents = units * (price - prior) || 0
    const equity = hold(c, units, price)
    const cashDelta = final ? equity : 0
    firm(w, seat).cash += cashDelta
    w.events.push({ kind: "futureMark", seat, contract, units, price, variationCents, cashDelta, final })
  }
  if (final) w.positions = w.positions.filter((p) => p.contract !== c.id)
}

export function markFutures(w: World) {
  const next = w.tick + 1
  if (next % ticksPerDay) return
  for (const c of w.initial.setup.futures ?? []) if (next <= c.expiryTick) mark(w, c, next)
}
