import assert from "node:assert/strict"
import { readFileSync, readdirSync, realpathSync, statSync } from "node:fs"
import { dirname, resolve, sep } from "node:path"
import { Effect, Schema } from "effect"
import { loadYaml } from "../src/core/yaml.ts"

const text = Schema.NonEmptyString.check(Schema.isPattern(/\S/u))
const metadata = {
  title: text,
  status: Schema.Literals(["draft", "stable", "deprecated"]),
  generated: Schema.Struct({ by: text }),
} as const
const article = Schema.Struct({ ...metadata, type: Schema.Literals(["study", "design", "register"]) })
const mechanism = Schema.Struct({
  ...metadata,
  type: Schema.Literal("mechanism"),
  sources: Schema.Array(Schema.Struct({ resource: text })).check(Schema.isNonEmpty()),
  scope: text,
  evidence: Schema.Literals(["synthetic", "design", "empirical"]),
  implementation: Schema.Literals(["missing", "partial", "implemented"]),
  paths: Schema.Array(text).check(Schema.isNonEmpty()),
  experiment: text,
  reviewers: Schema.Array(Schema.Struct({ name: text, component: text })),
  dataset: Schema.optionalKey(text),
})
const decode = Schema.decodeUnknownEffect(Schema.Union([article, mechanism]), {
  onExcessProperty: "error",
})

function file(path: string) {
  const full = realpathSync(path)
  assert(full.startsWith(realpathSync(".") + sep) && statSync(full).isFile(), path)
}
function check(name: string) {
  const raw = readFileSync(resolve("research", name), "utf8").replaceAll("\r\n", "\n")
  const parts = /^---\n([\s\S]+?)\n---\n([\s\S]+)$/u.exec(raw)
  assert(parts?.[1] && parts[2]?.trim(), name)
  const record = Effect.runSync(loadYaml(parts[1], decode))
  const dir = dirname(resolve("research", name))
  checkLinks(parts[2] ?? "", dir)
  if (record.type !== "mechanism") return
  checkMechanism(record, dir)
}
function checkMechanism(record: typeof mechanism.Type, dir: string) {
  for (const path of record.paths) file(path)
  for (const { resource } of record.sources) {
    if (resource.startsWith("https://")) assert(new URL(resource).hostname)
    else file(resolve(dir, resource))
  }
  if (record.evidence === "empirical")
    assert(
      record.sources.some((s) => s.resource === record.dataset),
      "Identify the source dataset",
    )
  for (const reviewer of record.reviewers) assert(record.paths.includes(reviewer.component))
}
function checkLinks(body: string, dir: string) {
  for (const link of body.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/gu)) {
    if (link[1] && !link[1].startsWith("https://")) file(resolve(dir, decodeURIComponent(link[1])))
  }
}

const index = readFileSync("research/index.md", "utf8")
assert(index.startsWith('---\nokf_version: "0.2"\n---\n'))
const names = readdirSync("research", { recursive: true, encoding: "utf8" }).filter(
  (name) => name.endsWith(".md") && !["index.md", "log.md"].includes(name),
)
assert(names.length)
const indexed = [...index.matchAll(/\]\(([^)]+\.md)\)/gu)].map((match) => match[1])
assert.deepEqual(indexed.sort(), names.sort(), "Missing, stale or duplicate research entry")
for (const name of names) {
  assert(index.includes("](" + name + ")"), name)
  try {
    check(name)
  } catch (cause) {
    throw new Error(name, { cause })
  }
}
console.log("Checked %d OKF records", names.length)
