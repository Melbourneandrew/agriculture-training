import assert from "node:assert/strict"
import { readFileSync, readdirSync, realpathSync, statSync } from "node:fs"
import { resolve, sep } from "node:path"
import { Effect, Schema } from "effect"
import { loadYaml } from "../src/core/yaml.ts"

const text = Schema.NonEmptyString.check(Schema.isPattern(/\S/u))
const mechanism = Schema.Struct({
  type: Schema.Literal("mechanism"),
  title: text,
  status: Schema.Literals(["draft", "stable", "deprecated"]),
  generated: Schema.Struct({ by: text }),
  sources: Schema.Array(Schema.Struct({ resource: text })).check(Schema.isNonEmpty()),
  scope: text,
  evidence: Schema.Literals(["synthetic", "design", "empirical"]),
  implementation: Schema.Literals(["missing", "partial", "implemented"]),
  paths: Schema.Array(text).check(Schema.isNonEmpty()),
  experiment: text,
  reviewers: Schema.Array(Schema.Struct({ name: text, component: text })),
  dataset: Schema.optionalKey(text),
})
const decode = Schema.decodeUnknownEffect(mechanism, { onExcessProperty: "error" })

function file(path: string) {
  const full = realpathSync(path)
  assert(full.startsWith(realpathSync(".") + sep) && statSync(full).isFile(), path)
}
function check(name: string) {
  const raw = readFileSync(resolve("knowledge", name), "utf8").replaceAll("\r\n", "\n")
  const parts = /^---\n([\s\S]+?)\n---\n([\s\S]+)$/u.exec(raw)
  assert(parts?.[1] && parts[2]?.trim(), name)
  const record = Effect.runSync(loadYaml(parts[1], decode))
  for (const path of record.paths) file(path)
  for (const { resource } of record.sources) {
    if (resource.startsWith("https://")) assert(new URL(resource).hostname)
    else file(resolve("knowledge", resource))
  }
  if (record.evidence === "empirical")
    assert(
      record.sources.some((s) => s.resource === record.dataset),
      "Identify the source dataset",
    )
  for (const reviewer of record.reviewers) assert(record.paths.includes(reviewer.component))
  checkLinks(parts[2] ?? "")
}
function checkLinks(body: string) {
  for (const link of body.matchAll(/\]\(([^)#]+)(?:#[^)]*)?\)/gu)) {
    if (link[1] && !link[1].startsWith("https://")) file(resolve("knowledge", link[1]))
  }
}

const index = readFileSync("knowledge/index.md", "utf8")
assert(index.startsWith('---\nokf_version: "0.2"\n---\n'))
const names = readdirSync("knowledge", { recursive: true, encoding: "utf8" }).filter(
  (name) => name.endsWith(".md") && !["index.md", "log.md"].includes(name),
)
assert(names.length)
for (const name of names) {
  assert(index.includes("](" + name + ")"), name)
  try {
    check(name)
  } catch (cause) {
    throw new Error(name, { cause })
  }
}
console.log("Checked %d agricultural mechanisms", names.length)
