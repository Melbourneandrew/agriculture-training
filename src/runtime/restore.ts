import { Effect, Result } from "effect"
import { resume, type World } from "../engine.ts"
import type { WorldStore } from "./storage.ts"

export const maxLogBytes = 1024 * 1024
export const maxTicks = 1024
const maxHistoryBytes = 8 * maxLogBytes
const encode = new TextEncoder()

// Build history before the transaction. A rejected suffix cannot leave a partially
// restored district. Reconstruct private receipts from the rules, never from JSON.
export function reconstruct(input: unknown, cursor: unknown) {
  const frames: string[] = []
  let bytes = 0
  function capture(world: World) {
    if (bytes > maxHistoryBytes) return
    if (world.tick !== frames.length) throw new Error("Discontinuous replay")
    const events = JSON.stringify(world.events)
    bytes += encode.encode(events).length
    frames.push(events)
  }
  const result = Effect.runSync(Effect.result(resume(input, cursor, capture)))
  if (Result.isFailure(result)) return undefined
  const { world, log } = result.success
  if (bytes > maxHistoryBytes || frames.length !== world.tick + 1 || log.steps.length !== world.tick)
    return undefined
  return { world, frames, steps: log.steps }
}

// Capture one committed boundary before fetching any pages. The source can keep
// advancing. Its uncommitted plans and credentials never enter the child.
export async function prefix(source: DurableObjectStub<WorldStore>, through?: number) {
  const header = await source.logHeader()
  if (!header.ok) return { ok: false, status: 404 } as const
  const tick = through ?? header.tick
  if (tick > header.tick) return { ok: false, status: 400 } as const
  if (tick > maxTicks) return { ok: false, status: 413 } as const
  const steps: unknown[] = []
  let bytes = encode.encode(JSON.stringify(header)).length
  for (let start = 0; start < tick; start += 128) {
    const batch = await source.committedPlans(start, Math.min(start + 128, tick))
    bytes += encode.encode(JSON.stringify(batch)).length
    if (bytes > maxLogBytes) return { ok: false, status: 413 } as const
    steps.push(...batch)
  }
  return { ok: true, log: { ...header, tick, steps } } as const
}
