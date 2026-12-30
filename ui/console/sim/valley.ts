import { rulesVersion, type Manifest, type Action } from "../../../src/engine.ts"

export const valley: Manifest = {
  version: 1,
  ruleset: rulesVersion,
  seed: 73,
  setup: {
    water: { initial: 320, capacity: 500, catchment: 2 },
    climate: {
      startDay: 150,
      rainBps: 2200,
      heatBps: 800,
      outageBps: 10,
      episodes: [
        { type: "storm", startTick: 8, durationTicks: 2 },
        { type: "heatwave", startTick: 23, durationTicks: 3 },
        { type: "drySpell", startTick: 36, latestStartTick: 46, durationTicks: 8 },
      ],
    },
    interventions: [{ type: "waterCut", tick: 13, percent: 20 }],
    indices: [
      {
        good: "grain",
        mode: "seeded",
        anchorCents: 200,
        stepTicks: 2,
        cycleBps: [9500, 10500],
        volatilityBps: 700,
      },
    ],
    sites: [
      { id: "riverbend", market: { priceBps: 9600, buys: 15, sells: 30 } },
      { id: "highland", market: { priceBps: 10200, buys: 25, sells: 20 } },
      { id: "port", market: { priceBps: 13000, buys: 42, sells: 12 } },
    ],
    routes: (
      [
        ["riverbend", "highland"],
        ["highland", "port"],
        ["port", "riverbend"],
      ] as const
    ).flatMap(([a, b]) =>
      [
        { from: a, to: b },
        { from: b, to: a },
      ].map((route) => ({ ...route, transitTicks: 4, capacity: 40, baseCents: 50, unitCents: 3 })),
    ),
    firms: [
      {
        cashCents: 1500000,
        depots: [
          {
            site: "riverbend",
            assets: [
              { asset: "field", count: 3 },
              { asset: "mill", count: 1 },
              { asset: "barn", count: 1 },
              { asset: "truck", count: 2 },
              { asset: "chiller", count: 1 },
            ],
            stock: [
              { good: "grain", quantity: 360 },
              { good: "feed", quantity: 180 },
              { good: "fertilizer", quantity: 30 },
            ],
          },
          {
            site: "highland",
            assets: [
              { asset: "glasshouse", count: 1 },
              { asset: "pond", count: 1 },
              { asset: "orchard", count: 1 },
              { asset: "truck", count: 1 },
            ],
            stock: [
              { good: "fruit", quantity: 40 },
              { good: "feed", quantity: 90 },
            ],
          },
          {
            site: "port",
            assets: [
              { asset: "dairy", count: 1 },
              { asset: "chiller", count: 1 },
              { asset: "truck", count: 1 },
            ],
            stock: [
              { good: "milk", quantity: 10 },
              { good: "grain", quantity: 80 },
            ],
          },
        ],
      },
    ],
  },
}

export const warmup: Record<number, Action[]> = {
  0: [
    { type: "start", site: "riverbend", slot: 0, recipe: "cereal" },
    { type: "start", site: "riverbend", slot: 1, recipe: "pulse" },
    { type: "start", site: "riverbend", recipe: "milling" },
    { type: "start", site: "port", recipe: "curing" },
  ],
  1: [
    { type: "start", site: "highland", recipe: "hydroponics" },
    { type: "start", site: "highland", recipe: "fishery" },
  ],
  2: [{ type: "sell", site: "port", good: "grain", quantity: 20, limit: 1 }],
  3: [{ type: "start", site: "riverbend", recipe: "milling" }],
  5: [{ type: "sell", site: "highland", good: "fruit", quantity: 10, limit: 1 }],
  7: [{ type: "start", site: "riverbend", slot: 2, recipe: "cereal" }],
  9: [{ type: "sell", site: "port", good: "cheese", quantity: 2, limit: 1 }],
  12: [{ type: "start", site: "riverbend", recipe: "milling" }],
  16: [{ type: "sell", site: "riverbend", good: "grain", quantity: 9, limit: 1 }],
  18: [{ type: "start", site: "riverbend", recipe: "milking" }],
  21: [
    {
      type: "ship",
      site: "riverbend",
      to: "port",
      good: "flour",
      quantity: 12,
      carrier: 0,
      maxFee: 10000,
    },
  ],
  22: [{ type: "sell", site: "port", good: "grain", quantity: 8, limit: 1 }],
  23: [{ type: "start", site: "riverbend", recipe: "milking" }],
}
