import { observe, publicCatalog, type World } from "../engine.ts"
import { valley } from "./valley.ts"

const { processes } = publicCatalog(valley.setup)
type View = ReturnType<typeof observe>
type Entry = View["events"][number] & { tick: number }
type Point = {
  tick: number
  cash: number
  water: number
  inventory: number
  revenue: number
  weather: World["climate"]
}
export type Snapshot = Pick<
  View,
  | "tick"
  | "calendar"
  | "version"
  | "plots"
  | "trucks"
  | "water"
  | "lastWeather"
  | "indices"
  | "bidsAndAsks"
  | "cargo"
> & {
  firm: Pick<View["firm"], "debt" | "depots">
  jobs: (View["jobs"][number] & { asset: string; duration: number })[]
  name: string
  history: Point[]
  log: Entry[]
  receipts: Entry[][]
}

function point(view: View, prior?: Snapshot): Point {
  let revenue = prior?.history.at(-1)?.revenue ?? 0
  for (const e of view.events)
    if (e.kind === "fill" && e["side"] === "sell" && typeof e["cents"] === "number")
      revenue += e["cents"]
  const inventory = Object.values(view.firm.depots)
    .flatMap((d) => d.stock)
    .reduce((n, l) => n + l.quantity, 0)
  return {
    tick: view.tick,
    cash: view.firm.cash,
    water: view.water,
    inventory,
    revenue,
    weather: view.lastWeather,
  }
}

// Riverbend is a public demonstration seat. Copy only its visible records.
export function project(world: World, prior?: Snapshot): Snapshot {
  const view = observe(world, 0)
  const { tick, calendar, version, plots, trucks, water, lastWeather, indices, bidsAndAsks, cargo } =
    view
  if (tick !== (prior?.tick ?? -1) + 1) throw new Error("Noncontiguous observer timeline")
  const jobs = view.jobs.map((j) => ({
    ...j,
    asset: processes[j.recipe].asset,
    duration: processes[j.recipe].ticks,
  }))
  const entries = view.events.map((e) => ({ ...e, tick: tick - 1 }))
  const receipts = plots.map((p, i) => {
    const last = prior?.plots[i]
    if (last && (p.site !== last.site || p.asset !== last.asset || p.slot !== last.slot))
      throw new Error("Plot order changed")
    const related = entries.filter((e) => belongs(e, p, jobs, prior))
    return [...(prior?.receipts[i] ?? []), ...related].slice(-100)
  })
  return {
    tick,
    calendar,
    version,
    plots,
    trucks,
    water,
    lastWeather,
    indices,
    bidsAndAsks,
    cargo,
    jobs,
    receipts,
    firm: { debt: view.firm.debt, depots: view.firm.depots },
    name: "Riverbend Valley",
    history: [...(prior?.history ?? []), point(view, prior)].slice(-96),
    log: [...(prior?.log ?? []), ...entries].slice(-300),
  }
}

// The final receipt arrives after its job leaves the active projection.
function belongs(e: Entry, p: Snapshot["plots"][number], jobs: Snapshot["jobs"], prior?: Snapshot) {
  const a =
    typeof e["job"] === "number"
      ? (jobs.find((j) => j.id === e["job"]) ?? prior?.jobs.find((j) => j.id === e["job"]))
      : e
  return a?.site === p.site && a.asset === p.asset && a.slot === p.slot
}
