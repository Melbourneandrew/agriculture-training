import { requests, draft, readDraft, type Draft } from "./draft-worker.ts"
import { slots, campaign } from "./campaign.ts"
import { timingSafeEqual } from "node:crypto"
import { DurableObject } from "cloudflare:workers"
import { Schema } from "effect"
import { pump } from "./cloud-feed.ts"

interface Env {
  RESEARCH: DurableObjectNamespace<Research>
  DRAFT_KEY?: string
  CONTROL: string
  BOARD_OWNER: string
}
const timeout = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const auth = Schema.String.check(Schema.isMaxLength(32768))
const session = Schema.Struct({ auth: Schema.NullOr(auth), state: Schema.optional(Schema.String) })
const output = Schema.Struct({
  auth,
  results: Schema.Array(Schema.NullOr(Schema.String.check(Schema.isMaxLength(50000)))).check(
    Schema.isMaxLength(slots),
  ),
})
const encode = (text: string) => new TextEncoder().encode(text)
function authorized(req: Request, secret: string) {
  const a = encode(req.headers.get("Authorization") ?? "")
  const b = encode("Bearer " + secret)
  return !!secret && a.length === b.length && timingSafeEqual(a, b)
}
async function proposal(req: Request, env: Env, path: string) {
  if (!env.DRAFT_KEY || !authorized(req, env.DRAFT_KEY)) return new Response(null, { status: 404 })
  const worker = env.RESEARCH.getByName("research")
  try {
    if (path === "/draft/queue") return Response.json(await Promise.resolve(worker.control("/queue")))
    const length = Number(req.headers.get("content-length"))
    if (!length || length > 120000) return new Response(null, { status: 413 })
    const input = readDraft(await req.json())
    const result: unknown = await Promise.resolve(worker.propose(input))
    return Response.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return new Response(null, { status: 503 })
  }
}
export default {
  async fetch(req: Request, env: Env) {
    const route = new URL(req.url).pathname
    if (req.method === "POST" && (route === "/draft/queue" || route === "/draft"))
      return proposal(req, env, route)
    if (req.method !== "POST" || !authorized(req, env.CONTROL))
      return new Response(null, { status: 404 })
    const path = new URL(req.url).pathname
    try {
      const result: unknown = await Promise.resolve(env.RESEARCH.getByName("research").control(path))
      return Response.json(result, { headers: { "Cache-Control": "no-store" } })
    } catch {
      return new Response(null, { status: 503 })
    }
  },
} satisfies ExportedHandler<Env>

export class Research extends DurableObject<Env> {
  private busy = false
  private async port() {
    const box = this.ctx.container
    if (!box) throw new Error("Container missing")
    if (!box.running) box.start({ enableInternet: true })
    if (typeof box.setInactivityTimeout === "function")
      await box.setInactivityTimeout(360000).catch(() => undefined)
    if (!(await this.ctx.storage.get("active"))) await this.ctx.storage.setAlarm(Date.now() + 360000)
    const port = box.getTcpPort(8080)
    for (let i = 0; i < 35; i++) {
      try {
        const res = await port.fetch("http://container/health", { signal: AbortSignal.timeout(2000) })
        await res.body?.cancel()
        if (res.ok) return port
      } catch {
        /* cold start */
      }
      await timeout(1000)
    }
    throw new Error("Not ready")
  }
  private async request(path: string, body: unknown = null) {
    const port = await this.port()
    const res = await port.fetch("http://container" + path, {
      method: "POST",
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(path === "/run" || path === "/implement" ? 310000 : 30000),
    })
    if (!res.ok) throw new Error("Runner failed")
    return res.json<unknown>()
  }
  async pending(): Promise<unknown> {
    return requests(this.ctx.storage, this.env.BOARD_OWNER)
  }
  async propose(d: Draft): Promise<unknown> {
    if (this.busy) return { deferred: true }
    this.busy = true
    try {
      return await draft(this.ctx.storage, this.env.BOARD_OWNER, d, (body) =>
        this.request("/implement", body),
      )
    } finally {
      this.busy = false
    }
  }
  async control(path: string): Promise<unknown> {
    const s = this.ctx.storage
    if (path === "/queue") return this.pending()
    if (path === "/status")
      return {
        revision: "draft-v1",
        signedIn: !!(await s.get("auth")),
        active: !!(await s.get("active")),
        busy: this.busy,
        loginPending: ((await s.get<number>("pending")) ?? 0) > Date.now(),
        lastFailure: await s.get("lastFailure"),
        feed: await s.get("feed"),
        slots,
        planned: campaign.length + 1,
        jobs: Object.fromEntries(await s.list({ prefix: "job:", limit: 200, reverse: true })),
      }
    if (/^\/report\/[a-z0-9-]{1,48}$/u.test(path))
      return { report: await s.get("memo:" + path.slice(8)) }
    if (this.busy) throw new Error("Busy")
    if (/^\/import\/[0-9]{1,19}$/u.test(path)) {
      const key = "job:" + path.slice(8)
      if (!(await s.get(key))) await s.put(key, "local")
      return { imported: true }
    }
    return this.withLock(path)
  }
  private async withLock(path: string) {
    this.busy = true
    try {
      return await this.command(path)
    } catch (error) {
      if (path === "/finish")
        return {
          signedIn: false,
          state: error instanceof Error && error.message === "Expired" ? "expired" : "unavailable",
        }
      if (path === "/health" && error instanceof Error)
        return { unavailable: error.message.slice(0, 180) }
      throw error
    } finally {
      this.busy = false
    }
  }
  private async command(path: string) {
    const s = this.ctx.storage
    switch (path) {
      case "/health":
        return Schema.decodeUnknownSync(Schema.Struct({ version: Schema.String }))(
          await this.request(path),
        )
      case "/device": {
        return this.device()
      }
      case "/finish":
        return this.finish()
      case "/pause":
        await s.delete("active")
        await s.deleteAlarm()
        await this.ctx.container?.destroy()
        return { paused: true }
      case "/start":
        if (!(await s.get("auth"))) throw new Error("Login required")
        await s.put("active", true)
        await s.delete("cursor")
        await s.setAlarm(Date.now() + 100)
        return { active: true }
      case "/probe":
        return pump(s, this.env.BOARD_OWNER, true)
      default:
        throw new Error("Unknown operation")
    }
  }
  private async device() {
    const s = this.ctx.storage
    if (await s.get("active")) throw new Error("Pause first")
    await this.ctx.container?.destroy()
    const result = Schema.decodeUnknownSync(
      Schema.Struct({
        code: Schema.String.check(Schema.isPattern(/^[A-Z0-9]{4,6}-[A-Z0-9]{4,6}$/u)),
      }),
    )(await this.request("/device"))
    await s.put("pending", Date.now() + 900000)
    return result
  }
  private async finish() {
    const s = this.ctx.storage
    if (((await s.get<number>("pending")) ?? 0) < Date.now()) throw new Error("Expired")
    const { auth: value, state } = Schema.decodeUnknownSync(session)(await this.request("/finish"))
    if (!value) return { signedIn: false, state }
    Schema.decodeUnknownSync(
      Schema.Struct({
        tokens: Schema.Struct({
          access_token: Schema.NonEmptyString,
          refresh_token: Schema.NonEmptyString,
        }),
      }),
    )(JSON.parse(value))
    await s.put("auth", value)
    await s.delete("pending")
    return { signedIn: true }
  }
  private async execute(jobs: { id: string; text: string }[]) {
    const s = this.ctx.storage
    const credential = await s.get<string>("auth")
    if (!credential) throw new Error("Sign in")
    const result = Schema.decodeUnknownSync(output)(
      await this.request("/run", { auth: credential, tasks: jobs }),
    )
    await s.put("auth", result.auth)
    if (result.results.length !== jobs.length) throw new Error("Batch mismatch")
    for (const [i, j] of jobs.entries()) {
      const memo = result.results[i]
      if (memo) await s.put("memo:" + j.id, memo)
      await s.put("job:" + j.id, memo ? "saved" : "failed")
    }
    if (result.results.every((m) => !m)) {
      await s.put("lastFailure", Date.now())
      await s.delete("active")
      await s.deleteAlarm()
    }
  }
  private async research(jobs: { id: string; text: string }[]) {
    // A draft can arrive during the long poll. Wait for its session write.
    for (let retry = 0; this.busy && retry < 36; retry++) await timeout(10000)
    if (this.busy) throw new Error("Session occupied")
    this.busy = true
    try {
      await this.execute(jobs)
    } finally {
      try {
        await this.ctx.container?.destroy()
      } finally {
        this.busy = false
      }
    }
  }
  override async alarm() {
    const s = this.ctx.storage
    if (!(await s.get("active"))) {
      await this.ctx.container?.destroy()
      return
    }
    if (this.busy) {
      await s.setAlarm(Date.now() + 15000)
      return
    }
    await s.setAlarm(Date.now() + 480000)
    try {
      const jobs = (await pump(s, this.env.BOARD_OWNER, false)).filter(
        (job) => !job.text.trim().startsWith("factory implement "),
      )
      if (jobs.length && (await s.get("active"))) {
        await this.research(jobs)
      }
    } catch {
      await s.put("lastFailure", Date.now())
      if (await s.get("active")) await s.setAlarm(Date.now() + 60000)
      return
    }
    if (await s.get("active")) await s.setAlarm(Date.now() + 2000)
  }
}
