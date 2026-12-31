import { closeSync, openSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs"
import { Effect } from "effect"
import { actionFrame, resume, type ReplayCursor } from "../src/engine.ts"

const limit = 64 * 1024 * 1024
function path(input: string | undefined) {
  if (!input) throw new Error("Missing file path")
  return input
}
export function readLog(input: string | undefined): unknown {
  const file = path(input)
  const info = statSync(file)
  if (!info.isFile() || info.size > limit)
    throw new RangeError("Expected a regular replay file up to 64 MiB")
  try {
    return JSON.parse(readFileSync(file, "utf8")) as unknown
  } catch {
    throw new Error("Invalid replay JSON")
  }
}
export function position(raw: string | undefined): ReplayCursor | undefined {
  if (raw === undefined) return undefined
  if (!/^\d{1,10}(:\d{1,2}:\d{1,2})?$/u.test(raw)) throw new Error("Expected TICK or TICK:SEAT:INDEX")
  const [tick = 0, seat, index] = raw.split(":").map(Number)
  return seat === undefined || index === undefined ? { tick } : { tick, seat, index }
}

function privateOutput(target: string | undefined, write: (emit: (record: unknown) => void) => void) {
  const file = path(target)
  const fd = openSync(file, "wx", 0o600)
  try {
    write((record) => {
      writeFileSync(fd, JSON.stringify(record) + "\n")
    })
  } catch (error) {
    unlinkSync(file)
    throw error
  } finally {
    closeSync(fd)
  }
}
export function journal(input: string | undefined, output: string | undefined) {
  const data = readLog(input)
  privateOutput(output, (emit) => {
    Effect.runSync(
      resume(data, undefined, (world, plans) => {
        const frame = actionFrame(world, plans)
        if (!world.tick) emit({ kind: "initial", version: world.version, initial: world.initial })
        else {
          for (const action of frame.actions) emit({ kind: "action", ...action })
          emit({
            kind: "commit",
            tick: frame.committedTick,
            submittedSeats: frame.submittedSeats,
            events: frame.events,
          })
        }
      }),
    )
  })
}

export function prefix(
  input: string | undefined,
  output: string | undefined,
  point: string | undefined,
) {
  const cursor = position(point)
  if (!cursor) throw new Error("Provide a branch cursor")
  const { log } = Effect.runSync(resume(readLog(input), cursor))
  privateOutput(output, (emit) => {
    emit(log)
  })
}

export async function download(url: URL, key: string, target: string | undefined) {
  const file = path(target)
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + key },
    redirect: "error",
    signal: AbortSignal.timeout(120000),
  })
  if (!response.ok || !response.body) throw new Error("Export failed, HTTP " + String(response.status))
  const fd = openSync(file, "wx", 0o600)
  const reader = response.body.getReader()
  let bytes = 0
  try {
    for (let n = 0; n < 1000000; n++) {
      const chunk = await reader.read()
      if (chunk.done) return
      bytes += chunk.value.length
      if (bytes > 1024 ** 3) break
      writeFileSync(fd, chunk.value)
    }
    throw new Error("Export exceeds transfer limits")
  } catch (error) {
    unlinkSync(file)
    throw error
  } finally {
    closeSync(fd)
    await reader.cancel()
  }
}
