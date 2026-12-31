import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js"
import { z } from "zod"
import type { WorldStore } from "./storage.ts"
import html from "../../tmp/office.html"

const app = z.string().min(1).max(48).optional()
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
    { mimeType, description: "Business software for insurance, operations and logistics." },
    () => ({
      contents: [{ uri, mimeType, text: html }],
    }),
  )
  server.registerTool(
    "office_open",
    {
      description:
        "Open private business software. Omit app to discover installed applications. Supply app and page to navigate. Pass the same app to office_document and office_submit.",
      inputSchema: z.strictObject({ app, page: z.string().min(1).max(48).optional() }),
      annotations: readOnly,
      _meta: { ui: { resourceUri: uri }, "ui/resourceUri": uri },
    },
    ({ app, page = "desk" }) =>
      safe(async () => {
        const view = await world.office(seat, page, app)
        if (!view) return message("Unknown application or screen for this world.", true)
        const screen = { ...view, scope: world.id.toString() }
        return { ...message(JSON.stringify(screen)), structuredContent: screen }
      }),
  )
  server.registerTool(
    "office_document",
    {
      description:
        "Read this seat’s document or current report as Markdown using app and ID from office_open.",
      inputSchema: z.strictObject({ app, id: z.string().min(1).max(96) }),
      annotations: readOnly,
    },
    ({ app, id }) =>
      safe(async () => {
        const doc = await world.document(seat, id, app)
        return doc ? message(doc) : message("Document unavailable.", true)
      }),
  )
  server.registerTool(
    "office_submit",
    {
      description:
        "Sign and queue one simulated office form for the current plan. Use app, tick and revision from office_open. Include form.page and its fields. Optional alongside actions run afterward in the same plan. Acceptance of a plan does not imply approval. Check after the step.",
      annotations: { readOnlyHint: false, openWorldHint: false },
      inputSchema: z.strictObject({
        app,
        tick: z.int().nonnegative(),
        revision: z.int().nonnegative(),
        signed: z.literal(true),
        form: z.record(z.string(), z.unknown()),
        alongside: z.array(z.record(z.string(), z.unknown())).max(23).optional(),
      }),
    },
    ({ app, tick, revision, signed, form, alongside = [] }) =>
      safe(async () => {
        const answer = await world.submitOffice(seat, {
          ...(app ? { app } : {}),
          tick,
          revision,
          signed,
          form,
          alongside,
        })
        return message(JSON.stringify(answer), !answer.ok)
      }),
  )
}
