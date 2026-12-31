interface Order {
  owner: number
  amount: number
  limit: number
}
export interface Orders {
  bids: Order[]
  asks: Order[]
}
export interface Fill {
  seller: number
  buyer: number
  units: number
}
export function match(b: Orders): { fills: Fill[]; price: number } {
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
