import { writeFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { Schema } from "effect"
import { materialize } from "../src/engine.ts"
import { worldSchema } from "../src/setup.ts"
import { readWorld } from "./definition.ts"

const [arg, ...others] = process.argv.slice(2)
if (!arg) throw new Error("Provide a YAML file or --schema")
if (arg === "--schema") {
  const { schema, definitions } = Schema.toJsonSchemaDocument(worldSchema)
  writeFileSync(
    "worlds/world.schema.json",
    JSON.stringify(
      { $schema: "https://json-schema.org/draft/2020-12/schema", ...schema, $defs: definitions },
      (key, value: unknown) => (key === "additionalProperties" ? false : value),
      2,
    ) + "\n",
  )
} else {
  for (const path of [arg, ...others]) {
    const spec = readWorld(path)
    const w = materialize(spec)
    const { sites, routes } = spec.setup
    console.log({
      path,
      ruleset: w.version,
      sites: sites.length,
      routes: routes.length,
      participants: w.firms.length,
      outsideMarkets: sites.filter((s) => s.market).map((s) => s.id),
      sha256: createHash("sha256").update(JSON.stringify(spec)).digest("hex"),
    })
  }
}
