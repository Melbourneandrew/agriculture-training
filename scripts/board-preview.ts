import index from "../research/index.md"
import { recommend } from "./research-schedule.ts"
import { Effect, Schema } from "effect"

import { channel, readPage, readyPage } from "./board-read.ts"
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

const messagesPage = Effect.gen(function* () {
  const input = yield* Effect.tryPromise(() => readPage("messages"))
  const { messages } = yield* Schema.decodeUnknownEffect(page)(input)
  const references = new Set<string>()
  for (const message of messages) {
    if (message.deleted || message.replyTo !== null) continue
    const match = /^factory ([a-z][a-z0-9/-]{0,63})$/u.exec(message.text.trim())
    if (match?.[1]) references.add(match[1])
  }
  return { sampled: messages.length, references }
})

const preview = Effect.gen(function* () {
  const [posts, ready] = yield* Effect.all(
    [
      messagesPage.pipe(Effect.orElseSucceed(() => null)),
      readyPage.pipe(Effect.orElseSucceed(() => null)),
    ],
    { concurrency: 2 },
  )
  return {
    board: posts && ready ? "available" : posts || ready ? "degraded" : "unavailable",
    sampled: posts?.sampled ?? 0,
    references: posts?.references ?? new Set<string>(),
    ready: (ready ?? []).map((m) => m.id),
  }
})
export default {
  async scheduled(controller: ScheduledController) {
    const state = await Effect.runPromise(preview)
    console.log(
      JSON.stringify({
        board: state.board,
        ...recommend(index, controller.scheduledTime, state.references, state.ready),
      }),
    )
  },
  async fetch(request: Request) {
    if (request.method !== "GET" || new URL(request.url).pathname !== "/preview")
      return new Response(null, { status: 404 })
    const state = await Effect.runPromise(preview)
    return Response.json(
      {
        channel,
        board: state.board,
        sampled: state.sampled,
        distinctReferences: state.references.size,
        ready: state.ready,
        suggestion: recommend(index, Date.now(), state.references, state.ready),
      },
      { status: state.board === "unavailable" ? 502 : 200 },
    )
  },
} satisfies ExportedHandler
