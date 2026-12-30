import { Effect } from "effect"
import {
  advance,
  materialize,
  observe,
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
type Command = { id: string; label: string; action: Action }
export type Snapshot = View & {
  seed: number
  name: string
  history: Point[]
  log: Entry[]
  actions: Command[]
}

function commands(view: View): Command[] {
  const options: Command[] = []
  const site = view.sites[0]?.id
  if (!site) return options
  const route = view.routes.find((r) => r.from === site)
  const field = view.plots.find((p) => p.asset === "field")
  const job = view.jobs.find((j) => j.recipe === "pulse" || j.recipe === "cereal")
  const depot = view.firm.depots[site]
  if (field)
    options.push({
      id: "sample",
      label: "Sample soil",
      action: { type: "sample_soil", site: field.site, asset: "field", slot: field.slot },
    })
  if (job)
    options.push({
      id: "irrigate",
      label: "Irrigate crop",
      action: { type: "irrigate", job: job.id, quantity: 3 },
    })
  return options.concat(depotCommands(site, route?.to, depot))
}

function depotCommands(
  site: string,
  to: string | undefined,
  depot: View["firm"]["depots"][string] | undefined,
): Command[] {
  const options: Command[] = []
  if (depot?.assets.mill)
    options.push({ id: "mill", label: "Mill grain", action: { type: "start", site, recipe: "milling" } })
  if (depot?.assets.chiller)
    options.push({
      id: "cool",
      label: depot.cooling ? "Stop cooling" : "Start cooling",
      action: { type: "cool", site, enabled: !depot.cooling },
    })
  if (to)
    options.push({
      id: "ship",
      label: "Ship 10 grain",
      action: {
        type: "ship",
        site,
        to,
        good: "grain",
        quantity: 10,
        carrier: 0,
        maxFee: 10000,
      },
    })
  options.push({
    id: "sell",
    label: "Sell 10 grain",
    action: { type: "sell", site, good: "grain", quantity: 10, limit: 1 },
  })
  return options
}

function timeline() {
  const history: Point[] = []
  const log: Entry[] = []
  let revenue = 0
  function record(world: World) {
    const view = observe(world, 0)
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
  return { history, log, record }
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
      actions: commands(view),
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
    reset() {
      run = open()
      return snapshot()
    },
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
