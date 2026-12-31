// This job runs only the reviewed revision and treats candidate bytes as data.
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { work } from "./draft-plan.ts"

const repo = "Melbourneandrew/agriculture-training"
const args = { encoding: "utf8", timeout: 30000, maxBuffer: 256000 } as const
const gh = (...params: string[]) => execFileSync("gh", params, args).trim()
const git = (...params: string[]) => execFileSync("git", params, args).trim()
const item = work.find((w) => w.key === process.env["ITEM"])
const board = process.env["BOARD"] ?? ""
const data = process.env["PATCH_DATA"] ?? ""
if (!item || !data || data.length > 44000 || !/^\d{0,19}$/u.test(board)) throw new Error("Invalid draft")
const bytes = atob(data)
const source = new TextDecoder("utf-8", { fatal: true }).decode(
  Uint8Array.from(bytes, (c) => c.charCodeAt(0)),
)
if (btoa(bytes) !== data || source.length > 32000) throw new Error("Invalid base64")
if (process.argv[2] === "verify") {
  writeFileSync(item.path, source)
} else if (process.argv[2] === "publish") {
  const sha = git("rev-parse", "HEAD")
  const branch = "factory/verified-" + item.key
  if (sha !== gh("api", "repos/" + repo + "/commits/main", "--jq", ".sha"))
    throw new Error("Main advanced")
  if (git("status", "--porcelain") || source === readFileSync(item.path, "utf8"))
    throw new Error("Dirty or unchanged")
  const prior = gh("pr", "list", "--repo", repo, "--state", "all", "--head", branch, "--json", "number")
  if (prior !== "[]") throw new Error("Already published")
  writeFileSync(item.path, source)
  git("add", "--", item.path)
  git("diff", "--cached", "--check")
  if (git("diff", "--cached", "--name-only") !== item.path) throw new Error("Unexpected path")
  git(
    "-c",
    "user.name=github-actions[bot]",
    "-c",
    "user.email=41898282+github-actions[bot]@users.noreply.github.com",
    "commit",
    "-m",
    item.title,
  )
  const remote = git("ls-remote", "origin", "refs/heads/" + branch)
  if (remote) {
    git("fetch", "origin", branch)
    if (git("rev-parse", "FETCH_HEAD^{tree}") !== git("rev-parse", "HEAD^{tree}"))
      throw new Error("Branch diverged")
  } else git("push", "origin", "HEAD:refs/heads/" + branch)
  const trigger = board ? "Board task #" + board : "Scheduled discovery"
  console.log(
    gh(
      "pr",
      "create",
      "--repo",
      repo,
      "--base",
      "main",
      "--head",
      branch,
      "--draft",
      "--title",
      item.title,
      "--body",
      trigger +
        " · " +
        item.key +
        "\n\nCloud Codex authored this patch. A separate Codex session reviewed it. The isolated verification job passed on " +
        sha +
        ". Human review required.",
    ),
  )
} else throw new Error("Unknown mode")
