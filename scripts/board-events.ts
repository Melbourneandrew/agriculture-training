import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import {
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  SubscribeRequestSchema,
  UnsubscribeRequestSchema,
} from "@modelcontextprotocol/sdk/types.js"
import { Schema } from "effect"
import { setTimeout as pause } from "node:timers/promises"
import { events } from "./board-read.ts"

const uri = "board://agriculture-training/tasks"
const page = Schema.Struct({
  cursor: Schema.String.check(Schema.isPattern(/^[0-9]{1,20}$/u)),
  events: Schema.Array(Schema.Struct({ type: Schema.String })).check(Schema.isMaxLength(1024)),
})
const mcp = new McpServer(
  { name: "agriculture-board-events", version: "1.0.0" },
  { capabilities: { resources: { subscribe: true } } },
)
const server = mcp.server
const resource = { uri, name: "Agriculture task feed cursor", mimeType: "application/json" }
let cursor = ""
const session = { subscribed: false }
function isSubscribed() {
  return session.subscribed
}
function check(value: string) {
  if (value !== uri) throw new Error("Unknown Board resource")
}
server.setRequestHandler(ListResourcesRequestSchema, () => ({ resources: [resource] }))
server.setRequestHandler(ReadResourceRequestSchema, ({ params }) => {
  check(params.uri)
  return { contents: [{ uri, mimeType: resource.mimeType, text: JSON.stringify({ cursor }) }] }
})
server.setRequestHandler(UnsubscribeRequestSchema, ({ params }) => {
  check(params.uri)
  session.subscribed = false
  return {}
})
server.setRequestHandler(SubscribeRequestSchema, ({ params }) => {
  check(params.uri)
  session.subscribed = true
  return {}
})
process.stdin.once("end", () => process.exit(0))
server.onclose = () => process.exit(0)
await server.connect(new StdioServerTransport())
// A fresh subscription reconciles after taking the high-water mark, closing the startup race.
// Bound each session. launchd restarts the pair after disconnect or a sustained outage.
for (let i = 0; i < 4096; i++) {
  if (!session.subscribed) {
    await pause(500)
    continue
  }
  const current = Schema.decodeUnknownSync(page)(await events(cursor))
  const changed = !cursor || current.events.some((e) => e.type.startsWith("task."))
  cursor = current.cursor
  if (changed && isSubscribed()) await server.sendResourceUpdated({ uri })
  await pause(1000)
}
await server.close()
