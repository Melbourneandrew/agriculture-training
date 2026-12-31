import { Schema } from "effect"
import { channel } from "./board-read.ts"

const id = Schema.String.check(Schema.isPattern(/^[1-9][0-9]{0,18}$/u))
export const queue = Schema.Struct({
  cursor: Schema.NullOr(Schema.String),
  tasks: Schema.Array(Schema.Struct({ message: Schema.Unknown })).check(Schema.isMaxLength(25)),
})
const candidate = Schema.Struct({
  id,
  channel: Schema.Literal(channel),
  text: Schema.String.check(Schema.isMaxLength(8192)),
  deleted: Schema.Literal(false),
  editedAt: Schema.Null,
  replyTo: Schema.Null,
  by: Schema.Struct({ principal: Schema.String, actor: Schema.String }),
  author: Schema.Struct({ verified: Schema.Literal(true) }),
  task: Schema.Struct({
    owner: Schema.String,
    state: Schema.Literal("ready"),
    by: Schema.String,
    for: Schema.Null,
  }),
})

export function admit(input: unknown, owner: string) {
  const m = Schema.decodeUnknownOption(candidate)(input)
  if (m._tag === "None") return
  const { by, task, id, text } = m.value
  if (!owner || by.principal !== owner || task.owner !== owner || task.by !== by.actor) return
  if (by.actor !== owner && by.actor !== owner + "+codex") return
  return text.trim() ? { id, text } : undefined
}
