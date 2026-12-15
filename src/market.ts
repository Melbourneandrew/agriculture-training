import { base, goods, sites, type Good, type Offer, type Site } from "./catalog.ts"
import { draw, firm, lot, quantity, remove, type World } from "./world.ts"

interface Order {
  owner: number
  amount: number
  limit: number
}
interface Book {
  site: Site
  good: Good
  bids: Order[]
  asks: Order[]
}
interface Fill {
  seller: number
  buyer: number
  units: number
}
export interface Intent {
  seat: number
  offer: Offer
  index: number
}

export function quotes(w: World) {
  return sites.flatMap((site) =>
    goods.map((good) => {
      const center =
        base[good] *
        (1 + (w.pressure[site + good] ?? 0) / 10000) *
        (site === "city" ? 1.3 : 0.96) *
        (0.9 + 0.2 * draw(w, "price/" + good))
      const depth = draw(w, "depth/" + site + "/" + good)
      return {
        site,
        good,
        bid: Math.floor(center * 0.92),
        ask: Math.ceil(center * 1.08),
        buys: Math.floor((site === "city" ? 42 : 15) * (0.5 + depth)),
        sells: Math.floor((site === "city" ? 12 : 30) * (1.5 - depth)),
      }
    }),
  )
}

function books(w: World): Map<string, Book> {
  return new Map(
    quotes(w).map((q) => [
      q.site + q.good,
      {
        site: q.site,
        good: q.good,
        bids: [{ owner: -1, amount: q.buys, limit: q.bid }],
        asks: [{ owner: -1, amount: q.sells, limit: q.ask }],
      },
    ]),
  )
}

function reserve(w: World, intents: Intent[], all: Map<string, Book>): void {
  const budget = w.firms.map((f) => f.cash)
  const seen = new Set<string>()
  for (const { seat, offer: a, index } of intents) {
    const book = all.get(a.site + a.good)
    if (!book) throw new Error("missing order book")
    const key = String(seat) + "/" + a.site + a.good
    const buying = a.type === "buy"
    const cash = budget[seat] ?? 0
    const available = buying
      ? Math.floor(cash / a.limit)
      : quantity(firm(w, seat).depots[a.site], a.good)
    if (seen.has(key) || a.quantity > available) {
      w.events.push({
        seat,
        index,
        kind: "rejected",
        reason: seen.has(key) ? "one order per book" : "insufficient unreserved balance",
      })
      continue
    }
    seen.add(key)
    if (buying) budget[seat] = cash - a.limit * a.quantity
    const list = buying ? book.bids : book.asks
    list.push({ owner: seat, amount: a.quantity, limit: a.limit })
    w.events.push({ seat, index, kind: "order", ...a })
  }
}

function match(b: Book): { fills: Fill[]; price: number } {
  // Stable ties: standing outside orders first, then the public allocation convention.
  b.asks.sort((a, z) => a.limit - z.limit)
  b.bids.sort((a, z) => z.limit - a.limit)
  const fills: Fill[] = []
  let price = 0
  while (b.asks.length && b.bids.length) {
    const ask = b.asks[0],
      bid = b.bids[0]
    if (!ask || !bid || bid.limit < ask.limit) break
    const units = Math.min(ask.amount, bid.amount)
    price = Math.floor((ask.limit + bid.limit) / 2)
    fills.push({ seller: ask.owner, buyer: bid.owner, units })
    bid.amount -= units
    ask.amount -= units
    if (!ask.amount) b.asks.shift()
    if (!bid.amount) b.bids.shift()
  }
  return { fills, price }
}

function transfer(w: World, b: Book, f: Fill, price: number): void {
  const cents = price * f.units
  const detail = { kind: "fill", site: b.site, good: b.good, units: f.units, price, cents }
  const lots =
    f.seller < 0 ? [lot(b.good, f.units)] : remove(firm(w, f.seller).depots[b.site], b.good, f.units)
  if (f.buyer < 0 || f.seller < 0) {
    const key = b.site + b.good
    w.pressure[key] = Math.max(
      -3000,
      Math.min(3000, (w.pressure[key] ?? 0) + (f.seller < 0 ? 1 : -1) * f.units * 12),
    )
  }
  if (f.buyer < 0) w.externalCash -= cents
  else {
    const buyer = firm(w, f.buyer)
    buyer.cash -= cents
    buyer.depots[b.site].stock.push(...lots)
    w.events.push({ ...detail, seat: f.buyer, side: "buy", counterparty: f.seller })
  }
  if (f.seller < 0) w.externalCash += cents
  else {
    const due = w.tick + 2
    firm(w, f.seller).receipts.push({ due, cents })
    w.events.push({ ...detail, seat: f.seller, side: "sell", counterparty: f.buyer, due })
  }
}

export function clear(w: World, intents: Intent[]): void {
  const all = books(w)
  reserve(w, intents, all)
  w.market = []
  for (const key of Object.keys(w.pressure)) w.pressure[key] = Math.trunc((w.pressure[key] ?? 0) * 0.9)
  for (const book of all.values()) {
    const { fills, price } = match(book)
    for (const f of fills) transfer(w, book, f, price)
    for (const o of [...book.asks, ...book.bids]) {
      if (o.owner >= 0)
        w.events.push({
          seat: o.owner,
          kind: "expired",
          site: book.site,
          good: book.good,
          units: o.amount,
        })
    }
    if (!fills.length) continue
    const volume = fills.reduce((n, x) => n + x.units, 0)
    const trade = { site: book.site, good: book.good, cents: price, quantity: volume }
    w.market.push(trade)
    w.events.push({ ...trade, seat: null, kind: "auction" })
  }
}
