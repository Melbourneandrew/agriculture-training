import type { Plan } from "../src/engine.ts"

const mill = { type: "start", site: "mill", recipe: "milling" } as const
const service = { type: "service", site: "mill", asset: "mill", slot: 0 } as const
const back = { type: "reposition", site: "town", to: "mill", truck: 1 } as const
export const trace: Plan["actions"][] = [
  [mill, service, mill],
  [mill, service],
  [],
  [
    {
      type: "ship",
      site: "mill",
      to: "town",
      carrier: 0,
      truck: 1,
      maxFee: 0,
      good: "flour",
      quantity: 8,
    },
  ],
  [],
  [
    back,
    { type: "refuel", site: "town", truck: 1, litres: 21 },
    { type: "repair", site: "town", truck: 1 },
    back,
  ],
  [],
]
