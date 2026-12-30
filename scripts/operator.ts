/** Local operator utilities. Credentials go only into ignored files and Authorization headers. */
import { randomInt } from "node:crypto"
import { mkdirSync, writeFileSync, readFileSync } from "node:fs"
import { setTimeout as wait } from "node:timers/promises"
import { readWorld } from "./definition.ts"
import { z } from "zod"

const root = new URL(process.env.BASE_URL ?? "http://127.0.0.1:8787")
if (!["localhost", "127.0.0.1", "[::1]"].includes(root.hostname)) throw new Error("Use a local Worker")
const key = z.string().min(1).parse(process.env.ADMIN_KEY)
const idSchema = z.string().regex(/^[a-f0-9]{64}$/)
const integer = z.coerce.number().int().positive()
const file = "tmp/current-world"
const [cmd, first, second, third] = process.argv.slice(2)

async function post(route: string, body: unknown): Promise<unknown> {
  const r = await fetch(new URL("/worlds" + route, root), {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  })
  if (!r.ok) throw new Error("Worker rejected operation, HTTP " + String(r.status))
  return r.json()
}

function definition(path: string) {
  const spec = readWorld(path)
  if (second === undefined) return spec
  if (second === "--random-weather" && third === undefined) {
    const climate = { ...spec.setup.climate, seed: randomInt(0x100000000) }
    return { ...spec, setup: { ...spec.setup, climate } }
  }
  if (second !== "--random-seed" || third !== undefined)
    throw new Error("Use a YAML path and optionally --random-seed or --random-weather")
  return { ...spec, seed: randomInt(0x100000000) }
}
function opening() {
  if (first?.endsWith(".yaml") || first?.endsWith(".yml")) return definition(first)
  const participants = integer.max(12).parse(first ?? 3)
  const seed = z.coerce
    .number()
    .int()
    .min(0)
    .max(0xffffffff)
    .parse(second ?? 73)
  return { participants, seed }
}
async function create() {
  const world = z
    .object({ id: idSchema, tokens: z.array(z.string().regex(/^[a-f0-9]{64}$/)) })
    .parse(await post("", opening()))
  const dir = "tmp/" + world.id
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  for (const [seat, token] of world.tokens.entries()) {
    writeFileSync(dir + "/seat-" + String(seat) + ".env", "ACREWORLD_TOKEN=" + token + "\n", {
      mode: 0o600,
      flag: "wx",
    })
  }
  writeFileSync(file, world.id, { mode: 0o600 })
  console.log("MCP URL", root.origin + "/worlds/" + world.id + "/mcp")
  console.log("Private seat files", dir + "/seat-N.env")
}

async function clock() {
  const id = idSchema.parse(process.env.WORLD_ID ?? readFileSync(file, "utf8"))
  const n = integer.max(1_000_000).parse(first ?? 1)
  const delay = z.coerce
    .number()
    .int()
    .min(0)
    .max(86400000)
    .parse(second ?? 1000)
  // A retried boundary is idempotent. Advance from the authoritative current tick.
  let tick = z.coerce
    .number()
    .int()
    .min(0)
    .parse(third ?? 0)
  for (let i = 0; i < n;) {
    const r = z
      .object({ ok: z.literal(true), tick: z.number(), duplicate: z.boolean() })
      .parse(await post("/" + id + "/step", { tick }))
    if (r.tick <= tick) throw new Error("Clock did not advance")
    tick = r.tick
    if (r.duplicate) continue
    console.log("Committed tick", tick)
    i++
    if (i < n) await wait(delay)
  }
}

if (cmd === "open") await create()
else if (cmd === "clock") await clock()
else throw new Error("Choose open or clock")
