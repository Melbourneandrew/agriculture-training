// Read-only check against a disposable local Riverbend Worker.
import assert from "node:assert/strict"
import { setTimeout as wait } from "node:timers/promises"

const origin = "http://127.0.0.1:8858"
const token = process.env.RIVERBEND_TOKEN
if (!token || /[^!-~]/u.test(token)) throw new Error("Set RIVERBEND_TOKEN for local Wrangler")
const observe = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: { name: "observe", arguments: {} },
})

async function request(
  path: `/api/journal?before=${string}` | "/api/observer" | "/mcp",
  status: number,
  post = false,
  auth = false,
) {
  const headers = new Headers({ Accept: "application/json, text/event-stream" })
  if (auth) headers.set("Authorization", "Bearer " + String(token))
  if (post) headers.set("Content-Type", "application/json")
  const response = await fetch(origin + path, {
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    ...(post ? { method: "POST", body: observe } : {}),
  })
  assert.equal(response.status, status, path + " returned HTTP " + String(response.status))
  if (status !== 200) {
    await response.body?.cancel()
    return null
  }
  return read(response)
}

async function read(response: Response) {
  const reader = response.body?.getReader()
  assert(reader, "Missing response body")
  let bytes = 0,
    text = ""
  const decoder = new TextDecoder()
  try {
    for (let i = 0; i < 1024; i++) {
      const chunk = await reader.read()
      if (chunk.done) return parse(text + decoder.decode())
      bytes += chunk.value.byteLength
      if (bytes > 4 * 1024 * 1024) break
      text += decoder.decode(chunk.value, { stream: true })
    }
    throw new Error("Oversized response")
  } finally {
    await reader.cancel()
  }
}

function parse(text: string): unknown {
  if (text.includes(String(token))) throw new Error("Credential echoed in response")
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new Error("Expected JSON response")
  }
}

function record(value: unknown): Record<string, unknown> {
  assert(value && typeof value === "object" && !Array.isArray(value), "Expected an object")
  return value as Record<string, unknown>
}

function tick(data: unknown) {
  const t = record(data)["tick"]
  assert(typeof t === "number" && Number.isSafeInteger(t) && t >= 0, "Invalid tick")
  return t
}

async function snapshot() {
  const data = record(await request("/api/observer", 200))
  for (const key of ["plots", "history", "log"]) assert(Array.isArray(data[key]), "Missing " + key)
  assert(data["receipts"] && typeof data["receipts"] === "object", "Missing plot receipts")
  for (const k of ["seed", "initial", "steps"]) assert(!(k in data), "Private world data present")
  return tick(data)
}

async function participant() {
  const rpc = record(await request("/mcp", 200, true, true))
  const content = record(rpc["result"])["content"]
  assert(Array.isArray(content), "Missing MCP content")
  const text = record(content[0])["text"]
  assert(typeof text === "string", "Missing observation")
  return tick(parse(text))
}

async function journalPage(before: number) {
  const result = record(await request(`/api/journal?before=${String(before)}`, 200))
  const entries = result["entries"]
  assert(Array.isArray(entries) && entries.length > 0)
  const cursor = Math.max(0, before - 64)
  assert.equal(result["before"], cursor)
  for (const e of entries) {
    const seat = record(e)["seat"]
    assert(seat === 0 || seat === null)
    assert(tick(e) >= cursor && tick(e) < before)
  }
  return entries as unknown[]
}
const start = await snapshot()
await request("/api/journal?before=-1", 400)
await request("/api/journal?before=1", 405, true)
const pinned = await journalPage(start)
await request("/api/observer", 405, true)
await request("/mcp", 401, true)
await wait(4000)
const shared = await participant()
const end = await snapshot()
assert.deepEqual(await journalPage(start), pinned, "Pinned events moved while clock advanced")
assert(start < shared && shared <= end, "Expected both views to share an advancing clock")
console.log(
  "Local observer and authenticated MCP agree on advancing Riverbend ticks",
  start,
  shared,
  end,
)
