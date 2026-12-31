import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { Effect } from "effect"
import { loadYaml } from "../src/core/yaml.ts"
import { validFleet } from "../src/domain/fleet-audit.ts"
import { decodeManifest } from "../src/domain/setup.ts"
import { advance, materialize, observe, publicCatalog, type Plan } from "../src/engine.ts"
import { readWorld } from "../scripts/definition.ts"
import { nev } from "../scripts/nev.ts"
import { at, firm, quantity } from "../src/domain/world.ts"

await test("World creation fails closed on unknown keys, ambiguous configuration and broken references", () => {
  const text = readFileSync("worlds/estuary.yaml", "utf8")
  const decode = (s: string) => Effect.runSync(loadYaml(s, decodeManifest))
  assert.equal(decode(text).setup.firms.length, 3)
  for (const bad of [
    text + "\nseed: 1",
    text.replace("tariffCents: 12", "trucks: [{tankLitres: 5, fuelLitres: 6}]"),
    text.replace("tariffCents: 12", "trucks: []"),
    text.replace("asset: field, count: 1", "asset: field, count: 1, conditionBps: [0, 1]"),
    text + "\nreward: 1",
    text.replace("from: ridge", "from: atlantis"),
    text.replace("id: junction", "id: ridge"),
    text.replace("remainingTicks: 4", "remainingTicks: 900"),
    text.replace("seed: 73", "seed: &id 73"),
    text.replace("annualInterestBps: 850", "annualInterestBps: -1"),
    text.replace("capacity: 220", "capacity: 10"),
    text.replace("startDay: 215", "startDay: 600"),
  ])
    assert.throws(() => decode(bad))
})

await test("Directed freight preserves separate title and custody, funded proceeds and limited information", () => {
  const start = materialize(readWorld("worlds/estuary.yaml"))
  const view = observe(start, 0)
  assert.deepEqual(view.calendar, { day: 215, quarter: 1, dry: true })
  assert.deepEqual([...new Set(view.bidsAndAsks.map((q) => q.site))], ["port"])
  assert.equal(nev(view).nevCents, null)
  assert.equal(nev(view).fundedProceedsCents, 8000)
  assert(!("initial" in view))
  const offer = {
    type: "ship",
    site: "ridge",
    good: "fruit",
    quantity: 10,
    carrier: 2,
    maxFee: 120,
  } as const
  const plan: Plan = { tick: 0, seat: 0, actions: [offer, { ...offer, to: "port" }] }
  let w = Effect.runSync(advance(start, [plan]))
  assert.equal(w.events.filter((e) => e.kind === "rejected").length, 1)
  assert.equal(w.shipments[0]?.to, "port")
  assert(nev(observe(w, 0)).lines.some((l) => l.holding.kind === "cargo"))
  assert(!nev(observe(w, 2)).lines.some((l) => l.holding.kind === "cargo"))
  assert.equal(firm(w, 2).cash, 17500 + 120 - 160 - 80)
  const altered = structuredClone(w)
  const booking = altered.events.find((e) => e.kind === "booking")
  const freight = altered.events.find((e) => e.kind === "freight")
  assert(booking && freight)
  booking.fee = 119
  assert(!validFleet(altered, start))
  freight.fee = 119
  firm(altered, 0).cash++
  firm(altered, 2).cash--
  assert(!validFleet(altered, start))
  for (let i = 1; i < 5; i++) w = Effect.runSync(advance(w, []))
  assert.equal(firm(w, 0).cash, 7000 - 120 + 8000)
  assert.equal(quantity(at(firm(w, 0), "port"), "fruit"), 0)
})

await test("A peer-only site clears a bilateral match without outside quotes or embedded policies", () => {
  const w = materialize(readWorld("worlds/commons.yaml"))
  assert.deepEqual(observe(w, 0).bidsAndAsks, [])
  const order = { site: "commons", good: "grain", quantity: 10, limit: 135 } as const
  const t = Effect.runSync(
    advance(w, [
      { tick: 0, seat: 0, actions: [{ ...order, type: "sell" }] },
      { tick: 0, seat: 1, actions: [{ ...order, type: "buy" }] },
    ]),
  )
  assert.equal(t.externalCash, 0)
  assert.equal(quantity(at(firm(t, 1), "commons"), "grain"), 10)
  assert.equal(firm(t, 0).receipts[0]?.cents, 1350)
})

await test("The operator cannot charge a cereal shock twice at the same boundary", () => {
  const initial = readWorld("worlds/claim.yaml")
  const minute = 300 * 360
  const passage = { site: "north", arrivalMinute: minute - 1, clearMinute: minute + 1, lossBps: 5000 }
  const hailFronts = [{ id: "overlap", warnings: [], passages: [passage] }]
  const setup = { ...initial.setup, climate: { hailFronts } }
  assert.throws(() => materialize({ ...initial, setup }))
  passage.clearMinute = minute
  assert.equal(materialize({ ...initial, setup }).tick, 0)
})

await test("Only the insured seat sees cover and closures expire on reopening", () => {
  const initial = readWorld("worlds/disruption.yaml")
  const catalog = publicCatalog(initial.setup)
  assert.equal(catalog.waterRules.deliveryBps, 8000)
  assert(!JSON.stringify(catalog).includes("deductibleCents"))
  const step = (w: ReturnType<typeof materialize>) => Effect.runSync(advance(w, []))
  const open = step(materialize(initial))
  assert.equal(observe(open, 0).coldCover?.status, "available")
  assert.equal(observe(open, 1).closures, undefined)
  const outage = step(open)
  assert.equal(observe(outage, 0).coldCover?.status, "receivable")
  assert.equal(observe(outage, 1).coldCover, undefined)
  assert.deepEqual(observe(step(outage), 1).closures, [{ from: "farm", to: "port", reopens: 4 }])
  const restored = step(step(outage))
  assert.equal(observe(restored, 0).coldCover?.status, "settled")
  assert.equal(observe(restored, 1).closures, undefined)
})
