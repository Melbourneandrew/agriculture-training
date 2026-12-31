// Fixed transcript for the claim.yaml fixture. Production clients read the issued records.
import type { Action } from "../src/engine.ts"

type Form = Extract<Action, { type: "office" }>["form"]
export const plant = { type: "start", site: "north", slot: 0, recipe: "cereal" } as const
export type Route = "logger" | "inspection" | "missed"
export function forms(route: Route) {
  const inspect = route === "inspection"
  const schedule = new Map<number, Form>([
    [0, { page: "enrollment", site: "north", slot: 0, terms: "s0-terms", premiumCents: 900 }],
    [
      1,
      {
        page: "monitor",
        site: "north",
        slot: 0,
        lowBps: 9091,
        highBps: 11111,
        buffer: inspect ? 1 : 2,
        program: "read correct tag store send",
      },
    ],
    [9, { page: "planting", policy: "s0-policy", job: 1, plantedTick: 8 }],
  ])
  if (route === "missed") return schedule
  schedule.set(300, { page: "notice", policy: "s0-policy", damage: "s0-damage" })
  schedule.set(456, { page: "tickets", ticket: "s0-scale-1", job: 1, loadKg: 40 })
  if (inspect) schedule.set(457, { page: "inspection", notice: "s0-notice", feeCents: 350 })
  schedule.set(inspect ? 459 : 457, {
    page: "claim",
    notice: "s0-notice",
    ticket: "s0-scale-2",
    bin: "s0-bin",
    evidence: inspect ? "s0-inspection" : "s0-monitor",
    productionKg: 70,
  })
  return schedule
}
