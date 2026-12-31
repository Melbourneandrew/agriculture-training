import { campaign, pilot, slots } from "./campaign.ts"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import {
  ResourceUpdatedNotificationSchema,
  SubscribeRequestSchema,
} from "@modelcontextprotocol/sdk/types.js"
import { Schema } from "effect"
import { events, readPage } from "./board-read.ts"
import { admit, queue } from "./board-admission.ts"

const uri = "board://agriculture-training/tasks"
const page = Schema.Struct({
  cursor: Schema.String.check(Schema.isPattern(/^[0-9]{1,20}$/u)),
  events: Schema.Array(Schema.Struct({ type: Schema.String })).check(Schema.isMaxLength(1024)),
})
async function notify() {
  const [left, right] = InMemoryTransport.createLinkedPair()
  const server = new McpServer(
    { name: "board", version: "1" },
    { capabilities: { resources: { subscribe: true } } },
  )
  const client = new Client({ name: "research", version: "1" })
  const state = { subscribed: false, received: false }
  server.server.setRequestHandler(SubscribeRequestSchema, ({ params }) => {
    state.subscribed = params.uri === uri
    return {}
  })
  client.setNotificationHandler(ResourceUpdatedNotificationSchema, ({ params }) => {
    state.received = params.uri === uri
  })
  try {
    await server.connect(left)
    await client.connect(right)
    await client.subscribeResource({ uri })
    if (state.subscribed) await server.server.sendResourceUpdated({ uri })
    await Promise.resolve()
    if (!state.received) throw new Error("MCP notification failed")
  } finally {
    await client.close()
    await server.close()
  }
}
async function eligible(s: DurableObjectStorage, owner: string) {
  const found = new Map<string, { id: string; text: string }>()
  const params = new URLSearchParams({ owner })
  for (let i = 0; i < 8; i++) {
    const data = Schema.decodeUnknownSync(queue)(await readPage("tasks", params))
    for (const row of data.tasks) {
      const job = admit(row.message, owner)
      if (job && !(await s.get("job:" + job.id))) found.set(job.id, job)
    }
    if (found.size >= slots || data.tasks.length < 25 || !data.cursor) break
    params.set("after", data.cursor)
  }
  return fill(s, found)
}
async function fill(s: DurableObjectStorage, found: Map<string, { id: string; text: string }>) {
  const jobs: { id: string; text: string; module?: string }[] = Array.from(found.values()).slice(
    0,
    slots,
  )
  const seen = await s.list({ prefix: "job:study-", limit: campaign.length })
  for (const topic of campaign) {
    if (jobs.length === slots) break
    if (!seen.has("job:" + topic.id)) jobs.push(topic)
  }
  if (seen.size === campaign.length && jobs.length < slots && !(await s.get("job:" + pilot.id)))
    jobs.push(pilot)
  return jobs
}
export async function pump(s: DurableObjectStorage, owner: string, probe: boolean) {
  const previous = probe ? "" : ((await s.get<string>("cursor")) ?? "")
  const current = Schema.decodeUnknownSync(page)(await events(previous))
  const changed = !previous || current.events.some((e) => e.type.startsWith("task."))
  if (!changed) {
    if (previous !== current.cursor) await s.put("cursor", current.cursor)
    return []
  }
  await notify()
  const jobs = await eligible(s, owner)
  await s.put("feed", {
    cursor: current.cursor,
    trigger: "mcp",
    time: Date.now(),
    eligible: jobs.length,
  })
  if (probe) return []
  const day = new Date().toISOString().slice(0, 10)
  const count = (await s.get<number>("quota:" + day)) ?? 0
  const batch = jobs.slice(0, Math.max(0, campaign.length + 1 - count))
  const writes: Record<string, string | number> = { ["quota:" + day]: count + batch.length }
  writes.cursor = batch.length === slots ? "" : current.cursor
  for (const job of batch) writes["job:" + job.id] = "started"
  await s.put(writes)
  return batch
}
