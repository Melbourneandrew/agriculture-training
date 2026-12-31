import { verifySpot } from "./spot-audit.ts"
import { ticksPerDay } from "./calendar.ts"
// Reconstruct each private account independently from the public price and signed fills.
import type { Contract } from "./setup.ts"
import type { Event, World } from "./world.ts"
import { fixing, hold, net } from "./margin.ts"

function accounts(w: World) {
  const seen = new Set<string>()
  for (const p of w.positions) {
    const c = w.initial.setup.futures?.find((x) => x.id === p.contract)
    if (!c || c.expiryTick <= w.tick || !w.firms[p.seat]) return false
    if (!Number.isSafeInteger(p.units) || !p.units || Math.abs(p.units) > c.positionLimit) return false
    const key = [p.contract, p.seat].join("/")
    if (seen.has(key)) return false
    seen.add(key)
  }
  return true
}

function whole(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n)
}

interface Ledger {
  c: Contract
  mark: number
  price: number
  open: number[]
  volume: number
}

function nonzero(n: unknown): n is number {
  return whole(n) && n !== 0
}
function fill(l: Ledger, e: Event, seat: number) {
  const q = l.open[seat]
  if (q === undefined || !nonzero(e.delta) || !whole(e.cashDelta)) return false
  const next = q + e.delta
  if (e.price !== l.price || e.units !== next || Math.abs(next) > l.c.positionLimit) return false
  const change = hold(l.c, next, l.mark) - hold(l.c, q, l.mark)
  const gain = e.delta * (l.mark - l.price)
  if (e.cashDelta + change !== gain || e.valuationCents !== gain || e.markCents !== l.mark) return false
  l.open[seat] = next
  l.volume += Math.abs(e.delta)
  return true
}

function postings(l: Ledger, entries: Event[], w: World) {
  const final = w.tick === l.c.expiryTick
  const price = fixing(w, l.c, w.tick)
  for (const [seat, units] of l.open.entries()) {
    if (net(w, l.c.id, seat) !== (final ? 0 : units)) return false
    const privateEntries = entries.filter((e) => e.seat === seat)
    if (!orderMatches(l, privateEntries)) return false
    const marks = privateEntries.filter((e) => e.kind === "futureMark")
    const expected = units !== 0 && !(w.tick % ticksPerDay)
    if (marks.length !== Number(expected)) return false
    if (expected && !posted(marks[0], l, units, price, final)) return false
  }
  return l.open.reduce((n, q) => n + q, 0) === 0
}
function posted(e: Event | undefined, l: Ledger, q: number, price: number, final: boolean) {
  return (
    e?.final === final &&
    e.price === price &&
    e.units === q &&
    e.variationCents === q * (price - l.mark) &&
    e.cashDelta === (final ? hold(l.c, q, price) : 0)
  )
}

function validatedAuction(c: Contract, prev: World, entries: Event[]) {
  const auctions = entries.filter((e) => e.kind === "futureAuction")
  const first = auctions[0]
  if (!first) return { price: 0, volume: 0 }
  const { price, volume } = first
  if (auctions.length > 1 || !whole(volume) || volume <= 0) return false
  if (!validLimit(c, price) || prev.tick >= c.expiryTick) return false
  return { price, volume }
}

function validLimit(c: Contract, limit: unknown): limit is number {
  return whole(limit) && limit >= c.floorCents && limit <= c.capCents
}

function orderMatches(l: Ledger, entries: Event[]) {
  const orders = entries.filter((e) => e.kind === "futureOrder")
  const expired = entries.filter((e) => e.kind === "futureExpired")
  const fills = entries.filter((e) => e.kind === "futureFill")
  const order = orders[0]
  if (!order) return expired.length === 0 && fills.length === 0
  if (orders.length !== 1 || !whole(order.quantity) || order.quantity <= 0) return false
  if (!validLimit(l.c, order.limit)) return false
  const sign = order.side === "long" ? 1 : order.side === "short" ? -1 : 0
  if (!sign) return false
  return residualMatches(fills, expired, sign, order.quantity, sign * (order.limit - l.price))
}

function residualMatches(
  fills: Event[],
  expired: Event[],
  sign: number,
  quantity: number,
  spread: number,
) {
  if (fills.length && spread < 0) return false
  let remaining = quantity
  for (const e of fills) {
    if (!whole(e.delta) || e.delta * sign <= 0) return false
    remaining -= sign * e.delta
  }
  if (remaining === 0) return expired.length === 0
  return remaining > 0 && expired.length === 1 && expired[0]?.unfilled === remaining
}

function publicBook(l: Ledger, entries: Event[], w: World) {
  // Both reports describe exposure before the final release erases positions.
  const interest = l.open.reduce((total, q) => total + Math.max(q, 0), 0)
  const auction = entries.find((e) => e.kind === "futureAuction")
  if (auction && auction.openInterest !== interest) return false
  const marks = entries.filter((e) => e.kind === "fixing")
  if (w.tick > l.c.expiryTick) return entries.length === 0
  if (w.tick % ticksPerDay) return marks.length === 0
  const report = marks[0]
  return (
    marks.length === 1 &&
    report?.openInterest === interest &&
    report.price === fixing(w, l.c, w.tick) &&
    report.final === (w.tick === l.c.expiryTick)
  )
}

function reconcile(c: Contract, prev: World, w: World) {
  const entries = w.events.filter((e) => e.contract === c.id && clearingEvent(e))
  const auction = validatedAuction(c, prev, entries)
  if (!auction) return false
  const { price, volume } = auction
  const l: Ledger = {
    c,
    mark: fixing(prev, c, prev.tick),
    price,
    open: prev.firms.map((f) => net(prev, c.id, f.seat)),
    volume: 0,
  }
  for (const e of entries) if (e.kind === "futureFill" && !fill(l, e, e.seat ?? -1)) return false
  if (volume !== l.volume / 2) return false
  return publicBook(l, entries, w) && postings(l, entries, w)
}

const privateKinds = new Set(["futureOrder", "futureExpired", "futureFill", "futureMark"])
const publicKinds = new Set(["futureAuction", "fixing"])

function clearingEvent(e: Event) {
  return privateKinds.has(e.kind) || publicKinds.has(e.kind)
}

function validScope(w: World, e: Event) {
  if (e.seat === null) return publicKinds.has(e.kind)
  return privateKinds.has(e.kind) && !!w.firms[e.seat]
}

export function verifyClearing(prev: World, w: World) {
  if (!accounts(prev) || !accounts(w)) return false
  const series = prev.initial.setup.futures ?? []
  for (const e of w.events) {
    if (!clearingEvent(e)) continue
    if (!validScope(w, e)) return false
    if (!series.some((c) => c.id === e.contract)) return false
  }
  return series.every((c) => reconcile(c, prev, w)) && verifySpot(prev, w)
}
