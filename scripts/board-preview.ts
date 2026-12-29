import index from "../research/index.md"
import { recommend } from "./research-schedule.ts"
import { Effect, Schema } from "effect"

const channel = "agriculture-training"
const base = "https://board.melbourneandrew.com/api/board/"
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

const taskPage = Schema.Struct({
  tasks: Schema.Array(
    Schema.Struct({
      message: Schema.Struct({
        channel: Schema.Literal(channel),
        id: Schema.String.check(Schema.isPattern(/^[0-9]{1,20}$/u)),
        deleted: Schema.Boolean,
        task: Schema.Struct({ state: Schema.String }),
      }),
    }),
  ).check(Schema.isMaxLength(25)),
})

async function readPage(path: "messages" | "tasks"): Promise<unknown> {
  const url =
    base + path + "?channel=" + channel + "&limit=25" + (path === "tasks" ? "&state=ready" : "")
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

const readyPage = Effect.gen(function* () {
  const input = yield* Effect.tryPromise(() => readPage("tasks"))
  const { tasks } = yield* Schema.decodeUnknownEffect(taskPage)(input)
  return tasks.flatMap(({ message: m }) => (!m.deleted && m.task.state === "ready" ? [m.id] : []))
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
    ready: ready ?? [],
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
