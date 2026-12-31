import { ticksPerDay } from "./calendar.ts"
import { benchmark } from "./pricing.ts"
import type { Contract } from "./setup.ts"
import type { World } from "./world.ts"

export function fixing(w: World, c: Contract, tick: number) {
  const ref = benchmark(w, c.good, tick - (tick % ticksPerDay))
  return Math.max(c.floorCents, Math.min(ref, c.capCents))
}

// Signed units per firm. Profits stay inside the clearing account until offset.
export function hold(c: Contract, units: number, price: number) {
  return units * (price - (units >= 0 ? c.floorCents : c.capCents)) || 0
}

export function net(w: World, id: string, seat: number) {
  return w.positions.find((p) => p.contract === id && p.seat === seat)?.units ?? 0
}

export function openInterest(w: World, id: string) {
  return w.positions.reduce((sum, p) => sum + (p.contract === id ? Math.max(p.units, 0) : 0), 0)
}

// Independent of the current mark, since every long has a short.
export function pool(w: World) {
  return (w.initial.setup.futures ?? []).reduce(
    (n, c) => n + openInterest(w, c.id) * (c.capCents - c.floorCents),
    0,
  )
}

export function clearingView(w: World, seat: number) {
  return (w.initial.setup.futures ?? [])
    .filter((c) => w.tick < c.expiryTick)
    .map((c) => {
      const units = net(w, c.id, seat)
      const markCents = fixing(w, c, w.tick)
      return {
        ...c,
        markCents,
        markTick: w.tick - (w.tick % ticksPerDay),
        openInterest: openInterest(w, c.id),
        units,
        restrictedCents: hold(c, units, markCents),
      }
    })
}
