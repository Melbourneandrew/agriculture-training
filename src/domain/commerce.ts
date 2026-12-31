import type { World } from "./world.ts"
import { yearTicks } from "./calendar.ts"
import { Schema } from "effect"
import { goods, site } from "./catalog.ts"
import type { Setup } from "./setup.ts"

const range = (minimum: number, maximum: number) =>
  Schema.Int.check(Schema.isBetween({ minimum, maximum }))
const washout = Schema.Struct({
  from: site,
  to: site,
  tick: range(1, 1_000_000),
  closedTicks: range(1, yearTicks),
  detour: Schema.optionalKey(
    Schema.Struct({ extraTicks: range(1, yearTicks), extraKm: range(1, 100000) }),
  ),
})
const cover = Schema.Struct({
  seat: range(0, 11),
  site,
  unitCents: range(1, 100000),
  deductibleCents: range(0, 100000000),
  limitCents: range(1, 100000000),
  settlementTicks: range(1, yearTicks),
})
const storage = Schema.Struct({
  good: Schema.Literals(goods),
  coldDeciC: range(-300, 500),
  ambientDeciC: range(-300, 500),
  responseBps: range(1, 10000),
  rejectDeciCHours: range(1, 10000000),
  cover: Schema.optionalKey(cover),
  incident: Schema.optionalKey(
    Schema.Struct({
      subscriptionCents: range(1, 100_000_000),
      subscriptionTicks: range(1, yearTicks),
      backupCents: range(1, 100_000_000),
      backupTicks: range(1, yearTicks),
      backupUnits: range(1, 100_000),
      inspectionCents: range(1, 100_000_000),
      claimTicks: range(1, yearTicks),
    }),
  ),
})
export const commerceSchema = Schema.Struct({
  washouts: Schema.optionalKey(Schema.Array(washout).check(Schema.isMaxLength(64))),
  coldChain: Schema.optionalKey(storage),
  saturationBpsAtCapacity: Schema.optionalKey(range(0, 5000)),
})
export type Washout = typeof washout.Type
export type ColdChain = typeof storage.Type

function checkCold(setup: Setup, c: ColdChain) {
  if (c.good === "fertilizer" || c.ambientDeciC <= c.coldDeciC)
    return "Invalid cold-chain commodity or temperature range"
  const policy = c.cover
  if (!policy) return c.incident ? "Incident services require stock cover" : undefined
  const location = setup.firms[policy.seat]?.depots.find((d) => d.site === policy.site)
  if (!location?.assets?.some((a) => a.asset === "chiller")) return "Insured depot needs a chiller"
  return undefined
}

export function commerceIssue(setup: Setup): string | undefined {
  const commerce = setup.commerce
  if (!commerce) return undefined
  const seen = new Set<string>()
  for (const closure of commerce.washouts ?? []) {
    const key = closure.from + "/" + closure.to
    if (seen.has(key)) return "Only one washout per directed route"
    seen.add(key)
    if (!setup.routes.some((r) => r.from === closure.from && r.to === closure.to))
      return "Unknown washout route"
  }
  if (
    commerce.saturationBpsAtCapacity !== undefined &&
    setup.sites.some((s) => s.market?.books?.some((b) => b.impactBpsPerUnit !== undefined))
  )
    return "Choose either per-unit or capacity-normalized pressure"
  return commerce.coldChain && checkCold(setup, commerce.coldChain)
}

// A washout is disclosed only once its opening interval has committed.
export function closureView(w: World) {
  const closures = (w.initial.setup.commerce?.washouts ?? []).flatMap((c) => {
    const reopens = c.tick + c.closedTicks
    return c.tick < w.tick && w.tick < reopens ? [{ from: c.from, to: c.to, reopens }] : []
  })
  return closures.length ? { closures } : {}
}
