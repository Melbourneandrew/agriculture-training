import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { readRequestBody } from "@modelcontextprotocol/sdk/server/requestBody.js"
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import { Effect, Schema } from "effect"
import { z } from "zod"
import { classic, decodeManifest } from "./setup.ts"
import { scenarioSchema } from "./catalog.ts"
import type { Env, WorldStore } from "./storage.ts"

export { WorldStore } from "./storage.ts"

type World = DurableObjectStub<WorldStore>
const createInput = Schema.fromJsonString(
  Schema.Struct({
    seed: Schema.Int.check(Schema.isUint32()),
    scenario: Schema.optionalKey(scenarioSchema),
    participants: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 12 })),
  }),
)
const stepInput = Schema.fromJsonString(Schema.Struct({ tick: Schema.Natural }))

function json(value: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(value, { status, headers: { "cache-control": "no-store", ...headers } })
}

function unauthorized(): Response {
  return json({ error: "Unauthorized" }, 401, { "www-authenticate": "Bearer" })
}

function digest(token: string): Buffer {
  return createHash("sha256").update(token).digest()
}

function admin(token: string, env: Env): boolean {
  return Boolean(env.ADMIN_KEY) && timingSafeEqual(digest(token), digest(env.ADMIN_KEY))
}

// Body limits apply to streamed requests too. Never echo JSON input or decoder errors.
async function withInput<A>(
  request: Request,
  schema: Schema.Codec<A, string>,
  handle: (input: A) => Promise<Response>,
): Promise<Response> {
  const decode = Effect.gen(function* () {
    const body = yield* Effect.tryPromise(() => readRequestBody(request, 65536))
    if (body.tooLarge) return yield* Effect.fail("body_limit" as const)
    return yield* Schema.decodeUnknownEffect(schema, { onExcessProperty: "error" })(body.text)
  })
  return await decode.pipe(
    Effect.match({
      onFailure: (error) =>
        error === "body_limit"
          ? json({ error: "Request too large" }, 413)
          : json({ error: "Invalid JSON or fields" }, 400),
      onSuccess: handle,
    }),
    Effect.runPromise,
  )
}

async function create(request: Request, env: Env): Promise<Response> {
  const createBody = Schema.fromJsonString(Schema.Unknown)
  return withInput(request, createBody, async (body) => {
    const definition = Effect.gen(function* () {
      if (typeof body === "object" && body !== null && "version" in body)
        return yield* decodeManifest(body)
      const legacy = yield* Schema.decodeUnknownEffect(createInput, { onExcessProperty: "error" })(
        JSON.stringify(body),
      )
      return classic(legacy.seed, legacy.participants, legacy.scenario)
    })
    const result = Effect.runSync(Effect.option(definition))
    if (result._tag === "None") return json({ error: "Invalid world configuration" }, 400)
    const manifest = result.value,
      participants = manifest.setup.firms.length
    const id = env.WORLDS.newUniqueId()
    const tokens = Array.from({ length: participants }, () => randomBytes(32).toString("hex"))
    const keys = tokens.map((token) => digest(token).toString("hex"))
    const status = await env.WORLDS.get(id).create(manifest, keys)
    if (!status.ok) return json(status, 409)
    return json({ id: id.toString(), tokens }, 201)
  })
}

function lookup(env: Env, id: string): World | undefined {
  try {
    return env.WORLDS.get(env.WORLDS.idFromString(id))
  } catch {
    return undefined
  }
}

function result(value: unknown, isError = false): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value) }], isError }
}

// MCP otherwise serializes thrown exception messages into the client's tool result.
async function invoke(call: () => Promise<unknown>): Promise<CallToolResult> {
  try {
    const value = await call()
    const rejected = typeof value === "object" && value !== null && "ok" in value && value.ok === false
    return result(value, rejected)
  } catch {
    return result({ error: "World operation failed. Observe before resubmitting." }, true)
  }
}

function tools(world: World, seat: number): McpServer {
  const server = new McpServer({ name: "acreworld", version: "0.3.0" })
  const readOnly = { readOnlyHint: true, openWorldHint: false }
  server.registerTool(
    "catalog",
    {
      description: "List supported actions, fields and examples before submitting a plan.",
      inputSchema: z.strictObject({}),
      annotations: readOnly,
    },
    () => invoke(() => world.catalog()),
  )
  server.registerTool(
    "observe",
    {
      description: "Read this participant's visible state and current world tick.",
      inputSchema: z.strictObject({}),
      annotations: readOnly,
    },
    () => invoke(() => world.read(seat)),
  )
  server.registerTool(
    "history",
    {
      description: "Read this participant's history after the specified exclusive cursor.",
      inputSchema: z.strictObject({
        after: z.int().nonnegative().optional(),
        limit: z.int().min(1).max(50).optional(),
      }),
      annotations: readOnly,
    },
    ({ after = 0, limit = 50 }) => invoke(() => world.history(seat, after, limit)),
  )
  server.registerTool(
    "submit_plan",
    {
      description:
        "Submit up to 24 simulated actions for the observed tick. Check the returned status. Only the operator advances time.",
      inputSchema: z.strictObject({
        tick: z.int().nonnegative(),
        actions: z.array(z.record(z.string(), z.unknown())).max(24),
      }),
      annotations: { readOnlyHint: false, openWorldHint: false },
    },
    ({ tick, actions }) => invoke(() => world.submit(seat, tick, actions)),
  )
  return server
}

async function mcp(request: Request, world: World, token: string): Promise<Response> {
  const seat = await world.identify(digest(token).toString("hex"))
  if (seat < 0) return unauthorized()
  // Per-request instances bind every tool to the authenticated seat, including after initialize.
  const server = tools(world, seat)
  const transport = new WebStandardStreamableHTTPServerTransport({
    enableJsonResponse: true,
    maxRequestBodySize: 64 * 1024,
  })
  await server.connect(transport)
  try {
    const response = await transport.handleRequest(request)
    response.headers.set("cache-control", "no-store")
    return response
  } finally {
    await server.close()
  }
}

function methodError(allowed: string): Response {
  return json({ error: "Method not allowed" }, 405, { allow: allowed })
}

function existing(
  request: Request,
  env: Env,
  token: string,
  id: string,
  route: string,
): Response | Promise<Response> {
  const method = route === "log" ? "GET" : "POST"
  if (request.method !== method) return methodError(method)
  if (route !== "mcp" && !admin(token, env)) return unauthorized()
  const world = lookup(env, id)
  if (!world) return json({ error: "Invalid world" }, 400)
  if (route === "mcp") return mcp(request, world, token)
  if (route === "log") return world.exportLog().then((log) => json(log))
  return withInput(request, stepInput, async ({ tick }) => {
    const status = await world.step(tick)
    return json(status, status.ok ? 200 : 409)
  })
}

function bearer(request: Request): string | undefined {
  return /^Bearer ([^\s,]+)$/i.exec(request.headers.get("authorization") ?? "")?.[1]
}

function route(request: Request, env: Env): Response | Promise<Response> {
  if (request.headers.has("origin")) return json({ error: "Browser origin forbidden" }, 403)
  const token = bearer(request)
  if (!token) return unauthorized()
  const path = new URL(request.url).pathname
  if (path === "/worlds") {
    if (request.method !== "POST") return methodError("POST")
    return admin(token, env) ? create(request, env) : unauthorized()
  }
  const match = /^\/worlds\/([^/]+)\/(mcp|step|log)$/.exec(path)
  if (!match?.[1] || !match[2]) return json({ error: "Not found" }, 404)
  return existing(request, env, token, match[1], match[2])
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      return await route(request, env)
    } catch {
      return json({ error: "World service unavailable" }, 503)
    }
  },
} satisfies ExportedHandler<Env>
