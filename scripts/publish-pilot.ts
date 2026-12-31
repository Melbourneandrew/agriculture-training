import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Schema } from "effect"
import { materialize } from "../src/engine.ts"
import { readWorld } from "./definition.ts"
import { pilot } from "./campaign.ts"

const repo = "Melbourneandrew/agriculture-training"
const base = "codex/factory-pipeline"
const branch = "factory/" + pilot.id
const path = "worlds/claim-short.yaml"
const title = "Exercise tighter damage notice and claim deadlines"
const limits = Schema.Struct({
  noticeTicks: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 3 })),
  claimTicks: Schema.Int.check(Schema.isBetween({ minimum: 4, maximum: 8 })),
})
function run(cmd: string, args: string[], cwd = process.cwd()) {
  return execFileSync(cmd, args, { encoding: "utf8", cwd, timeout: 60000, maxBuffer: 262144 }).trim()
}
const git = (...args: string[]) => run("git", args)
const gh = (...args: string[]) => run("gh", ["pr", ...args, "--repo", repo])
function candidate(dir: string) {
  const memo = run("factory/cloud.sh", ["report", pilot.id])
  const blocks = Array.from(memo.matchAll(/^```json\s*([^\x60]+)```\s*$/gmu))
  assert.equal(blocks.length, 1)
  const values = Schema.decodeUnknownSync(limits, { onExcessProperty: "error" })(
    JSON.parse(blocks[0]?.[1] ?? ""),
  )
  const source = "worlds/claim.yaml"
  const original = readWorld(source)
  assert(original.setup.office)
  const yaml = readFileSync(source, "utf8")
    .replace("noticeTicks: 4", "noticeTicks: " + String(values.noticeTicks))
    .replace("claimTicks: 9", "claimTicks: " + String(values.claimTicks))
  const file = join(dir, path)
  writeFileSync(file, yaml, { flag: "wx" })
  const compiled = readWorld(file)
  const expected = structuredClone(original)
  Object.assign(expected.setup.office ?? {}, values)
  assert.deepEqual(compiled, expected)
  materialize(compiled)
  return values
}
function publish(dir: string, head: string) {
  const remote = "https://github.com/" + repo + ".git"
  assert.equal(git("remote", "get-url", "--push", "origin"), remote)
  assert.equal(git("ls-remote", remote, "refs/heads/" + base).split("\t")[0], head)
  const tree = run("git", ["write-tree"], dir)
  const existing = git("ls-remote", remote, "refs/heads/" + branch).split("\t")[0]
  if (existing) {
    git("fetch", "--no-tags", remote, "refs/heads/" + branch)
    assert.equal(git("rev-parse", existing + "^{tree}"), tree)
    assert.equal(git("rev-parse", existing + "^"), head)
  } else {
    run("git", ["commit", "-m", title], dir)
    run("git", ["push", remote, "HEAD:refs/heads/" + branch], dir)
  }
  const url = gh(
    "list",
    "--head",
    branch,
    "--base",
    base,
    "--state",
    "all",
    "--json",
    "url",
    "--jq",
    ".[].url",
  )
  return (
    url ||
    gh(
      "create",
      "--draft",
      "--head",
      branch,
      "--base",
      base,
      "--title",
      title,
      "--body",
      "Synthetic experiment from " +
        pilot.id +
        ". Only the two deadline fields can vary. Compare with worlds/claim.yaml using identical filing plans. Requires human review.",
    )
  )
}
const root = mkdtempSync(join(tmpdir(), "claim-"))
const dir = join(root, "checkout")
try {
  const head = git("rev-parse", "HEAD")
  assert.equal(git("status", "--porcelain", "--untracked-files=no"), "")
  git("worktree", "add", "--detach", dir, head)
  const values = candidate(dir)
  run("git", ["add", "--", path], dir)
  assert.equal(run("git", ["diff", "--cached", "--name-only"], dir), path)
  console.log(values)
  if (process.argv[2] === "--publish") console.log(publish(dir, head))
} finally {
  try {
    git("worktree", "remove", "--force", dir)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}
