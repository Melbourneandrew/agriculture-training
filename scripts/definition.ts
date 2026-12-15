import { readFileSync } from "node:fs"
import { Effect } from "effect"
import { loadYaml } from "../src/core/yaml.ts"
import { decodeManifest, type Manifest } from "../src/engine.ts"

export function readWorld(path: string): Manifest {
  const manifest = Effect.runSync(loadYaml(readFileSync(path, "utf8"), decodeManifest))
  if (new TextEncoder().encode(JSON.stringify(manifest)).length > 65536)
    throw new RangeError("Compiled definition exceeds 64 KiB")
  return manifest
}
