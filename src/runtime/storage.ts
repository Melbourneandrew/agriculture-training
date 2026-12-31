import { DurableObject } from "cloudflare:workers"
import { reconstruct } from "./restore.ts"
import { Effect, Result } from "effect"
import {
  advance,
  type OfficeRequest,
  prepareForm,
  staleApplicationPlan,
  officeScreen,
  officeDocument,
  createWorld,
  observe,
  parsePlan,
  type Plan,
  type World,
  rulesVersion,
  type Scenario,
  visibleEvents,
  publicCatalog,
  type Manifest,
} from "../engine.ts"

export interface Env {
  WORLDS: DurableObjectNamespace<WorldStore>
  ADMIN_KEY: string
}

type Failure = { ok: false; tick: number; error: string }
type Reply<T> = Failure | ({ ok: true; tick: number } & T)
type Header = { tick: number; seed: number; participants: number }
type Frame = { tick: number; events: World["events"] }
type StoredPlan = { plan: string }

function reject(tick: number, error: string): Failure {
  return { ok: false, tick, error }
}

function hasSeat(header: Header, seat: number): boolean {
  return Number.isInteger(seat) && seat >= 0 && seat < header.participants
}

function validSeats(keys: readonly string[]): boolean {
  return (
    keys.length >= 1 && keys.length <= 12 && keys.every(Boolean) && new Set(keys).size === keys.length
  )
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

// Object field order is irrelevant to a retry. Array order (including actions) is significant.
function canonical(plan: Plan): string {
  return JSON.stringify(plan, (_key, value: unknown): unknown => {
    if (!record(value)) return value
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, value[key]]),
    )
  })
}

function ruleMessage(error: unknown): string {
  return record(error) && typeof error.message === "string" ? error.message : "Invalid command"
}

// Only the Worker binding may call these RPCs. The Worker authenticates every
// request, derives seat from the supplied credential and gates admin methods.
export class WorldStore extends DurableObject<Env> {
  readonly #db: SqlStorage

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.#db = ctx.storage.sql
    this.#db.exec(`
      CREATE TABLE IF NOT EXISTS district (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        tick INTEGER NOT NULL, seed INTEGER NOT NULL,
        participants INTEGER NOT NULL, snapshot TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS credentials (
        seat INTEGER PRIMARY KEY, digest TEXT NOT NULL UNIQUE
      );
      CREATE TABLE IF NOT EXISTS plans (
        tick INTEGER NOT NULL, seat INTEGER NOT NULL, plan TEXT NOT NULL,
        PRIMARY KEY (tick, seat)
      );
      CREATE TABLE IF NOT EXISTS frames (
        tick INTEGER PRIMARY KEY, events TEXT NOT NULL
      );
    `)
  }

  #header(): Header | undefined {
    return this.#db.exec<Header>("SELECT tick, seed, participants FROM district").toArray()[0]
  }

  #world(): World {
    const row = this.#db.exec<{ snapshot: string }>("SELECT snapshot FROM district").one()
    return JSON.parse(row.snapshot) as World
  }

  #locked(): boolean {
    const r = this.#db
      .exec<{ v: string }>("SELECT json_extract(snapshot, '$.version') AS v FROM district")
      .one()
    return r.v !== rulesVersion
  }

  protected onFrame?(world: World): void

  #append(world: World): void {
    this.onFrame?.(world)
    this.#db.exec("INSERT INTO frames VALUES (?, ?)", world.tick, JSON.stringify(world.events))
  }

  catalog() {
    if (this.#locked())
      return reject(this.#world().tick, "Read-only legacy version. Use the original engine.")
    return publicCatalog(this.#world().initial.setup)
  }

  create(manifest: Manifest, keys: string[]): Reply<{ participants: number }> {
    const { seed } = manifest
    return this.ctx.storage.transactionSync(() => {
      const existing = this.#header()
      if (existing) return reject(existing.tick, "District already exists")
      if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return reject(-1, "Invalid seed")
      if (!validSeats(keys) || keys.length !== manifest.setup.firms.length)
        return reject(-1, "Expected 1–12 distinct seat credentials")
      const result = Effect.runSync(Effect.result(createWorld(manifest)))
      if (Result.isFailure(result)) return reject(-1, "Invalid starting conditions")
      const world = result.success
      this.#saveWorld(world, keys)
      this.#append(world)
      return { ok: true, tick: world.tick, participants: keys.length }
    })
  }

  #saveWorld(world: World, keys: string[]) {
    this.#db.exec(
      "INSERT INTO district VALUES (1, ?, ?, ?, ?)",
      world.tick,
      world.initial.seed,
      keys.length,
      JSON.stringify(world),
    )
    keys.forEach((key, seat) => this.#db.exec("INSERT INTO credentials VALUES (?, ?)", seat, key))
  }

  restore(log: unknown, cursor: unknown, keys: string[]): Reply<{ participants: number }> {
    const rebuilt = reconstruct(log, cursor)
    if (!rebuilt) return reject(-1, "Invalid or unsupported replay")
    const { world, steps, frames } = rebuilt
    if (!validSeats(keys) || keys.length !== world.firms.length) return reject(-1, "Seat count mismatch")
    return this.ctx.storage.transactionSync(() => {
      if (this.#header()) return reject(-1, "District already exists")
      this.#saveWorld(world, keys)
      for (const batch of steps) {
        for (const plan of batch) {
          this.#db.exec("INSERT INTO plans VALUES (?,?,?)", plan.tick, plan.seat, canonical(plan))
        }
      }
      frames.forEach((events, tick) => this.#db.exec("INSERT INTO frames VALUES (?, ?)", tick, events))
      return { ok: true, tick: world.tick, participants: keys.length }
    })
  }

  identify(key: string): number {
    return (
      this.#db.exec<{ seat: number }>("SELECT seat FROM credentials WHERE digest = ?", key).toArray()[0]
        ?.seat ?? -1
    )
  }

  read(seat: number): ReturnType<typeof observe> | Failure {
    const header = this.#header()
    if (!header) return reject(-1, "Unknown district")
    if (!hasSeat(header, seat)) return reject(header.tick, "Invalid seat")
    if (this.#locked()) return reject(header.tick, "Read-only legacy version. Use the original engine.")
    return observe(this.#world(), seat)
  }

  office(seat: number, page: string, app?: string) {
    if (this.#locked()) return undefined
    const w = this.#world()
    const pending =
      this.#db.exec("SELECT 1 FROM plans WHERE seat=? AND tick=?", seat, w.tick).toArray().length > 0
    return officeScreen(w, seat, page, pending, app)
  }
  document(seat: number, id: string, app?: string) {
    if (this.#locked()) return undefined
    return officeDocument(this.#world(), seat, id, app)
  }

  submit(seat: number, tick: number, actions: unknown) {
    return this.#commit(seat, tick, () => parsePlan({ seat, tick, actions }))
  }
  submitOffice(seat: number, input: OfficeRequest) {
    return this.#commit(seat, input.tick, (read) => prepareForm(read().initial.setup, seat, input))
  }

  #commit(
    seat: number,
    tick: number,
    decode: (read: () => World) => ReturnType<typeof parsePlan>,
  ): Reply<{ acceptedTick: number; duplicate: boolean }> {
    return this.ctx.storage.transactionSync(() => {
      const header = this.#header()
      if (!header) return reject(-1, "Unknown district")
      if (!hasSeat(header, seat)) return reject(header.tick, "Invalid seat")
      if (this.#locked()) return reject(header.tick, "Read-only legacy version")
      let snapshot: World | undefined
      const read = () => (snapshot ??= this.#world())
      const parsed = Effect.runSync(Effect.result(decode(read)))
      if (Result.isFailure(parsed)) return reject(header.tick, ruleMessage(parsed.failure))
      const plan = canonical(parsed.success)
      const existing = this.#db
        .exec<StoredPlan>("SELECT plan FROM plans WHERE tick = ? AND seat = ?", tick, seat)
        .toArray()[0]
      if (existing && existing.plan !== plan) return reject(header.tick, "Plan already submitted")
      if (!existing) {
        if (tick !== header.tick) return reject(header.tick, "Expected current tick")
        if (staleApplicationPlan(read, parsed.success))
          return reject(header.tick, "Reopen the latest office revision")
        this.#db.exec("INSERT INTO plans VALUES (?, ?, ?)", tick, seat, plan)
      }
      return { ok: true, tick: header.tick, acceptedTick: tick, duplicate: Boolean(existing) }
    })
  }

  history(
    seat: number,
    after: number,
    limit: number,
  ): Reply<{ ticks: Frame[]; gap?: { fromTick: number; throughTick: number } }> {
    const header = this.#header()
    if (!header) return reject(-1, "Unknown district")
    if (!hasSeat(header, seat)) return reject(header.tick, "Invalid seat")
    if (!Number.isSafeInteger(after) || after < -1 || !Number.isSafeInteger(limit) || limit < 1) {
      return reject(header.tick, "Invalid history cursor or limit")
    }
    const rows = this.#db.exec<{ tick: number; events: string }>(
      "SELECT tick, events FROM frames WHERE tick > ? ORDER BY tick LIMIT ?",
      after,
      Math.min(100, limit),
    )
    const ticks = rows.toArray().map(({ tick, events }) => ({
      tick,
      events: visibleEvents(JSON.parse(events) as World["events"], seat),
    }))
    const first = ticks[0]?.tick ?? header.tick + 1
    const gap = first > after + 1 ? { gap: { fromTick: after + 1, throughTick: first - 1 } } : {}
    return { ok: true, tick: header.tick, ticks, ...gap }
  }

  step(tick: number): Reply<{ duplicate: boolean }> {
    return this.ctx.storage.transactionSync(() => {
      const header = this.#header()
      if (!header) return reject(-1, "Unknown district")
      if (!Number.isSafeInteger(tick) || tick < 0 || tick > header.tick) {
        return reject(header.tick, "Expected current tick")
      }
      if (tick < header.tick) return { ok: true, tick: header.tick, duplicate: true }
      if (this.#locked()) return reject(header.tick, "Read-only legacy version")
      const plans = this.#db
        .exec<StoredPlan>("SELECT plan FROM plans WHERE tick = ? ORDER BY seat", tick)
        .toArray()
        .map((row) => JSON.parse(row.plan) as Plan)
      const result = Effect.runSync(Effect.result(advance(this.#world(), plans)))
      if (Result.isFailure(result)) return reject(header.tick, ruleMessage(result.failure))
      const next = result.success
      this.#db.exec(
        "UPDATE district SET tick = ?, snapshot = ? WHERE id = 1",
        next.tick,
        JSON.stringify(next),
      )
      this.#append(next)
      return { ok: true, tick: next.tick, duplicate: false }
    })
  }

  // The range is a committed prefix. A writer may advance between pages.
  committedPlans(start: number, end: number): Plan[][] {
    const header = this.#header()
    if (
      !header ||
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      end <= start ||
      end > header.tick ||
      end - start > 128
    )
      throw new RangeError("Invalid log range")
    const steps = Array.from({ length: end - start }, (): Plan[] => [])
    const rows = this.#db.exec<{ tick: number; plan: string }>(
      "SELECT tick, plan FROM plans WHERE tick >= ? AND tick < ? ORDER BY tick, seat",
      start,
      end,
    )
    for (const row of rows) {
      const step = steps[row.tick - start]
      if (!step) throw new Error("Invalid stored tick")
      step.push(JSON.parse(row.plan) as Plan)
    }
    return steps
  }
  logHeader(): Reply<{
    version: string
    seed: number
    participants: number
    initial?: Manifest
    scenario: Manifest["setup"]["interventions"]
  }> {
    const header = this.#header()
    if (!header) return reject(-1, "Unknown district")
    const world = this.#world()
    if (world.version === "acreworld/0.1.0") {
      const legacy = world as World & { scenario?: Scenario }
      return { ok: true, ...header, version: world.version, scenario: legacy.scenario ?? [] }
    }
    const { version, initial } = world
    return { ok: true, ...header, version, initial, scenario: initial.setup.interventions ?? [] }
  }
}
