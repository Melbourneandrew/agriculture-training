import { execFileSync } from "node:child_process"
import { appendFileSync, readFileSync } from "node:fs"
import { Schema } from "effect"
import { work, type WorkItem } from "./draft-plan.ts"
import { applyProposal } from "./factory-edits.ts"

const repo = "Melbourneandrew/agriculture-training"
const branch = (key: string) => "factory/verified-" + key
const identity = Schema.NullOr(Schema.String.check(Schema.isPattern(/^[1-9][0-9]{0,18}$/u)))
const pending = Schema.Array(Schema.Struct({ key: Schema.String, board: identity })).check(
  Schema.isMaxLength(25),
)
const result = Schema.Struct({
  proposal: Schema.optional(Schema.String.check(Schema.isMaxLength(10000))),
  deferred: Schema.optional(Schema.Boolean),
})
const prs = Schema.Array(Schema.Struct({ headRefName: Schema.String, state: Schema.String }))

function gh(...args: string[]) {
  return execFileSync("gh", args, { encoding: "utf8", timeout: 30000, maxBuffer: 256000 }).trim()
}
async function ask(endpoint: string, payload: unknown) {
  const origin = process.env["FACTORY_ORIGIN"]
  const token = process.env["DRAFT_KEY"]
  if (
    !token ||
    !origin ||
    !/^https:\/\/agriculture-training-codex\.[a-z0-9-]+\.workers\.dev$/u.test(origin)
  )
    throw new Error("Invalid worker configuration")
  const response = await fetch(origin + "/draft" + endpoint, {
    method: "POST",
    headers: { authorization: "Bearer " + token },
    body: JSON.stringify(payload),
    redirect: "error",
    signal: AbortSignal.timeout(365000),
  })
  if (!response.ok) throw new Error("Draft worker returned " + String(response.status))
  const text = await response.text()
  if (text.length > 64000) throw new Error("Oversize reply")
  return JSON.parse(text) as unknown
}
function previous() {
  const raw = gh(
    "pr",
    "list",
    "--repo",
    repo,
    "--state",
    "all",
    "--limit",
    "100",
    "--json",
    "headRefName,state",
  )
  return Schema.decodeUnknownSync(prs)(JSON.parse(raw)).filter((p) =>
    p.headRefName.startsWith("factory/verified-"),
  )
}
function eligible(item: WorkItem) {
  return !readFileSync(item.path, "utf8").includes(item.marker)
}
async function* select() {
  const history = previous()
  if (history.filter((p) => p.state === "OPEN").length >= 4) return
  const available = work.filter(
    (item) => !history.some((p) => p.headRefName === branch(item.key)) && eligible(item),
  )
  const queue = Schema.decodeUnknownSync(pending)(await ask("/queue", {}))
  for (const row of queue) {
    const item = available.find((w) => w.key === row.key)
    if (item) yield { item, board: row.board }
  }
  if (process.env["DISCOVER"] !== "true" || !available.length) return
  const index = Math.floor(Date.now() / 86400000) % available.length
  const item = available[index]
  if (item) yield { item, board: null }
  return undefined
}
async function prepare() {
  for await (const { item, board } of select()) {
    const res = Schema.decodeUnknownSync(result)(
      await ask("", { key: item.key, board, source: readFileSync(item.path, "utf8") }),
    )
    if (res.proposal) {
      stage(item, board, res.proposal)
      return
    }
    console.log(item.key, res.deferred ? "Deferred" : "Review declined")
  }
  console.log("No approved work available")
}
function stage(item: WorkItem, board: string | null, proposal: string) {
  applyProposal(JSON.parse(proposal), item.path)
  if (item.path.endsWith(".ts"))
    execFileSync("node_modules/.bin/prettier", ["--write", item.path], { timeout: 15000 })
  const content = readFileSync(item.path)
  if (content.length > 32000 || content.toString().split("\n").length > 500)
    throw new Error("Oversize draft")
  const file = process.env["GITHUB_OUTPUT"]
  if (!file) throw new Error("Missing output")
  appendFileSync(
    file,
    ["key=" + item.key, "board=" + (board ?? ""), "data=" + content.toString("base64"), ""].join("\n"),
  )
  console.log("Independent review approved", item.key, board)
}
await prepare()
