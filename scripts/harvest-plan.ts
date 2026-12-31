import type { Plan } from "../src/engine.ts"

// A grower sells part of an opening stock, hedges ten units, and later applies a purchased input.
export function plans(tick: number, hedge = true, sale = true): Plan[] {
  if (tick === 1)
    return [
      {
        tick,
        seat: 0,
        actions: [{ type: "fertilize", site: "farm", asset: "field", slot: 0, grams: 500 }],
      },
    ]
  if (tick !== 0) return []
  const order = { type: "future", contract: "grain-d2", quantity: 10, limit: 200 } as const
  const actions: Plan["actions"][number][] = [
    { type: "buy", good: "fertilizer", site: "farm", quantity: 5, limit: 110 },
  ]
  if (sale) actions.push({ type: "sell", site: "farm", good: "grain", quantity: 12, limit: 184 })
  if (!hedge) return [{ seat: 0, tick, actions }]
  actions.push({ ...order, side: "short" })
  return [
    { seat: 0, tick, actions },
    { seat: 1, tick, actions: [{ ...order, side: "long" }] },
  ]
}
