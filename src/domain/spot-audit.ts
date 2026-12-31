import { Equal } from "effect"
import { publishedIndices, quotes, updatePressure } from "./pricing.ts"
import type { Event, Trade, World } from "./world.ts"

interface Volume {
  trade: Trade
  units: number
  imports: number
  exports: number
}

function indexReport(w: World) {
  const values = publishedIndices(w)
  const expected = values.length ? [{ kind: "indices", seat: null, effectiveTick: w.tick, values }] : []
  return Equal.equals(
    w.events.filter((e) => e.kind === "indices"),
    expected,
  )
}

function pair(pairs: Map<string, number>, e: Event, units: number) {
  const { seat, counterparty } = e
  if (seat === null || typeof counterparty !== "number" || counterparty === seat) return false
  const client = e.side === "buy"
  const key = [e.site, e.good, client ? seat : counterparty, client ? counterparty : seat].join("/")
  pairs.set(key, (pairs.get(key) ?? 0) + (client ? units : -units))
  return true
}

function positive(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0
}

function add(v: Volume, e: Event, pairs: Map<string, number>) {
  const { units, side } = e
  if (!positive(units) || e.seat === null) return false
  if (e.price !== v.trade.cents || (side !== "buy" && side !== "sell")) return false
  // Peer trades generate two receipts. An outside trade has only the participant's side.
  if (side === "buy" || e.counterparty === -1) v.units += units
  if (e.counterparty !== -1) return pair(pairs, e, units)
  if (side === "buy") v.imports += units
  else v.exports += units
  return true
}

function executable(v: Volume, q: ReturnType<typeof quotes>[number]) {
  if (v.imports > q.sells || v.exports > q.buys) return false
  if (v.imports && v.trade.cents < q.ask) return false
  if (v.exports && v.trade.cents > q.bid) return false
  return true
}

function pressure(before: World, after: World, books: Map<string, Volume>) {
  // Re-derive pressure from private outside receipts and the opening book.
  const expected = { ...before, pressure: { ...before.pressure } }
  for (const q of quotes(before)) {
    const key = q.site + "/" + q.good
    const v = books.get(key)
    if (v) {
      if (!executable(v, q)) return false
      books.delete(key)
    }
    updatePressure(expected, q.site, q.good, v ? v.imports - v.exports : 0)
  }
  for (const v of books.values()) if (v.imports || v.exports) return false
  return Equal.equals(expected.pressure, after.pressure)
}

export function verifySpot(before: World, after: World) {
  if (!indexReport(after)) return false
  const reports = after.market.map((t) => ({ ...t, kind: "auction", seat: null }))
  if (
    !Equal.equals(
      reports,
      after.events.filter((e) => e.kind === "auction"),
    )
  )
    return false
  const books = new Map<string, Volume>()
  for (const trade of after.market) {
    books.set(trade.site + "/" + trade.good, { trade, units: 0, imports: 0, exports: 0 })
  }
  if (books.size !== after.market.length) return false
  if (!reconcile(after, books)) return false
  if (!books.size && !Object.keys(before.pressure).length) return !Object.keys(after.pressure).length
  return pressure(before, after, books)
}

function reconcile(after: World, books: Map<string, Volume>) {
  const pairs = new Map<string, number>()
  for (const e of after.events) {
    if (e.kind !== "fill") continue
    const v = books.get([e.site, e.good].join("/"))
    if (!v || !add(v, e, pairs)) return false
  }
  for (const n of pairs.values()) if (n !== 0) return false
  for (const v of books.values()) if (!v.units || v.units !== v.trade.quantity) return false
  return true
}
