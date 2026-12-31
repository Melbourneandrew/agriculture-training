import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { readWorld } from "../scripts/definition.ts"
import { forms, plant, type Route } from "../scripts/office-plan.ts"
import {
  advance,
  materialize,
  officeScreen,
  officeDocument,
  visibleEvents,
  type World,
  type Action,
} from "../src/engine.ts"

const spec = readWorld("worlds/claim.yaml")
type Form = Extract<Action, { type: "office" }>["form"]
function step(w: World, form?: Form, extras: Action[] = []) {
  const screen = officeScreen(w, 0, "desk", false)
  assert(screen)
  const actions: Action[] = form
    ? [{ type: "office", signed: true, revision: screen.revision, form }, ...extras]
    : extras
  return Effect.runSync(advance(w, actions.length ? [{ tick: w.tick, seat: 0, actions }] : []))
}
function run(route: Route, end: number) {
  const plan = forms(route)
  let w = materialize(spec)
  while (w.tick < end) w = step(w, plan.get(w.tick), w.tick === 8 ? [plant] : [])
  return w
}

await test("A failed export cannot corroborate a claim. Inspection recovers it once without duplicating grain or cash", () => {
  const w = run("inspection", 457)
  const claim = forms("logger").get(457)
  assert(claim?.page === "claim")
  assert.match(officeDocument(w, 0, "s0-monitor") ?? "", /Incomplete/)
  const failed = step(w, claim)
  assert.match(officeScreen(failed, 0, "desk", false)?.feedback ?? "", /verified monitor/)
  const booked = step(w, forms("inspection").get(457))
  const inspected = { ...claim, evidence: "s0-inspection" }
  const ready = step(booked, inspected)
  assert.equal(ready.firms[0]?.receipts.length, 0)
  assert.match(officeDocument(ready, 0, "s0-inspection") ?? "", /70 kg/)
  assert(!visibleEvents(ready.events, 1).some((e) => e.kind === "officeDocument"))
  const falseWeight = step(ready, { ...inspected, productionKg: 40 })
  assert.match(officeScreen(falseWeight, 0, "desk", false)?.feedback ?? "", /Reconcile/)
  checkPayment(ready, inspected)
})
function checkPayment(ready: World, inspected: Form) {
  const approved = step(ready, inspected)
  assert.deepEqual(approved.firms[0]?.receipts, [{ due: 462, cents: 5400 }])
  assert.equal(approved.firms[0].cash, 9750)
  const paid = step(step(approved, inspected))
  assert.equal(paid.firms[0]?.cash, 15150)
  assert.equal(paid.firms[0].receipts.length, 0)
  assert.equal(paid.firms[0].depots.north?.stock[0]?.originJob, 1)
  assert.equal(officeScreen(paid, 0, "desk", false)?.status, "paid")
}

await test("The notice deadline is inclusive and independent of planting, harvest and record retention", () => {
  const w = run("missed", 304)
  const notice = forms("logger").get(300)
  const timely = step(w, notice)
  assert.equal(officeScreen(timely, 0, "desk", false)?.status, "notice received")
  let late = step(step(w), notice)
  while (late.tick < 456) late = step(late)
  assert.equal(officeScreen(late, 0, "desk", false)?.status, "lapsed")
  assert.match(officeDocument(late, 0, "s0-monitor") ?? "", /Accepted/)
  assert.equal(late.firms[0]?.cash, 10100)
})

await test("A bad nested site returns a filing error, and binding and planting in one plan leaves the field available", () => {
  const monitor = forms("logger").get(1)
  assert(monitor?.page === "monitor")
  const w = step(materialize(spec), { ...monitor, site: "constructor" })
  assert.match(officeScreen(w, 0, "desk", false)?.feedback ?? "", /Unknown field/)
  const bound = step(w, forms("logger").get(0), [plant])
  assert.equal(bound.jobs.length, 0)
  assert.equal(step(bound, undefined, [plant]).jobs.length, 1)
})
