import { draw } from "./kernel.ts"

// Half-open intervals. The ruleset validates all durations and possible starts.
export function inWindow(tick: number, start: number, duration: number) {
  return tick >= start && tick < start + duration
}

interface Window {
  readonly startTick: number
  readonly latestStartTick?: number
  readonly durationTicks: number
  readonly chanceBps?: number
}

// A window has one outcome over its lifetime, even after replay or a late read.
// Callers supply a stable purpose, unique for windows sharing an earliest start.
export function activeWindow(window: Window, seed: number, tick: number, purpose: string) {
  const { startTick, durationTicks, latestStartTick = startTick, chanceBps = 10000 } = window
  if (tick < startTick || tick >= latestStartTick + durationTicks) return false
  const key = { seed, tick: startTick }
  if (draw(key, purpose + "/occurrence") >= chanceBps / 10000) return false
  const offset = Math.floor(draw(key, purpose + "/onset") * (latestStartTick - startTick + 1))
  return inWindow(tick, startTick + offset, durationTicks)
}
