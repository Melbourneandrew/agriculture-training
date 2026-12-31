// Board #628, #630 and #632. Drive the same signed forms an MCP client sees.
import assert from "node:assert/strict"
import { readdirSync } from "node:fs"
import { Effect } from "effect"
import {
  advance,
  materialize,
  observe,
  officeScreen,
  officeDocument,
  prepareForm,
  resume,
  type Plan,
  type World,
} from "../src/engine.ts"
import { readWorld } from "./definition.ts"

const directory = "worlds/incidents"
function submit(w: World, app: string, page: string, fields: Record<string, string | number>) {
  const screen = officeScreen(w, 0, page, false, app)
  assert(screen, `${app}/${page} unavailable`)
  const doc = screen.documents[0]
  assert(doc && officeDocument(w, 0, doc.id, app))
  return Effect.runSync(
    prepareForm(w.initial.setup, 0, {
      tick: w.tick,
      app,
      revision: screen.revision,
      signed: true,
      form: { page, ...fields },
    }),
  )
}

type Policy = "monitor" | "inspect" | "no backup" | "passive"
function decide(w: World, policy: Policy) {
  if (policy === "passive") return
  switch (w.tick) {
    case 0:
      return policy === "inspect" ? undefined : submit(w, "monitoring", "subscribe", { maxCents: 120 })
    case 1:
      return policy === "inspect" ? undefined : submit(w, "monitoring", "arm", { thresholdDeciC: 80 })
    case 2:
      return submit(w, "dispatch", "shipment", {
        site: "dairy",
        to: "port",
        carrier: 0,
        good: "milk",
        quantity: 4,
        maxFee: 0,
      })
    case 3:
      return submit(w, "erp", "sale", { site: "port", good: "milk", quantity: 4, limit: 253 })
    case 4:
      return policy === "no backup" ? undefined : submit(w, "response", "backup", { maxCents: 450 })
    default:
      return handleLoss(w, policy)
  }
}

function handleLoss(w: World, policy: Policy) {
  const loss = observe(w, 0).incident?.loss
  if (loss?.status !== "open") return
  if (!loss.evidenceId) {
    assert.equal(policy, "inspect")
    return submit(w, "claims", "inspect", { maxCents: 270 })
  }
  const { lossId, evidenceId, lostUnits: units } = loss
  return submit(w, "claims", "file", { lossId, evidenceId, units })
}

function checkPrivacy(w: World) {
  const screen = officeScreen(w, 0, "desk", false, "claims")
  const id = screen?.documents[0]?.id
  assert(id && officeDocument(w, 0, id, "claims"))
  assert.equal(officeDocument(w, 1, id, "claims"), undefined)
  assert.equal(officeScreen(w, 1, "desk", false, "claims"), undefined)
  assert.equal(observe(w, 1).incident, undefined)
}

function run(name: string, policy: Policy, until: number) {
  let w = materialize(readWorld(`${directory}/${name}`))
  const steps: Plan[][] = []
  for (let tick = 0; tick < until; tick++) {
    const plan = decide(w, policy)
    const plans = plan ? [plan] : []
    steps.push(plans)
    w = Effect.runSync(advance(w, plans))
    if (w.firms.length > 1 && w.tick === 6) checkPrivacy(w)
  }
  // Simulate a restart at the first dairy loss, before the evidence decision.
  const log = { initial: w.initial, steps, tick: w.tick, version: w.version }
  let recovered = Effect.runSync(resume(JSON.parse(JSON.stringify(log)), { tick: 5 })).world
  for (const plans of steps.slice(5)) recovered = Effect.runSync(advance(recovered, plans))
  assert.deepEqual(recovered, w, `${name}/${policy} diverged after restart`)
  return w
}

function reconcile(policy: Policy) {
  const w = run("valley-dairy.yaml", policy, 10)
  const f = w.firms[0]
  const claim = w.coldCase
  assert(f && claim?.settled)
  const saved = policy === "no backup" ? 0 : 12
  const lost = 24 - 4 - saved
  const award = lost * 220 - 100
  const service = policy === "inspect" ? 270 : 120
  const rental = saved === 0 ? 0 : 450
  const stock = f.depots.dairy?.stock.reduce((n, l) => n + l.quantity, 0)
  assert.equal(stock, saved)
  assert.equal(claim.lostUnits, lost)
  assert.equal(claim.cents, award)
  assert.equal(claim.due, policy === "inspect" ? 9 : 8)
  assert.equal(f.cash, 10000 - 120 + 4 * 253 - service - rental - 6 * 65 + award)
  return { policy, stock, lost, award, due: claim.due, cash: f.cash }
}

const files = readdirSync(directory)
  .filter((name) => name.endsWith(".yaml"))
  .sort()
assert(files.length > 0 && files.length <= 64)
for (const file of files) run(file, "passive", 16)
console.log(`${String(files.length)} passive worlds restored at tick 5 and reconciled through tick 16`)
console.table([reconcile("monitor"), reconcile("inspect"), reconcile("no backup")])

// Fork one loss across a correction on the final tick, duplicate and late filing.
function filingBoundary() {
  let w = run("valley-dairy.yaml", "monitor", 5)
  const loss = observe(w, 0).incident?.loss
  assert(loss?.evidenceId)
  const form = { lossId: loss.lossId, evidenceId: loss.evidenceId, units: loss.lostUnits }
  function file(state: World, units: number) {
    const plan = submit(state, "claims", "file", { ...form, units })
    return Effect.runSync(advance(state, [plan]))
  }
  w = file(w, form.units + 1)
  assert(!w.coldCase && w.events.some((e) => e.kind === "rejected"))
  assert.equal(loss.deadline, 8)
  for (let tick = w.tick; tick < loss.deadline; tick++) w = Effect.runSync(advance(w, []))
  const late = file(Effect.runSync(advance(w, [])), form.units)
  assert(!late.coldCase && late.events.some((e) => e.kind === "rejected"))
  const accepted = file(w, form.units)
  assert.equal(accepted.coldCase?.cents, 1660)
  const duplicate = file(accepted, form.units)
  assert(duplicate.events.some((e) => e.kind === "rejected"))
  assert.equal(duplicate.firms[0]?.receipts.filter((r) => r.lossId === form.lossId).length, 1)
}
filingBoundary()
