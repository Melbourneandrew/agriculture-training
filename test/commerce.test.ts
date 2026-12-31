import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import {
  advance,
  materialize,
  observe,
  replay,
  rulesVersion,
  type Action,
  type Plan,
  type World,
} from "../src/engine.ts"
import { verifyFinance } from "../src/domain/finance.ts"
import { decodeManifest } from "../src/domain/setup.ts"

const cover = {
  seat: 0,
  site: "farm",
  unitCents: 100,
  deductibleCents: 150,
  limitCents: 1200,
  settlementTicks: 2,
}
const coldChain = {
  good: "milk",
  coldDeciC: 40,
  ambientDeciC: 160,
  responseBps: 5000,
  rejectDeciCHours: 180,
  cover,
}
const road = {
  from: "farm",
  to: "port",
  distanceKm: 100,
  transitTicks: 3,
  capacity: 10,
  baseCents: 100,
  unitCents: 5,
}
const washout = {
  from: "farm",
  to: "port",
  tick: 1,
  closedTicks: 3,
  detour: { extraTicks: 1, extraKm: 20 },
}
function setup({ fuelLitres = 36, buys = 10, outage = true, reject = 180, milk = 10 } = {}) {
  const market = {
    priceBps: 10000,
    buys,
    sells: 0,
    goods: ["grain"],
    books: [{ good: "grain", depthNoiseBps: 0, recoveryBps: 5000 }],
  }
  const depot = {
    site: "farm",
    cooling: true,
    trucks: [{ fuelLitres }],
    assets: [
      { asset: "chiller", count: 1 },
      { asset: "truck", count: 1 },
    ],
    stock: [
      { good: "milk", quantity: milk },
      { good: "grain", quantity: 20 },
    ],
  }
  const initial = {
    version: 1,
    ruleset: rulesVersion,
    seed: 8106,
    setup: {
      water: { initial: 0, capacity: 0 },
      climate: { roadDelayBps: 0, heatBps: 0, outageBps: 0 },
      interventions: outage ? [{ type: "outage", tick: 1, duration: 1 }] : [],
      commerce: {
        washouts: [washout],
        coldChain: { ...coldChain, rejectDeciCHours: reject },
        saturationBpsAtCapacity: 1000,
      },
      sites: [{ id: "farm", market }, { id: "port" }],
      routes: [road],
      indices: [{ good: "grain", mode: "fixed", anchorCents: 200 }],
      firms: [{ cashCents: 50000, depots: [depot] }],
    },
  }
  return materialize(Effect.runSync(decodeManifest(initial)))
}
const send: Plan = {
  tick: 0,
  seat: 0,
  actions: [
    { type: "ship", site: "farm", to: "port", good: "grain", quantity: 4, carrier: 0, maxFee: 0 },
    { type: "sell", site: "farm", good: "grain", quantity: 16, limit: 184 },
  ],
}
function step(w: World) {
  return Effect.runSync(advance(w, w.tick ? [] : [send]))
}

function truck(w: World) {
  const t = w.trucks[0]
  assert(t)
  return t
}
function milkDose(w: World) {
  return w.firms[0]?.depots.farm?.stock.find((l) => l.good === "milk")?.thermal?.doseDeciCHours
}
function deliveredLot(w: World) {
  const l = w.firms[0]?.depots.port?.stock[0]
  assert(l)
  return l
}
await test("A detour preserves loaded kilometres and custody, but a litre short forces a wait", () => {
  const loaded = step(setup())
  assert.equal(truck(loaded).odometerKm, 33)
  const diverted = step(loaded)
  assert.equal(truck(diverted).trip?.change?.completedKm, 33)
  assert.equal(diverted.shipments[0]?.due, 4)
  const arrival = step(step(diverted))
  assert.equal(truck(arrival).odometerKm, 120)
  assert.equal(truck(arrival).fuelLitres, 0)
  assert.equal(deliveredLot(arrival).quantity, 4)
  const held = step(step(setup({ fuelLitres: 35 })))
  assert.equal(held.shipments[0]?.due, 6)
  const waiting = step(step(held))
  assert.equal(truck(waiting).odometerKm, 33)
  assert.equal(waiting.shipments[0]?.cargo[0]?.remaining, deliveredLot(arrival).remaining)
  const delivered = step(step(waiting))
  assert.equal(truck(delivered).odometerKm, 100)
  assert.equal(truck(delivered).fuelLitres, 5)
  assert.deepEqual(
    Effect.runSync(
      replay({
        initial: delivered.initial,
        version: rulesVersion,
        tick: 6,
        steps: [[send], [], [], [], [], []],
      }),
    ),
    delivered,
  )
})

await test("Only avoidable thermal spoilage creates a single capped, deferred claim", () => {
  const before = step(setup())
  const loss = step(before)
  assert.equal(step(step(setup({ outage: false }))).coldCase, undefined)
  const spared = step(step(setup({ reject: 500 })))
  assert.equal(spared.coldCase, undefined)
  assert.equal(milkDose(spared), 180)
  assert.equal(milkDose(step(spared)), 450)
  assert(loss.coldCase)
  assert.equal(loss.coldCase.cents, 850)
  assert.equal(loss.coldCase.due, 4)
  assert.equal(loss.coldCase.settled, false)
  const paid = step(step(loss))
  assert.equal(paid.coldCase?.settled, true)
  assert.equal(paid.firms[0]?.cash, (loss.firms[0]?.cash ?? 0) - 130 + 850)
  const forged = structuredClone(loss)
  const award = forged.events.find((e) => e.kind === "coldAward")
  const f = forged.firms[0]
  assert(f && award)
  forged.events.push(award)
  f.receipts.push({ due: 4, cents: 850 })
  forged.externalCash -= 850
  assert(!verifyFinance(before, forged))
  assert.equal(step(step(setup({ milk: 40 }))).coldCase?.cents, 1200)
})

await test("Only outside fills depress the next quote in proportion to realized depth", () => {
  const small = step(setup())
  const large = step(setup({ buys: 32 }))
  assert.equal(small.pressure["farm/grain"], -1000)
  assert.equal(large.pressure["farm/grain"], -500)
  assert.equal(small.firms[0]?.depots.farm?.stock.find((l) => l.good === "grain")?.quantity, 6)
  assert.equal(observe(small, 0).bidsAndAsks[0]?.bid, 165)
  assert.deepEqual(observe(small, 0).indices, observe(large, 0).indices)
  assert.equal(step(small).pressure["farm/grain"], -500)
})

await test("An outage covers only milk the firm could afford to chill across all sites", () => {
  const initial = setup().initial
  function run(cashCents: number, outage: boolean) {
    const depots = ["farm", "port"].map((site) => ({
      site,
      assets: [{ asset: "chiller", count: 1 }],
      stock: [{ good: "milk", quantity: 10 }],
      cooling: true,
    }))
    const spec = {
      ...initial,
      setup: {
        ...initial.setup,
        commerce: { coldChain: { ...coldChain, cover: { ...cover, site: "port" } } },
        interventions: outage ? [{ type: "outage", tick: 0, duration: 1 }] : [],
        firms: [{ cashCents, depots }],
      },
    }
    return Effect.runSync(advance(materialize(Effect.runSync(decodeManifest(spec))), []))
  }
  assert.equal(run(65, false).firms[0]?.depots.port?.stock.length, 0)
  assert.equal(run(65, true).coldCase, undefined)
  assert.equal(run(130, false).firms[0]?.depots.port?.stock.length, 1)
  const covered = run(130, true)
  assert.equal(covered.coldCase?.cents, 850)
  assert.equal(covered.firms[0]?.cash, 130)
})

await test("Slow warming persists through split loads, freight and replay", () => {
  const base = setup().initial
  const initial = Effect.runSync(
    decodeManifest({
      ...base,
      seed: 8171,
      setup: {
        ...base.setup,
        climate: { heatBps: 0, outageBps: 0, roadDelayBps: 0 },
        commerce: {
          coldChain: {
            good: "grain",
            coldDeciC: 40,
            ambientDeciC: 160,
            responseBps: 1,
            rejectDeciCHours: 180,
          },
        },
      },
    }),
  )
  let w = materialize(initial)
  const steps: Plan[][] = []
  while (w.tick < 71) {
    const actions: Action[] = []
    if (w.tick === 0) actions.push({ type: "cool", site: "farm", enabled: false })
    if (w.tick === 35)
      actions.push({
        type: "ship",
        site: "farm",
        to: "port",
        good: "grain",
        quantity: 4,
        carrier: 0,
        maxFee: 0,
      })
    const plans = actions.length ? [{ seat: 0, tick: w.tick, actions }] : []
    steps.push(plans)
    w = Effect.runSync(advance(w, plans))
  }
  // Independent geometric series with trapezoidal endpoints, in tenths °C·h.
  const dose = (n: number) => 720 * (n - ((1 + 0.9999) * (1 - 0.9999 ** n)) / (2 * 0.0001))
  assert(dose(70) < 180 && dose(71) >= 180)
  const spoiled = w.events.filter((e) => e.cause === "temperature")
  assert.deepEqual(
    spoiled.map((e) => [e.place, e.quantity]),
    [
      ["farm", 16],
      ["port", 4],
    ],
  )
  assert.deepEqual(Effect.runSync(replay({ initial, version: rulesVersion, tick: w.tick, steps })), w)
})
