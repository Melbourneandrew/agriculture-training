import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { applyProposal } from "../scripts/factory-edits.ts"

await test("Factory changes only the approved file and rejects ambiguous or redirected edits atomically", () => {
  const cwd = process.cwd()
  const dir = mkdtempSync(join(tmpdir(), "factory-edits-"))
  try {
    process.chdir(dir)
    mkdirSync("src/domain", { recursive: true })
    const path = "src/domain/weather.ts"
    const original = "const a = 1\nconst b = 2\n"
    writeFileSync(path, original)
    const first = { find: "a = 1", replace: "a = 5" }
    const edit = { edits: [first] }
    const linked = "src/domain/linked.ts"
    symlinkSync("weather.ts", linked)
    for (const bad of [linked, "src/domain/../domain/weather.ts", "scripts/worker.ts"]) {
      assert.throws(() => {
        applyProposal(edit, bad)
      })
    }
    for (const bad of [
      { ...edit, path },
      { edits: [first, { find: "const", replace: "let" }] },
      { edits: [first, { find: "1", replace: "3" }] },
      { edits: [{ ...first, replace: "\u202eunsafe" }] },
      { edits: [{ ...first, replace: " " }] },
      { edits: [{ ...first, replace: "x".repeat(4097) }] },
    ]) {
      assert.throws(() => {
        applyProposal(bad, path)
      })
      assert.equal(readFileSync(path, "utf8"), original)
    }
    applyProposal({ edits: [{ find: "b = 2", replace: "b = 6" }, first] }, path)
    assert.equal(readFileSync(path, "utf8"), "const a = 5\nconst b = 6\n")
  } finally {
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  }
})
