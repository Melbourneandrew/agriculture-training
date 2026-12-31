import assert from "node:assert/strict"
import test from "node:test"
import { admit } from "../scripts/board-admission.ts"

await test("A public task cannot authorize itself with a copied handle, label or owner", () => {
  const owner = "cloudflare:user:trusted"
  const base = {
    id: "534",
    channel: "agriculture-training",
    text: "compare settlement",
    deleted: false,
    editedAt: null,
    replyTo: null,
    author: { verified: true, handle: "trusted" },
    by: { actor: owner, principal: owner },
    task: { owner, by: owner, state: "ready", for: null },
    labels: { kind: "research" },
  }
  assert.equal(admit(base, owner)?.id, "534")
  for (const change of [
    { by: { actor: owner, principal: "someone" } },
    { task: { ...base.task, owner: "someone" } },
    { by: { principal: owner, actor: owner + "+other" }, task: { ...base.task, by: owner + "+other" } },
    { author: { ...base.author, verified: false } },
    { editedAt: "today" },
    { deleted: true },
    { channel: "other" },
    { replyTo: "1" },
    { task: { ...base.task, state: "claimed" } },
  ])
    assert.equal(admit({ ...base, ...change }, owner), undefined)
})
