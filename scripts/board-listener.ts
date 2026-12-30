import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"
import { ResourceUpdatedNotificationSchema } from "@modelcontextprotocol/sdk/types.js"
import { resolve } from "node:path"

const uri = "board://agriculture-training/tasks"
type Trigger = "startup" | "reconcile" | "mcp"
export async function listen(scan: (trigger: Trigger) => Promise<void>) {
  const client = new Client({ name: "agriculture-research", version: "1.0.0" })
  let pending: Trigger | undefined
  let running = false
  let closed = false
  // One active scan and one coalesced wake. Never enqueue the event payload.
  async function drain() {
    running = true
    try {
      while (pending && !closed) {
        const reason = pending
        pending = undefined
        await scan(reason)
      }
    } finally {
      running = false
    }
  }
  function wake(reason: Trigger) {
    if (pending !== "mcp") pending = reason
    if (!running) void drain()
  }
  const end = Promise.withResolvers<undefined>()
  client.onclose = () => {
    closed = true
    end.resolve(undefined)
  }
  client.setNotificationHandler(ResourceUpdatedNotificationSchema, ({ params }) => {
    if (params.uri === uri) wake("mcp")
  })
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [resolve("events.mjs")],
    env: { PATH: "/usr/bin:/bin" },
    stderr: "ignore",
  })
  await client.connect(transport)
  await client.subscribeResource({ uri })
  wake("startup")
  const recovery = setInterval(() => {
    wake("reconcile")
  }, 300000)
  await end.promise
  clearInterval(recovery)
}
