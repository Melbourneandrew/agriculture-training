import type { Job } from "../world.ts"
import { ref, issue } from "./records.ts"
import type { Monitor, Office } from "./types.ts"

export function calibrated(m: Monitor) {
  return (
    Math.abs(Math.round((11000 * m.lowBps) / 10000) - 10000) <= 300 &&
    Math.abs(Math.round((18000 * m.highBps) / 10000) - 20000) <= 600
  )
}

interface Sample {
  load: number
  grams: number
  tagged: boolean
  corrected: boolean
}
interface Recorder {
  buffer: Sample[]
  sent: Sample[]
}
function transmit(op: string, s: Sample | undefined, r: Recorder, capacity: number, load: number) {
  if (op === "store" && s && r.buffer.length < capacity) r.buffer.push({ ...s })
  if (op === "send" && load === 2) r.sent.push(...r.buffer.splice(0))
}
function record(m: Monitor, r: Recorder, load: number, kg: number) {
  const raw = kg * (load === 1 ? 1100 : 900)
  const gain = load === 1 ? m.lowBps : m.highBps
  let s: Sample | undefined
  for (const op of m.program.split(" ")) {
    switch (op) {
      case "read":
        s = { load, grams: raw, tagged: false, corrected: false }
        break
      case "correct":
        if (s) {
          s.grams = Math.round((raw * gain) / 10000)
          s.corrected = true
        }
        break
      case "tag":
        if (s) s.tagged = true
        break
      default:
        transmit(op, s, r, m.buffer, load)
    }
  }
}
export function runMonitor(o: Office, job: Job, tick: number, first: number, second: number) {
  const m = o.device
  if (!m || m.site !== job.site || m.slot !== job.slot) return false
  if (o.documents.some((d) => d.id === ref(o, "monitor"))) return false
  const r: Recorder = { buffer: [], sent: [] }
  record(m, r, 1, first)
  record(m, r, 2, second)
  const valid =
    calibrated(m) &&
    r.sent.length === 2 &&
    r.sent.every((s, i) => s.load === i + 1 && s.tagged && s.corrected)
  const rows = r.sent.map((s) =>
    [
      s.load,
      s.grams,
      s.tagged ? m.site + "/" + String(m.slot) : "missing",
      s.corrected ? "adjusted" : "raw",
    ].join(" | "),
  )
  issue(
    o,
    tick,
    "monitor",
    "Harvest monitor export",
    "Field logger",
    [
      `Cereal job ${String(job.id)} · ${m.site} / ${String(m.slot)} · ${valid ? "Accepted" : "Incomplete or out of calibration"}`,
      "| Load | Grams | Field | Mode |\n|---|---:|---|---|\n" +
        rows.map((x) => "| " + x + " |").join("\n"),
      `Firmware: ${m.program}. Buffer remaining: ${String(r.buffer.length)}.`,
    ].join("\n\n"),
  )
  return valid
}
