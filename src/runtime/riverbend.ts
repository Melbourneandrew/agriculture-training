import { createHash } from "node:crypto"
import { Effect, Schema } from "effect"
import { loadYaml } from "../core/yaml.ts"
import type { World } from "../engine.ts"
import { WorldStore, type Env } from "./storage.ts"
import { mcp } from "./worker.ts"
import { valley, warmup } from "./valley.ts"
import { project, type Snapshot } from "./observation.ts"
import yaml from "../../site/clock.yaml"

const decodeClock = Schema.decodeUnknownEffect(
  Schema.Struct({
    tickIntervalMs: Schema.NullOr(Schema.Int.check(Schema.isBetween({ minimum: 125, maximum: 60000 }))),
  }),
  { onExcessProperty: "error" },
)
const { tickIntervalMs: interval } = Effect.runSync(loadYaml(yaml, decodeClock))

type Site = { WORLDS: DurableObjectNamespace<Riverbend>; RIVERBEND_TOKEN?: string }
type Row = { tick: number; data: string; due: number }
const openingTick = 24

export class Riverbend extends WorldStore {
  #legacy = false

  constructor(ctx: DurableObjectState, env: Env & Site) {
    super(ctx, env)
    ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS observer (id INTEGER PRIMARY KEY, tick INTEGER, data TEXT, due INTEGER)",
    )
    void ctx.blockConcurrencyWhile(async () => {
      const key = createHash("sha256")
        .update(env.RIVERBEND_TOKEN || crypto.randomUUID())
        .digest("hex")
      const header = this.logHeader()
      // A retired object can still wake on its last scheduled alarm. Preserve
      // its credentials, snapshots and history without advancing the old world.
      if (header.ok && header.version !== valley.ruleset) {
        this.#legacy = true
        await ctx.storage.deleteAlarm()
        return
      }
      if (!header.ok && !this.create(valley, [key]).ok)
        throw new Error("Riverbend initialization failed")
      ctx.storage.sql.exec("UPDATE credentials SET digest=? WHERE seat=0 AND digest<>?", key, key)
      this.#warmup()
      if (interval && (await ctx.storage.getAlarm()) === null)
        await ctx.storage.setAlarm(this.#row().due)
    })
  }
  #row() {
    return this.ctx.storage.sql.exec<Row>("SELECT tick,data,due FROM observer WHERE id=1").one()
  }
  #warmup() {
    for (let t = this.#row().tick; t < openingTick; t++) {
      const actions = warmup[t]
      if (actions && !this.submit(0, t, actions).ok) throw new Error("Invalid opening plan")
      if (!this.step(t).ok) throw new Error("Invalid opening step")
    }
  }
  // Runs inside WorldStore's transaction alongside the world, receipts and clock.
  protected override onFrame(world: World) {
    const last = world.tick ? this.#row() : undefined
    const observation = project(world, last ? (JSON.parse(last.data) as Snapshot) : undefined)
    const now = Date.now()
    const base = last && world.tick > openingTick ? Math.max(last.due, now - 8000) : now
    this.ctx.storage.sql.exec(
      "INSERT OR REPLACE INTO observer VALUES (1,?,?,?)",
      world.tick,
      JSON.stringify(observation),
      base + (interval ?? 0),
    )
    if (world.tick > 4096)
      this.ctx.storage.sql.exec("DELETE FROM frames WHERE tick=?", world.tick - 4097)
  }
  override async alarm() {
    if (!interval || this.#legacy) return
    // Bound catch-up work. Repeated alarm delivery sees the committed deadline.
    const now = Date.now()
    let row = this.#row()
    for (let n = 0; n < 16 && row.due <= now; n++) {
      const result = this.step(row.tick)
      if (!result.ok) throw new Error("Riverbend step failed")
      row = this.#row()
    }
    await this.ctx.storage.setAlarm(Math.max(row.due, Date.now() + 25))
  }
  async observation() {
    const row = this.#row()
    if (!this.#legacy && interval && (await this.ctx.storage.getAlarm()) === null)
      await this.ctx.storage.setAlarm(row.due)
    return row.data
  }
}

export default {
  async fetch(request: Request, env: Site) {
    const path = new URL(request.url).pathname
    const world = env.WORLDS.getByName("riverbend-v1/" + valley.ruleset)
    if (path === "/api/observer") {
      if (request.method !== "GET") return new Response(null, { status: 405, headers: { allow: "GET" } })
      return new Response(await world.observation(), {
        headers: { "content-type": "application/json", "cache-control": "no-store" },
      })
    }
    if (path !== "/mcp") return new Response(null, { status: 404 })
    if (request.method !== "POST") return new Response(null, { status: 405 })
    if (request.headers.has("origin")) return new Response(null, { status: 403 })
    const token = /^Bearer ([^\s,]+)$/i.exec(request.headers.get("authorization") ?? "")?.[1]
    if (!token || !env.RIVERBEND_TOKEN) return new Response(null, { status: 401 })
    return mcp(request, world, token)
  },
} satisfies ExportedHandler<Site>
