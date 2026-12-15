// Optional participant-side accounting. Uses the public participant contract only.
import { rulesVersion, type observe } from "../src/engine.ts"

type Observation = ReturnType<typeof observe>
type Shipment = Observation["cargo"][number]
type Lot = Shipment["cargo"][number]

export type Holding =
  | ({ kind: "stock"; site: string } & Lot)
  | ({ kind: "cargo" } & Pick<Shipment, "from" | "to" | "due" | "carrier"> & Lot)
  | { kind: "asset"; site: string; asset: string; count: number; conditionBps: readonly number[] }
  | ({ kind: "truck" } & Observation["trucks"][number])
  | ({ kind: "work" } & Pick<Observation["jobs"][number], "site" | "id" | "recipe" | "due">)

// Net amount for the entire line, after any remaining costs. Null means unpriced.
export interface Appraisal {
  basis: string
  netCents: (holding: Readonly<Holding>) => number | null
}

function holdings(view: Observation): Holding[] {
  const lines: Holding[] = []
  for (const [site, depot] of Object.entries(view.firm.depots)) {
    for (const lot of depot.stock) lines.push({ kind: "stock", site, ...lot })
    for (const [asset, machines] of Object.entries(depot.machines)) {
      lines.push({
        kind: "asset",
        site,
        asset,
        count: machines.length,
        conditionBps: machines.map((m) => m.conditionBps),
      })
    }
  }
  for (const truck of view.trucks) lines.push({ kind: "truck", ...structuredClone(truck) })
  for (const { owner, from, to, due, carrier, cargo } of view.cargo) {
    if (owner !== view.seat) continue
    for (const lot of cargo) lines.push({ kind: "cargo", from, to, due, carrier, ...lot })
  }
  for (const { id, site, recipe, due } of view.jobs) lines.push({ kind: "work", site, id, recipe, due })
  return lines
}

function cents(value: number): number {
  if (!Number.isSafeInteger(value)) throw new RangeError("Expected safe integer cents")
  return value
}

// v0.3 capitalizes whole cents. The unposted remainder is basis-point ticks per cent.
const denominator = 10_000 * 1_460

function deductAccrual(whole: number, numerator: number): number {
  // Round only the displayed subtotal to the nearest cent, ties away from zero.
  const roundDown = numerator * 2 > denominator || (numerator * 2 === denominator && whole <= 0)
  return cents(whole - Number(roundDown))
}

export function nev(view: Observation, marks?: Appraisal) {
  if (view.version !== rulesVersion) throw new RangeError("Unsupported accounting rules")
  if (marks && !marks.basis.trim()) throw new RangeError("Supply an appraisal basis")
  const { cash, receipts, debt, accrued } = view.firm
  if (!Number.isSafeInteger(accrued) || accrued < 0 || accrued >= denominator) {
    throw new RangeError("Invalid interest remainder")
  }

  // The buyer already paid. Only unreleased, funded seller receipts belong here.
  const pending = receipts.reduce((sum, r) => cents(sum + cents(r.cents)), 0)
  const restricted = view.futures.reduce((n, c) => cents(n + c.restrictedCents), 0)
  const net = cents(cents(cents(cash) + pending + restricted) - cents(debt))
  const lines = holdings(view).map((holding) => ({
    holding,
    netCents: marks ? marks.netCents(Object.freeze(holding)) : null,
  }))
  const unpriced = lines.filter((line) => line.netCents === null).length
  const covered = lines.reduce(
    (sum, line) => (line.netCents === null ? sum : cents(sum + cents(line.netCents))),
    net,
  )
  return {
    seat: view.seat,
    asOfTick: view.tick,
    rules: view.version,
    basis: marks?.basis ?? null,
    freeCashCents: cash,
    restrictedCents: restricted,
    fundedProceedsCents: pending,
    debtCents: debt,
    accruedInterestCents: { numerator: accrued, denominator },
    netFinancialCents: deductAccrual(net, accrued),
    lines,
    unpricedLines: unpriced,
    coveredBeforeAccrualCents: covered,
    coveredCents: deductAccrual(covered, accrued),
    nevCents: unpriced === 0 ? deductAccrual(covered, accrued) : null,
  }
}
