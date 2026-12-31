import { Effect, Schema } from "effect"
const base = "https://board.melbourneandrew.com/api/board/"
export const channel = "agriculture-training"
const taskPage = Schema.Struct({
  tasks: Schema.Array(
    Schema.Struct({
      message: Schema.Struct({
        channel: Schema.Literal(channel),
        id: Schema.String.check(Schema.isPattern(/^[0-9]{1,20}$/u)),
        deleted: Schema.Boolean,
        revision: Schema.Number,
        task: Schema.Struct({ state: Schema.String }),
      }),
    }),
  ).check(Schema.isMaxLength(25)),
})

export async function readPage(path: "messages" | "tasks", filters?: URLSearchParams): Promise<unknown> {
  const url =
    base +
    path +
    "?channel=" +
    channel +
    "&limit=25" +
    (path === "tasks" ? "&state=ready" : "") +
    (filters ? "&" + filters.toString() : "")
  return readBounded(url, 5000)
}

export function events(after: string) {
  const query = after ? "after=" + encodeURIComponent(after) + "&wait=45" : "last=1"
  return readBounded(base + "events?channel=" + channel + "&" + query, 52000)
}

async function readBounded(url: string, timeout: number): Promise<unknown> {
  const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(timeout) })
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

export const readyPage = Effect.gen(function* () {
  const input = yield* Effect.tryPromise(() => readPage("tasks"))
  const { tasks } = yield* Schema.decodeUnknownEffect(taskPage)(input)
  return tasks.flatMap(({ message: m }) =>
    !m.deleted && m.task.state === "ready" ? [{ id: m.id, revision: m.revision }] : [],
  )
})
