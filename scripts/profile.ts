// Synthetic local experiment. Report timings, never impose timing thresholds in CI.
import { deepStrictEqual } from "node:assert"
import { Effect } from "effect"
import {
  advance,
  classic,
  materialize,
  observe,
  replay,
  type Manifest,
  type Plan,
} from "../src/engine.ts"

const encoder = new TextEncoder()
const bytes = (data: string) => encoder.encode(data).length
const ticks = 256
const warmup = 56

function scenario(seats: number, sites: number, settlement?: number): Manifest {
  const original = classic(73, seats)
  const more = Array.from({ length: sites - 2 }, (_, i) => ({ id: "farm-" + String(i + 2) }))
  const basic = { ...original.setup, sites: [...original.setup.sites, ...more] }
  if (settlement === undefined) return { ...original, setup: basic }
  const setup = {
    ...basic,
    finance: { settlementTicks: settlement },
    sites: basic.sites.map((s) =>
      s.id === "valley" ? { id: s.id, market: { priceBps: 9600, buys: 100, sells: 0 } } : s,
    ),
    firms: basic.firms.map((f) => ({
      ...f,
      depots: [{ site: "valley", stock: [{ good: "grain" as const, quantity: ticks }] }],
    })),
  }
  return { ...original, setup }
}

function summarize(samples: number[]) {
  const sorted = samples.slice(warmup).sort((a, b) => a - b)
  const quantile = (p: number) => Number(sorted[Math.ceil(p * sorted.length) - 1]?.toFixed(3))
  return { p50: quantile(0.5), p95: quantile(0.95) }
}

function profile(seats: number, sites: number, settlement?: number) {
  const initial = scenario(seats, sites, settlement)
  let world = materialize(initial)
  const steps: Plan[][] = []
  const elapsed: number[] = []
  const snapshots: number[] = []
  let snapshot = ""
  let frameBytes = 0
  for (let tick = 0; tick < ticks; tick++) {
    const plans: Plan[] =
      settlement === undefined
        ? []
        : world.firms.map(({ seat }) => ({
            tick,
            seat,
            actions: [{ type: "sell", site: "valley", good: "grain", quantity: 1, limit: 1 }],
          }))
    steps.push(plans)
    const started = performance.now()
    world = Effect.runSync(advance(world, plans))
    const done = performance.now()
    snapshot = JSON.stringify(world)
    snapshots.push(performance.now() - done)
    elapsed.push(done - started)
    frameBytes += bytes(JSON.stringify(world.events))
  }
  const log = JSON.stringify({ version: world.version, initial, tick: ticks, steps })
  const begin = performance.now()
  const restored = Effect.runSync(replay(JSON.parse(log) as unknown))
  const replayMs = Math.round(performance.now() - begin)
  deepStrictEqual(restored, world)
  console.log(
    JSON.stringify({
      node: process.version,
      version: world.version,
      seats,
      sites,
      settlement,
      ticks,
      stepMs: summarize(elapsed),
      stringifyMs: summarize(snapshots),
      replayMs,
      snapshotBytes: bytes(snapshot),
      frameBytes,
      logBytes: bytes(log),
      viewBytes: bytes(JSON.stringify(observe(world, 0))),
      claims: world.firms.reduce((n, f) => n + f.receipts.length, 0),
    }),
  )
}

profile(1, 2)
profile(12, 2)
profile(12, 32)
profile(12, 2, 2)
profile(12, 2, 1460)
