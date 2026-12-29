import index from "../research/index.md"
import { recommend } from "./research-schedule.ts"
import { Effect, Schema } from "effect"

const channel = "agriculture-training"
const url = "https://board.melbourneandrew.com/api/board/messages?channel=" + channel + "&limit=25"
const page = Schema.Struct({
  cursor: Schema.String,
  messages: Schema.Array(
    Schema.Struct({
      channel: Schema.Literal(channel),
      id: Schema.NonEmptyString,
      text: Schema.String.check(Schema.isMaxLength(16384)),
      deleted: Schema.Boolean,
      replyTo: Schema.NullOr(Schema.String),
    }),
  ).check(Schema.isMaxLength(25)),
})

async function readPage(): Promise<unknown> {
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) })
  if (!response.ok || !response.body) throw new Error("Board unavailable")
  const reader = response.body.getReader()
  let body = ""
  let bytes = 0
  const decoder = new TextDecoder("utf-8", { fatal: true })
  try {
    for (let i = 0; i < 256; i++) {
      const chunk = await reader.read()
      if (chunk.done) return JSON.parse(body + decoder.decode()) as unknown
      bytes += chunk.value.length
      if (bytes > 262144) throw new Error("Page too large")
      body += decoder.decode(chunk.value, { stream: true })
    }
    throw new Error("Too many chunks")
  } finally {
    await reader.cancel()
  }
}

const preview = Effect.gen(function* () {
  const input = yield* Effect.tryPromise(readPage)
  const { messages } = yield* Schema.decodeUnknownEffect(page)(input)
  const references = new Set<string>()
  for (const message of messages) {
    if (message.deleted || message.replyTo !== null) continue
    const match = /^factory ([a-z][a-z0-9/-]{0,63})$/u.exec(message.text.trim())
    if (match?.[1]) references.add(match[1])
  }
  return { sampled: messages.length, references }
})

export default {
  async scheduled(controller: ScheduledController) {
    const state = await Effect.runPromise(
      preview.pipe(
        Effect.match({
          onSuccess: ({ references }) => ({ references, board: "available" }),
          onFailure: () => ({ references: new Set<string>(), board: "unavailable" }),
        }),
      ),
    )
    console.log(
      JSON.stringify({
        board: state.board,
        ...recommend(index, controller.scheduledTime, state.references),
      }),
    )
  },
  async fetch(request: Request) {
    if (request.method !== "GET" || new URL(request.url).pathname !== "/preview")
      return new Response(null, { status: 404 })
    return Effect.runPromise(
      preview.pipe(
        Effect.match({
          onSuccess: ({ sampled, references }) =>
            Response.json({
              channel,
              sampled,
              distinctReferences: references.size,
              suggestion: recommend(index, Date.now(), references),
            }),
          onFailure: () => Response.json({ error: "Board read failed" }, { status: 502 }),
        }),
      ),
    )
  },
} satisfies ExportedHandler
