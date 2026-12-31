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
    const marks = entries.filter((e) => e.kind === "futureMark" && e.seat === seat)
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
  if (auctions.length > 1 || !whole(price) || !whole(volume) || !volume) return false
  if (price < c.floorCents || price > c.capCents || prev.tick >= c.expiryTick) return false
  return { price, volume }
}
function reconcile(c: Contract, prev: World, w: World) {
  const entries = w.events.filter((e) => e.contract === c.id)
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
  return postings(l, entries, w)
}

export function verifyClearing(prev: World, w: World) {
  if (!accounts(prev) || !accounts(w)) return false
  const series = prev.initial.setup.futures ?? []
  for (const e of w.events) {
    if (e.kind !== "futureFill" && e.kind !== "futureMark") continue
    if (e.seat === null || !w.firms[e.seat] || !series.some((c) => c.id === e.contract)) return false
  }
  return series.every((c) => reconcile(c, prev, w))
}
