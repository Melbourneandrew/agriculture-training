import type { WorldStore } from "./storage.ts"

// Freeze the high-water mark once. A growing live journal cannot change the
// subset already committed when this export began. Preserve the JSON wire shape.
export async function exportLog(world: DurableObjectStub<WorldStore>): Promise<Response> {
  const header = await world.logHeader()
  if (!header.ok) return Response.json(header, { status: 404, headers: { "cache-control": "no-store" } })
  const encode = new TextEncoder()
  let cursor = 0
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encode.encode(JSON.stringify(header).slice(0, -1) + ',"steps":['))
    },
    async pull(controller) {
      if (cursor === header.tick) {
        controller.enqueue(encode.encode("]}"))
        controller.close()
        return
      }
      const end = Math.min(cursor + 128, header.tick)
      const steps = await world.committedPlans(cursor, end)
      controller.enqueue(encode.encode((cursor ? "," : "") + JSON.stringify(steps).slice(1, -1)))
      cursor = end
    },
  })
  return new Response(stream, {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  })
}
