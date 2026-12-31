// Public regional benchmark. Its inputs never include orders, local prices or participants.
import { draw } from "../core/kernel.ts"
import { base, goods, type Good } from "./catalog.ts"
import type { Setup } from "./setup.ts"
import type { World } from "./world.ts"

type Market = NonNullable<Setup["sites"][number]["market"]>
type Index = NonNullable<Setup["indices"]>[number]

function value(seed: number, tick: number, i: Index) {
  if (i.mode === "fixed") return i.anchorCents
  const period = Math.floor(tick / i.stepTicks)
  const cycle = i.cycleBps[period % i.cycleBps.length] ?? 10000
  const shift =
    i.mode === "seeded"
      ? Math.floor(draw({ seed, tick: period }, "index/" + i.good) * (2 * i.volatilityBps + 1)) -
        i.volatilityBps
      : 0
  return Math.round((i.anchorCents * cycle * (10000 + shift)) / 100000000)
}

export function benchmark(w: World, good: Good, tick: number) {
  const i = w.initial.setup.indices?.find((index) => index.good === good)
  return i
    ? value(w.seed, tick, i)
    : base[good] * (0.9 + 0.2 * draw({ seed: w.seed, tick }, "price/" + good))
}

export function publishedIndices(w: World, tick = w.tick) {
  return (w.initial.setup.indices ?? []).map((i) => ({ good: i.good, cents: value(w.seed, tick, i) }))
}

function termsFor(m: Market, good: Good) {
  const b = m.books?.find((x) => x.good === good)
  const buys = b?.buys ?? m.buys
  const sells = b?.sells ?? m.sells
  const spreadBps = b?.spreadBps ?? 800
  return {
    buys,
    sells,
    spreadBps,
    depthNoiseBps: 5000,
    impactBpsPerUnit: 12,
    recoveryBps: 1000,
    pressureCapBps: buys && sells ? spreadBps : 3000,
    ...b,
  }
}

// Express even the legacy continuous benchmark in millionths of a cent.
// Products of the three basis point factors can exceed safe JS integer precision.
function prices(index: number, pressure: number, local: number, spread: number) {
  const center = BigInt(Math.round(index * 1e6)) * BigInt(10000 + pressure) * BigInt(local)
  const scale = 10n ** 18n
  const bid = Math.max(1, Number((center * BigInt(10000 - spread)) / scale))
  const ask = Number((center * BigInt(10000 + spread) + scale - 1n) / scale)
  return { bid, ask: Math.max(bid + 1, ask) }
}

function quote(w: World, site: string, m: Market, good: Good) {
  const policy = termsFor(m, good)
  const key = site + "/" + good
  const pressureBps = w.pressure[key] ?? 0
  const index = benchmark(w, good, w.tick)
  const depth = ((2 * draw(w, "depth/" + key) - 1) * policy.depthNoiseBps) / 10000
  return {
    site,
    good,
    pressureBps,
    ...prices(index, pressureBps, m.priceBps, policy.spreadBps),
    buys: Math.floor(policy.buys * (1 + depth)),
    sells: Math.floor(policy.sells * (1 - depth)),
  }
}

export function quotes(w: World) {
  const defaults =
    w.initial.setup.fertilizerSource === "inventory" ? goods : goods.filter((g) => g !== "fertilizer")
  return w.initial.setup.sites.flatMap(({ id, market }) =>
    market ? (market.goods ?? defaults).map((g) => quote(w, id, market, g)) : [],
  )
}

// Apply once per book after matching. Only net fills with outside parties affect pressure.
export function updatePressure(w: World, site: string, good: Good, netImports: number) {
  const key = site + "/" + good
  const previous = w.pressure[key] ?? 0
  if (!previous && !netImports) return
  const m = w.initial.setup.sites.find((s) => s.id === site)?.market
  if (!m) return
  const { impactBpsPerUnit, pressureCapBps, recoveryBps } = termsFor(m, good)
  const carried = Math.trunc((previous * (10000 - recoveryBps)) / 10000)
  const impact = impactFor(w, site, m, good, netImports, impactBpsPerUnit)
  const adjusted = carried + impact
  w.pressure[key] = Math.max(-pressureCapBps, Math.min(pressureCapBps, adjusted)) || 0
}

function impactFor(
  w: World,
  site: string,
  m: Market,
  good: Good,
  netImports: number,
  impactBpsPerUnit: number,
) {
  // The full-depth impact uses the same realized depth as matching, never
  // submitted volume. Local inventory does not enter the regional benchmark.
  const normalized = w.initial.setup.commerce?.saturationBpsAtCapacity
  let impact = netImports * impactBpsPerUnit
  if (normalized !== undefined && netImports) {
    const q = quote(w, site, m, good)
    const depth = netImports < 0 ? q.buys : q.sells
    if (!depth || Math.abs(netImports) > depth) throw new Error("Outside volume exceeds market depth")
    impact = Math.trunc((netImports * normalized) / depth)
  }
  return impact
}
