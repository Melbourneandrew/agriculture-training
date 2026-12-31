import assert from "node:assert/strict"
import test from "node:test"
import { Effect } from "effect"
import { readWorld } from "../scripts/definition.ts"
import { advance, materialize, officeDocument, officeScreen, prepareForm } from "../src/engine.ts"

await test("Dispatch changes custody once. Only the owner counts the load in ERP, and old reports expire.", () => {
  const spec = readWorld("worlds/estuary.yaml")
  const start = materialize(spec)
  const detail = {
    site: "ridge",
    to: "port",
    carrier: 2,
    maxFee: 120,
    quantity: 10,
    good: "fruit",
  } as const
  const input = {
    app: "dispatch",
    form: { page: "shipment", ...detail },
    signed: true,
    tick: 0,
    revision: 0,
  }
  const prepare = (request: unknown) => Effect.runSync(prepareForm(spec.setup, 0, request))
  assert.throws(() => prepare({ ...input, revision: 1 }))
  assert.throws(() => prepare({ ...input, signed: false }))
  assert.equal(officeScreen(start, 0, "constructor", false, "erp"), undefined)
  const w = Effect.runSync(advance(start, [prepare(input)]))
  assert.deepEqual(
    w,
    Effect.runSync(advance(start, [{ tick: 0, seat: 0, actions: [{ type: "ship", ...detail }] }])),
  )
  assert.match(officeDocument(start, 0, "s0-erp-0-stock", "erp") ?? "", /fruit \| 10 \| 4 \|/)
  assert.equal(officeDocument(w, 0, "s0-erp-0-stock", "erp"), undefined)
  assert.match(officeDocument(w, 0, "s0-erp-1-stock", "erp") ?? "", /ridge \| port \| 5 \| fruit \| 10/)
  assert.doesNotMatch(officeDocument(w, 2, "s2-erp-1-stock", "erp") ?? "missing", /fruit|missing/)
  assert.match(officeDocument(w, 2, "s2-dispatch-1-manifest", "dispatch") ?? "", /Customer custody/)
  assert.equal(officeDocument(w, 1, "s2-dispatch-1-manifest", "dispatch"), undefined)
})
