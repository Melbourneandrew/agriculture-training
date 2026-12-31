import { Effect } from "effect"
import {
  advance,
  materialize,
  observe,
  publicCatalog,
  resume,
  rulesVersion,
  type Action,
  type World,
  type Plan,
  type ReplayCursor,
  type ReplayLog,
} from "../../src/engine.ts"
import { valley, warmup } from "./sim/valley.ts"

const maxTicks = 4096
const maxChars = 4_194_304
type View = ReturnType<typeof observe>
type Point = {
  tick: number
  cash: number
  water: number
  inventory: number
  revenue: number
  weather: World["climate"]
}
type Entry = View["events"][number] & { tick: number }

export type Snapshot = View & {
  seed: number
  name: string
  history: Point[]
  log: Entry[]
}

const { processes } = publicCatalog(valley.setup)
type Plot = View["plots"][number]
function key(site: string, asset: string, slot: number) {
  return JSON.stringify([site, asset, slot])
}
export function plotJob(view: View, plot: Plot) {
  return view.jobs.find(
    (j) => j.site === plot.site && j.slot === plot.slot && processes[j.recipe].asset === plot.asset,
  )
}

// The final receipts arrive after a completed job disappears from the projection.
function plotLedger() {
  const jobs = new Map<number, string>()
  const records = new Map<string, Entry[]>()
  function address(event: Entry) {
    const { job, site, asset, slot } = event
    if (typeof job === "number") return jobs.get(job)
    if (
      typeof site === "string" &&
      typeof slot === "number" &&
      (asset === "field" || asset === "orchard")
    )
      return key(site, asset, slot)
    return undefined
  }
  function record(view: View) {
    for (const j of view.jobs) {
      const asset = processes[j.recipe].asset
      if (asset === "field" || asset === "orchard") jobs.set(j.id, key(j.site, asset, j.slot))
    }
    for (const event of view.events) {
      const entry = { ...event, tick: view.tick - 1 }
      const id = address(entry)
      if (!id) continue
      const entries = records.get(id) ?? []
      entries.push(entry)
      if (entries.length > 100) entries.shift()
      records.set(id, entries)
    }
    const active = new Set(view.jobs.map((j) => j.id))
    for (const id of jobs.keys()) if (!active.has(id)) jobs.delete(id)
  }
  return { record, read: (p: Plot) => structuredClone(records.get(key(p.site, p.asset, p.slot)) ?? []) }
}

function timeline() {
  const ledger = plotLedger()
  const history: Point[] = []
  const log: Entry[] = []
  let revenue = 0
  function record(world: World) {
    const view = observe(world, 0)
    ledger.record(view)
    for (const event of view.events) {
      log.push({ ...event, tick: view.tick - 1 })
      if (event.kind === "fill" && event["side"] === "sell" && typeof event["cents"] === "number")
        revenue += event["cents"]
    }
    const inventory = Object.values(view.firm.depots)
      .flatMap((d) => d.stock)
      .reduce((n, l) => n + l.quantity, 0)
    history.push({
      tick: view.tick,
      water: view.water,
      cash: view.firm.cash,
      inventory,
      revenue,
      weather: view.lastWeather,
    })
    if (history.length > 96) history.shift()
    if (log.length > 300) log.splice(0, log.length - 300)
  }
  return { history, log, record, ledger }
}

function open() {
  const world = materialize(valley)
  const events = timeline()
  events.record(world)
  const run = { world, events, steps: [] as (readonly Plan[])[] }
  for (let t = 0; t < 24; t++) commit(run, warmup[t] ?? [])
  return run
}
type Run = { world: World; events: ReturnType<typeof timeline>; steps: (readonly Plan[])[] }
function commit(run: Run, actions: readonly Action[]) {
  const tick = run.world.tick
  if (tick >= maxTicks)
    throw new RangeError("Console tick limit reached. Export the log to continue in the engine.")
  const plans = actions.length ? [{ tick, seat: 0, actions: structuredClone(actions) }] : []
  const next = Effect.runSync(advance(run.world, plans))
  run.events.record(next)
  run.steps.push(plans)
  run.world = next
}

export function createSimulation() {
  let run = open()
  function snapshot(): Snapshot {
    const view = observe(run.world, 0)
    const { history, log } = run.events
    return {
      ...view,
      name: view.sites[0]?.id === "riverbend" ? "Riverbend Valley" : "Imported world",
      seed: run.world.seed,
      ...structuredClone({ history, log }),
    }
  }
  function exportLog() {
    const { initial, tick } = run.world
    return JSON.stringify({ initial, tick, steps: run.steps, version: rulesVersion } satisfies ReplayLog)
  }
  function importLog(json: string, cursor?: ReplayCursor) {
    if (json.length > maxChars) throw new RangeError("Console log exceeds 4 Mi characters")
    const input: unknown = JSON.parse(json)
    if (
      !input ||
      typeof input !== "object" ||
      !("steps" in input) ||
      !Array.isArray(input.steps) ||
      input.steps.length > maxTicks
    )
      throw new RangeError("Expected a replay log of up to 4096 ticks")
    const events = timeline()
    const { world, log } = Effect.runSync(resume(input, cursor, events.record))
    run = { world, steps: [...log.steps], events }
    return snapshot()
  }
  return {
    snapshot,
    exportLog,
    importLog,
    receipts: (p: Plot) => run.events.ledger.read(p),
    step() {
      commit(run, [])
      return snapshot()
    },
    act(action: Action) {
      commit(run, [action])
      return snapshot()
    },
  }
}
