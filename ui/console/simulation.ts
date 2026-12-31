import type { Snapshot } from "../../src/runtime/observation.ts"
export type { Snapshot }
export function plotJob(view: Snapshot, plot: Snapshot["plots"][number]) {
  return view.jobs.find((j) => j.site === plot.site && j.slot === plot.slot && j.asset === plot.asset)
}
