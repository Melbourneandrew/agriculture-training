import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import {
  advance,
  classic,
  materialize,
  observe,
  replay,
  type Action,
  type Plan,
  type World,
} from "../src/engine.ts"
import { verifyWater } from "../src/domain/hydrology.ts"

const base = classic(8160, 2)
const setup = {
  ...base.setup,
  climate: { rainBps: 0, heatBps: 0, outageBps: 0, dryDays: 365 },
  firms: ["valley", "city"].map((site) => ({
    cashCents: 100000,
    depots: [{ site, assets: [{ asset: "field" as const, count: 1 }] }],
  })),
}
function start(water: number): Plan[] {
  return ["valley", "city"].map((site, seat) => ({
    tick: 0,
    seat,
    actions: [{ type: "start", site, recipe: "cereal", water }],
  }))
}
function step(world: World, plans: Plan[] = []) {
  return Effect.runSync(advance(world, plans))
}

await test("A warning can miss a site. A short hail passage spanning a tick boundary injures only once", () => {
  const initial = {
    ...base,
    setup: {
      ...setup,
      climate: {
        ...setup.climate,
        hailFronts: [
          {
            id: "west",
            warnings: [{ issuedMinute: 350, expiresMinute: 780, sites: ["city"] }],
            passages: [
              { site: "valley", arrivalMinute: 718, clearMinute: 724, lossBps: 2400 },
              { site: "city", arrivalMinute: 740, clearMinute: 745, lossBps: 0 },
            ],
          },
        ],
      },
    },
  }
  const plans = start(0)
  assert.deepEqual(observe(materialize(initial), 0), observe(materialize({ ...base, setup }), 0))
  const warning = step(materialize(initial), plans)
  const forecast = observe(warning, 0).hail
  assert.deepEqual(forecast?.warnings[0]?.sites, ["city"])
  assert(!JSON.stringify(forecast).includes("valley"))
  const impacted = step(warning)
  assert.deepEqual(observe(impacted, 1).hail?.active, [
    { site: "valley", front: "west", arrivalMinute: 718 },
  ])
  assert(!observe(impacted, 1).events.some((e) => e.kind === "cropHail"))
  const cleared = step(impacted)
  assert.deepEqual(
    cleared.events.filter((e) => e.kind.startsWith("hail")).map((e) => e.minute),
    [724, 740, 745],
  )
  assert.equal(cleared.jobs.find((j) => j.owner === 0)?.hailLossBps, 2400)
  assert.equal(cleared.jobs.find((j) => j.owner === 1)?.hailLossBps, undefined)
  assert.deepEqual(
    Effect.runSync(replay({ version: base.ruleset, initial, tick: 3, steps: [plans, [], []] })),
    cleared,
  )
})

function dryRun(basis: "remaining" | "grant") {
  const rights = {
    seasonTicks: 2,
    allowances: [40, 30],
    curtailments: [{ announcedTick: 0, effectiveTick: 1, cutBps: 5000, basis }],
  }
  const water = {
    initial: 100,
    capacity: 100,
    catchment: 0,
    deliveryBps: 8000,
    rights,
    infiltrationLimit: 3,
    routeRainRunoff: true,
    pulses: [{ tick: 0, basinUnits: 10, plotUnits: 8 }],
  }
  const opened = materialize({ ...base, seed: 8163, setup: { ...setup, water } })
  const planted = step(opened, start(20))
  const job = planted.jobs.find((j) => j.owner === 0)
  assert(job)
  const pump: Action = { type: "irrigate", job: job.id, quantity: 10 }
  const result = step(planted, [{ seat: 0, tick: 1, actions: [pump, pump] }])
  return { opened, planted, result }
}

await test("Only infiltrated rain enters the root zone. Rights debit gross withdrawals independently of physical storage", () => {
  const { opened, planted, result } = dryRun("remaining")
  const b = planted.waterBudget
  assert.equal(b.overflow, 10)
  assert.equal(b.fieldRain, 16)
  assert.equal(b.rainRunoff, 10)
  assert.equal(b.conveyanceLoss, 8)
  assert.equal(planted.water, 70)
  assert(!verifyWater(opened, { ...planted, waterBudget: { ...b, routed: 9 } }))
  assert.equal(observe(planted, 0).waterRights?.notices.length, 1)
  assert.equal(result.water, 60)
  assert(!observe(result, 1).events.some((e) => e.kind === "waterDebit"))
  assert.equal(observe(result, 1).waterRights?.remaining, 5)
  assert(!("runoffCarry" in observe(result, 1)))
  assert.equal(result.firms[0]?.cash, (planted.firms[0]?.cash ?? 0) - 150)
  assert.equal(result.events.filter((e) => e.kind === "rejected").length, 1)
  assert.deepEqual(result.rights, [
    { grant: 40, used: 30, cancelled: 10, remaining: 0 },
    { grant: 30, used: 20, cancelled: 5, remaining: 5 },
  ])
  const revised = dryRun("grant").result
  assert.equal(revised.water, 70)
  assert.equal(revised.rights?.[0]?.remaining, 0)
  const renewed = step(result)
  assert.equal(renewed.rights?.[0]?.remaining, 40)
  assert.equal(renewed.water, result.water)
})

await test("Overlapping fronts damage crops in published arrival order independent of YAML order", () => {
  const front = (id: string, arrivalMinute: number, lossBps: number) => ({
    id,
    warnings: [{ issuedMinute: 0, expiresMinute: 700, sites: ["valley"] }],
    passages: [{ site: "valley", arrivalMinute, clearMinute: 500, lossBps }],
  })
  const fronts = [front("z", 1, 3), front("a", 10, 5000), front("b", 10, 5000)]
  const run = (hailFronts: typeof fronts) =>
    step(
      materialize({ ...base, setup: { ...setup, climate: { ...setup.climate, hailFronts } } }),
      start(0),
    )
  const chronological = run(fronts)
  const reordered = run(fronts.toReversed())
  const observation = observe(chronological, 0)
  assert.deepEqual(observe(reordered, 0), observation)
  assert.deepEqual(
    observation.hail?.active.map((e) => e.front),
    ["z", "a", "b"],
  )
  for (const w of [chronological, reordered])
    assert.equal(w.jobs.find((j) => j.owner === 0)?.hailLossBps, 7500)
})

await test("Runoff credits the basin as soon as five rainy intervals deliver six units", () => {
  const climate = { ...setup.climate, rainBps: 10000 }
  const water = { initial: 0, capacity: 100, catchment: 0, infiltrationLimit: 0, routeRainRunoff: true }
  let w = materialize({ ...base, setup: { ...setup, climate, water } })
  // Two fields each shed 0.6 per interval. No other water enters the basin.
  for (const expected of [1, 2, 3, 4, 6]) {
    w = step(w)
    assert.equal(w.water, expected)
  }
  assert.equal(w.runoffCarry, 0)
})
