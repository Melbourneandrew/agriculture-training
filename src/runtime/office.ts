import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import { z } from "zod"
import { pages } from "../engine.ts"
import type { WorldStore } from "./storage.ts"
import html from "../../tmp/office.html"

const uri = "ui://acreworld/farm-office-v1.html"
const mimeType = "text/html;profile=mcp-app"
const readOnly = { readOnlyHint: true, openWorldHint: false }
function message(text: string, isError = false): CallToolResult {
  return { content: [{ type: "text", text }], isError }
}
async function safe(read: () => Promise<CallToolResult>) {
  try {
    return await read()
  } catch {
    return message("Office request failed. Check the current desk before retrying.", true)
  }
}
export function registerOffice(server: McpServer, world: DurableObjectStub<WorldStore>, seat: number) {
  server.registerResource(
    "farm-office",
    uri,
    { mimeType, description: "Farm records, equipment and insurance forms." },
    () => ({
      contents: [{ uri, mimeType, text: html }],
    }),
  )
  server.registerTool(
    "office_open",
    {
      description:
        "Open a private farm office screen. The desk lists available pages and document IDs. Use office_document to read records and office_submit to queue a signed form.",
      inputSchema: z.strictObject({ page: z.enum(pages).optional() }),
      annotations: readOnly,
      _meta: { ui: { resourceUri: uri }, "ui/resourceUri": uri },
    },
    ({ page = "desk" }) =>
      safe(async () => {
        const view = await world.office(seat, page)
        if (!view) return message("Office unavailable for this world or ruleset.", true)
        return { ...message(JSON.stringify(view)), structuredContent: { ...view } }
      }),
  )
  server.registerTool(
    "office_document",
    {
      description:
        "Read one of this seat's issued records in plain Markdown. Use the ID from office_open.",
      inputSchema: z.strictObject({ id: z.string().min(1).max(56) }),
      annotations: readOnly,
    },
    ({ id }) =>
      safe(async () => {
        const doc = await world.document(seat, id)
        return doc ? message(doc) : message("Document unavailable.", true)
      }),
  )
  server.registerTool(
    "office_submit",
    {
      description:
        "Sign and queue one simulated office form for the current plan. Use tick and revision from office_open. Include form.page and its fields. Optional alongside actions run afterward in the same plan. Acceptance of a plan does not imply approval. Check after the step.",
      annotations: { readOnlyHint: false, openWorldHint: false },
      inputSchema: z.strictObject({
        tick: z.int().nonnegative(),
        revision: z.int().nonnegative(),
        signed: z.literal(true),
        form: z.record(z.string(), z.unknown()),
        alongside: z.array(z.record(z.string(), z.unknown())).max(23).optional(),
      }),
    },
    ({ tick, revision, signed, form, alongside = [] }) =>
      safe(async () => {
        const answer = await world.submit(seat, tick, [
          { type: "office", revision, signed, form },
          ...alongside,
        ])
        return message(JSON.stringify(answer), !answer.ok)
      }),
  )
}
