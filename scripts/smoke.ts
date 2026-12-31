// Exercise the public HTTP and MCP boundaries of one disposable local world.
import { plans as harvestPlans } from "./harvest-plan.ts"
import { forms, plant } from "./office-plan.ts"
import { trace } from "./roundtrip-plan.ts"
import { readWorld } from "./definition.ts"
import assert from "node:assert/strict"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"
import { Effect } from "effect"
import { z } from "zod"
import {
  advance,
  initialize,
  observe,
  officeScreen,
  materialize,
  replay as replayWorld,
  type Plan,
} from "../src/engine.ts"

const base = new URL(process.env.BASE_URL ?? "http://127.0.0.1:8787")
assert(["http:", "https:"].includes(base.protocol))
assert(["127.0.0.1", "[::1]", "localhost"].includes(base.hostname), "Local Worker required")
const key = z
  .string({ error: "Set ADMIN_KEY to match the local Worker" })
  .min(1)
  .parse(process.env.ADMIN_KEY)
const loan = { type: "borrow", cents: 1234 } as const
const loanPlan = { tick: 0, actions: [loan] }
const emptyPlan = { tick: 0, actions: [] }
const start = {
  seed: 48,
  participants: 2,
  scenario: [{ tick: 1, type: "waterCut", percent: 30 }],
} as const

const created = z.object({
  id: z.string().min(1),
  tokens: z.tuple([z.string().min(1), z.string().min(1)]),
})
const stepped = z.object({ ok: z.literal(true), tick: z.int(), duplicate: z.boolean() })
const accepted = z.object({
  ok: z.literal(true),
  acceptedTick: z.literal(0),
  tick: z.int(),
  duplicate: z.boolean(),
})
const textBlock = z.tuple([z.object({ type: z.literal("text"), text: z.string() })])
const observed = z.looseObject({
  tick: z.int(),
  seat: z.int(),
  firm: z.looseObject({ debt: z.int() }),
})
const history = z.object({
  ok: z.literal(true),
  tick: z.int(),
  ticks: z.array(
    z.object({
      tick: z.int(),
      events: z.array(z.looseObject({ seat: z.int().nullable() })),
    }),
  ),
})
const journal = z.object({
  ok: z.literal(true),
  tick: z.int(),
  seed: z.int(),
  scenario: z.array(z.object({ type: z.literal("waterCut"), tick: z.int(), percent: z.int() })),
  participants: z.int(),
  steps: z.array(
    z.array(
      z.strictObject({
        seat: z.int(),
        tick: z.int(),
        actions: z.array(z.strictObject({ type: z.literal("borrow"), cents: z.int() })),
      }),
    ),
  ),
})

function request(path: string, token: string, data?: object) {
  return fetch(new URL(path, base), {
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    ...(data === undefined ? { method: "GET" } : { method: "POST", body: JSON.stringify(data) }),
  })
}

async function admin(path: string, data?: object, expected = 200): Promise<unknown> {
  const res = await request(path, key, data)
  assert.equal(res.status, expected, `Unexpected HTTP status for ${path}: ${String(res.status)}`)
  return res.json()
}

async function denied(path: string, token: string, data?: object) {
  const res = await request(path, token, data)
  await res.body?.cancel()
  assert(
    [401, 403].includes(res.status),
    `Expected auth rejection for ${path}, got ${String(res.status)}`,
  )
}

async function connect(client: Client, root: string, token: string) {
  const transport = new StreamableHTTPClientTransport(new URL(root + "/mcp", base), {
    requestInit: { headers: { authorization: `Bearer ${token}` }, redirect: "error" },
  })
  await client.connect(transport, { timeout: 15_000 })
  const { tools } = await client.listTools()
  const names = new Set(tools.map((tool) => tool.name))
  for (const name of ["catalog", "observe", "submit_plan", "history"]) {
    assert(names.has(name), `Missing MCP tool ${name}`)
  }
}

async function call(client: Client, name: string, args: Record<string, unknown> = {}, reject = false) {
  const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 15_000 })
  if (result.isError) {
    assert(reject, `Unexpected MCP error from ${name}`)
    return
  }
  const body: unknown = result.structuredContent ?? JSON.parse(textBlock.parse(result.content)[0].text)
  const reply = z.looseObject({ ok: z.boolean().optional() }).parse(body)
  assert.equal(reply.ok === false, reject, `Unexpected acceptance status for ${name}`)
  return reply
}

async function read(client: Client, seat: number, tick: number) {
  const snapshot = observed.parse(await call(client, "observe"))
  assert.equal(snapshot.seat, seat)
  assert.equal(snapshot.tick, tick)
  assert.equal(snapshot.firm.debt, tick > 0 && seat === 0 ? loan.cents : 0)
  return snapshot
}

async function submit(first: Client, second: Client) {
  await call(first, "submit_plan", { tick: 0, actions: [{ ...loan, cents: -1 }] }, true)
  await call(first, "submit_plan", { tick: 1, actions: [] }, true)
  const retries = await Promise.all([
    call(first, "submit_plan", loanPlan),
    call(first, "submit_plan", { tick: 0, actions: [{ cents: 1234, type: "borrow" }] }),
  ])
  assert.equal(retries.filter((entry) => accepted.parse(entry).duplicate).length, 1)
  await call(first, "submit_plan", emptyPlan, true)
  assert.equal(accepted.parse(await call(second, "submit_plan", emptyPlan)).duplicate, false)
}

async function inspectHistory(client: Client, seat: number) {
  const result = history.parse(await call(client, "history", { after: 0, limit: 50 }))
  assert.equal(result.tick, 2)
  assert.deepEqual(
    result.ticks.map((entry) => entry.tick),
    [1, 2],
  )
  const events = result.ticks.flatMap((entry) => entry.events)
  assert(
    events.every((e) => e.seat === null || e.seat === seat),
    "Another seat’s event leaked",
  )
  if (seat === 0) {
    assert(
      events.some((e) => e.seat === seat),
      "Expected private activity for the borrower",
    )
  }
  return events.filter((e) => e.seat === null)
}

async function step(root: string, tick: number) {
  return stepped.parse(await admin(root + "/step", { tick }))
}

async function advanceTwice(root: string) {
  const responses = await Promise.all([step(root, 0), step(root, 0)])
  assert(responses.every((r) => r.tick === 1))
  assert.equal(responses.filter((r) => r.duplicate).length, 1, "Exactly one advance must commit")
  const idle = await step(root, 1)
  assert.equal(idle.tick, 2)
  assert.equal(idle.duplicate, false)
  const retry = await step(root, 0)
  assert.equal(retry.duplicate, true)
  assert.equal(retry.tick, 2)
}

async function replay(root: string, clients: Client[]) {
  const log = journal.parse(await admin(root + "/log"))
  assert.equal(log.tick, 2)
  const expected: Plan[][] = [
    [
      { seat: 0, ...loanPlan },
      { seat: 1, ...emptyPlan },
    ],
    [],
  ]
  assert.deepEqual(log.steps, expected, "Plans must commit exactly once, including the empty tick")
  assert.equal(log.seed, start.seed)
  assert.equal(log.participants, start.participants)
  assert.deepEqual(log.scenario, start.scenario)
  let world = initialize(log.seed, log.participants, log.scenario)
  for (const plans of log.steps) world = Effect.runSync(advance(world, plans))
  for (const [seat, client] of clients.entries()) {
    assert.deepEqual(await read(client, seat, 2), observe(world, seat), "Replay diverged")
  }
}

async function run(first: Client, second: Client) {
  await denied("/worlds", crypto.randomUUID(), start)
  const {
    id,
    tokens: [a, b],
  } = created.parse(await admin("/worlds", start, 201))
  const root = "/worlds/" + encodeURIComponent(id)
  assert(a !== b, "Seat credentials must be distinct")
  await denied(root + "/log", a)
  await denied(root + "/step", b, { tick: 0 })
  await denied(root + "/mcp", "invalid", { jsonrpc: "2.0", id: 1, method: "tools/list" })
  await Promise.all([connect(first, root, a), connect(second, root, b)])
  const catalog = await call(first, "catalog")
  assert(catalog && Array.isArray(catalog.goods) && catalog.goods.length > 0)
  await Promise.all([read(first, 0, 0), read(second, 1, 0)])
  await submit(first, second)
  await advanceTwice(root)
  const past = accepted.parse(await call(first, "submit_plan", loanPlan))
  assert.equal(past.tick, 2)
  assert.equal(past.duplicate, true)
  const [left, right] = await Promise.all([inspectHistory(first, 0), inspectHistory(second, 1)])
  assert.deepEqual(left, right, "Published events differ by seat")
  await replay(root, [first, second])
  await branches(root, a, first)
}

async function branches(root: string, token: string, source: Client) {
  const log = await admin(root + "/log")
  await denied("/worlds/import", token, { log })
  await denied(root + "/fork", token, {})
  await admin(root + "/fork", { cursor: { tick: 2, seat: 0, index: 0 } }, 400)
  await admin("/worlds/import", { log, cursor: { tick: 0, seat: 0 } }, 400)
  const imported = created.parse(await admin("/worlds/import", { log }, 201))
  const branch = "/worlds/" + imported.id
  await denied(branch + "/mcp", token, { jsonrpc: "2.0", id: 1, method: "tools/list" })
  assert.deepEqual(await admin(branch + "/log"), log)
  const child = new Client({ name: "resumed", version: "1" })
  try {
    await connect(child, branch, imported.tokens[0])
    await inspectHistory(child, 0)
    await read(child, 0, 2)
    await call(child, "submit_plan", { tick: 2, actions: [loan, loan] })
    await step(branch, 2)
    const cut = created.parse(
      await admin(branch + "/fork", { cursor: { tick: 2, seat: 0, index: 0 } }, 201),
    )
    const shortened = journal.parse(await admin("/worlds/" + cut.id + "/log"))
    assert.equal(shortened.tick, 3)
    assert.deepEqual(shortened.steps[2], [{ seat: 0, tick: 2, actions: [loan] }])
    await read(source, 0, 2)
    assert.deepEqual(await admin(root + "/log"), log)
  } finally {
    await child.close()
  }
}

async function scenarioSmoke() {
  const spec = readWorld("worlds/estuary.yaml")
  const invalid = { ...spec, setup: { ...spec.setup, sites: [] } }
  await admin("/worlds", invalid, 400)
  const { id, tokens } = z
    .object({ id: z.string(), tokens: z.tuple([z.string(), z.string(), z.string()]) })
    .parse(await admin("/worlds", spec, 201))
  const root = "/worlds/" + id
  const client = new Client({ name: "estuary", version: "1" })
  try {
    await connect(client, root, tokens[0])
    const catalog = await call(client, "catalog")
    assert(catalog)
    assert.deepEqual(catalog.sites, ["ridge", "junction", "port"])
    assert(!("firms" in catalog) && !("interventions" in catalog))
    const shipment = {
      type: "ship",
      site: "ridge",
      to: "junction",
      good: "grain",
      quantity: 10,
      carrier: 2,
      maxFee: 120,
    } as const
    await call(client, "submit_plan", { tick: 0, actions: [shipment] })
    await step(root, 0)
    const frame = await call(client, "observe")
    const log = z.object({ initial: z.unknown() }).parse(await admin(root + "/log"))
    assert.deepEqual(log.initial, spec)
    const w = Effect.runSync(advance(materialize(spec), [{ seat: 0, tick: 0, actions: [shipment] }]))
    assert.deepEqual(frame, observe(w, 0))
    assert(w.events.some((e) => e.kind === "arrival" && e.site === "junction"))
  } finally {
    await client.close()
  }
}

async function physicalReplay() {
  const spec = readWorld("worlds/roundtrip.yaml")
  const { id, tokens } = created.parse(await admin("/worlds", spec, 201))
  const root = "/worlds/" + id
  const client = new Client({ name: "physical-replay", version: "1" })
  try {
    await connect(client, root, tokens[0])
    let local = materialize(spec)
    for (const [tick, actions] of trace.entries()) {
      await call(client, "submit_plan", { tick, actions })
      await step(root, tick)
      local = Effect.runSync(advance(local, [{ seat: 0, tick, actions }]))
      assert.deepEqual(await call(client, "observe"), observe(local, 0))
    }
    const truck = local.trucks[0]
    assert(truck)
    assert.deepEqual(
      [truck.site, truck.odometerKm, truck.fuelLitres, truck.conditionBps],
      ["mill", 202, 0, 9980],
    )
    assert.equal(local.firms[0]?.cash, 7297)
    assert.equal(local.firms[0].depots.town?.stock[0]?.quantity, 8)
    assert.equal(local.firms[0].depots.mill?.machines.mill?.[0]?.activeTicks, 2)
    const exported = await admin(root + "/log")
    assert.deepEqual(Effect.runSync(replayWorld(exported)), local)
    const log = z.object({ initial: z.unknown(), steps: z.unknown() }).parse(exported)
    assert.deepEqual(log.initial, spec)
    assert.deepEqual(
      log.steps,
      trace.map((actions, tick) => [{ seat: 0, tick, actions }]),
    )
  } finally {
    await client.close()
  }
}

async function rotationReplay() {
  const spec = readWorld("worlds/rotation.yaml")
  const { id, tokens } = created.parse(await admin("/worlds", spec, 201))
  const root = "/worlds/" + id
  const owner = new Client({ name: "grower", version: "1" })
  const peer = new Client({ name: "observer", version: "1" })
  try {
    await Promise.all([connect(owner, root, tokens[0]), connect(peer, root, tokens[1])])
    const site = "terrace"
    const plot = { site, slot: 0, asset: "field" }
    const actions = [
      { type: "sample_soil", ...plot },
      { type: "fertilize", ...plot, grams: 100 },
      { type: "start", site, recipe: "pulse", water: 0, slot: 0 },
      { type: "start", site, recipe: "picking", slot: 0 },
    ]
    await call(owner, "submit_plan", { tick: 0, actions })
    // Cross the journal's 128-tick page boundary with a live crop.
    for (let tick = 0; tick < 129; tick++) await step(root, tick)
    await call(owner, "submit_plan", { tick: 129, actions: [{ type: "inspect", job: 1 }] })
    await step(root, 129)
    const snapshot = Effect.runSync(replayWorld(await admin(root + "/log")))
    assert.equal(snapshot.tick, 130)
    assert.equal(snapshot.jobs.length, 1)
    assert(snapshot.jobs[0]?.reading)
    const ownerView = observe(snapshot, 0)
    assert(ownerView.plots[0]?.sample)
    assert.deepEqual(await call(owner, "observe"), ownerView)
    const peerView = await call(peer, "observe")
    assert.deepEqual(peerView?.plots, [])
    const frames = history.parse(await call(peer, "history", { after: 0, limit: 2 }))
    assert(frames.ticks.every((frame) => frame.events.every((e) => e.seat === null)))
  } finally {
    await Promise.all([owner.close(), peer.close()])
  }
}
async function marketReplay() {
  const spec = readWorld("worlds/harvest.yaml")
  const { id, tokens } = z
    .object({ id: z.string(), tokens: z.tuple([z.string(), z.string(), z.string()]) })
    .parse(await admin("/worlds", spec, 201))
  const root = "/worlds/" + id
  const grower = new Client({ name: "grower", version: "1" })
  const mill = new Client({ name: "mill", version: "1" })
  try {
    await Promise.all([connect(grower, root, tokens[0]), connect(mill, root, tokens[1])])
    const catalog = await call(grower, "catalog")
    assert(catalog && catalog.fertilizerSource === "inventory" && !("indices" in catalog))
    const purchase = await submitPurchase(grower, mill)
    let w = materialize(spec)
    for (let tick = 0; tick < 8; tick++) {
      const batch = harvestPlans(tick)
      for (const { seat, actions } of batch)
        await call(seat === 0 ? grower : mill, "submit_plan", { tick, actions })
      await step(root, tick)
      w = Effect.runSync(advance(w, batch))
      assert.deepEqual(await call(grower, "observe"), observe(w, 0))
      assert.deepEqual(await call(mill, "observe"), observe(w, 1))
    }
    assert.equal((await call(grower, "office_submit", purchase))?.duplicate, true)
    await call(grower, "office_document", { app: "erp", id: "s0-erp-0-stock" }, true)
    assert.equal(w.firms[0]?.cash, 11890)
    assert.deepEqual(Effect.runSync(replayWorld(await admin(root + "/log"))), w)
  } finally {
    await Promise.all([grower.close(), mill.close()])
  }
}
async function officeReplay() {
  const { id, tokens } = created.parse(await admin("/worlds", readWorld("worlds/claim.yaml"), 201))
  const root = "/worlds/" + id
  const grower = new Client({ name: "grower", version: "1" })
  try {
    await connect(grower, root, tokens[0])
    await verifyOffice(grower)
    await fileSeason(grower, root)
    const screen = await call(grower, "office_open")
    assert.equal(screen?.status, "paid")
    assert.equal(screen.cashCents, 15500)
    const replayed = Effect.runSync(replayWorld(await admin(root + "/log")))
    assert.deepEqual(await call(grower, "observe"), observe(replayed, 0))
    assert.equal(screen.scope, id)
    assert.deepEqual(screen, { ...officeScreen(replayed, 0, "desk", false), scope: id })
    console.log("Local farm office, private records and settlement replay passed at tick 460.")
  } finally {
    await grower.close()
  }
}
await officeReplay()
await marketReplay()
await rotationReplay()
await physicalReplay()
await scenarioSmoke()
const first = new Client({ name: "acreworld-borrower", version: "1" })
const second = new Client({ name: "acreworld-neighbor", version: "1" })
try {
  await run(first, second)
  console.log(
    "Local MCP checks passed for authorization, concurrency, markets, freight and 130-tick plot replay.",
  )
} finally {
  await Promise.all([first.close(), second.close()])
}

async function verifyOffice(grower: Client) {
  const uri = "ui://acreworld/farm-office-v1.html"
  const meta = (await grower.listTools()).tools.find((tool) => tool.name === "office_open")?._meta
  assert.equal(meta?.["ui/resourceUri"], uri)
  const resource = (await grower.readResource({ uri })).contents[0]
  assert.equal(resource?.mimeType, "text/html;profile=mcp-app")
  assert("text" in resource && resource.text.includes("<script>"))
  const doc = await grower.callTool({ name: "office_document", arguments: { id: "s0-terms" } })
  assert.match(textBlock.parse(doc.content)[0].text, /^# Cereal yield cover/)
  await call(grower, "office_document", { id: "s1-terms" }, true)
}
async function fileSeason(grower: Client, root: string) {
  const schedule = forms("logger")
  for (let tick = 0; tick < 460; tick++) {
    const form = schedule.get(tick)
    if (form) {
      const screen = await call(grower, "office_open", { page: form.page })
      assert(screen && screen.page === form.page && screen.tick === tick && screen.pending === false)
      const input = { form, tick, revision: screen.revision, signed: true }
      await call(grower, "office_submit", { ...input, revision: 0 }, true)
      await call(grower, "office_submit", input)
      assert.equal((await call(grower, "office_submit", input))?.duplicate, true)
      assert.equal((await call(grower, "office_open"))?.pending, true)
    }
    if (tick === 8) await call(grower, "submit_plan", { tick, actions: [plant] })
    await step(root, tick)
  }
}

async function submitPurchase(grower: Client, mill: Client) {
  const app = "erp"
  const page = "purchase"
  const desk = await call(grower, "office_open", { app, page })
  assert.equal(desk?.app, app)
  await call(grower, "office_open", { app: "insurance" }, true)
  const id = "s0-erp-0-stock"
  await call(mill, "office_document", { app, id }, true)
  await call(grower, "office_document", { app: "dispatch", id }, true)
  const [purchase, ...alongside] = harvestPlans(0)[0]?.actions ?? []
  assert(purchase?.type === "buy")
  const { site, good, quantity, limit } = purchase
  const form = { page, site, good, quantity, limit }
  const input = { app, tick: 0, revision: 0, signed: true, form, alongside }
  await call(grower, "office_submit", { ...input, form: { ...form, type: "sell" } }, true)
  await call(grower, "office_submit", { ...input, app: "dispatch" }, true)
  await call(grower, "office_submit", input)
  assert.equal((await call(grower, "office_open", { app: "dispatch" }))?.pending, true)
  await call(grower, "submit_plan", { tick: 0, actions: [] }, true)
  return input
}
