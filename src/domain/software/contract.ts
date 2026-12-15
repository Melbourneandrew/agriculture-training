// Participant-side software projects current state and prepares commands.
// Only the simulation can issue persistent records or change business state.
import { Schema } from "effect"
import { document, type Document } from "../documents.ts"
import type { Action, Plan } from "../catalog.ts"
import type { Setup } from "../setup.ts"
import { observe } from "../views.ts"
import type { World } from "../world.ts"

export type View = ReturnType<typeof observe>
export interface Workspace {
  revision: number
  status: string
  documents: readonly Document[]
  feedback: string
}
export type Field = {
  key: string
  label: string
  kind: "text" | "number"
  options?: readonly string[] | "sites"
}
export const formRequest = Schema.Struct({
  tick: Schema.Natural,
  revision: Schema.Natural,
  signed: Schema.Literal(true),
  form: Schema.Record(Schema.String, Schema.Unknown),
  app: Schema.optionalKey(Schema.String),
  alongside: Schema.optionalKey(Schema.Array(Schema.Unknown).check(Schema.isMaxLength(23))),
})
export type Request = typeof formRequest.Type
export type Screen = {
  title: string
  help: string
  fields: readonly Field[]
  command?: Action["type"]
  compile?: (input: Request) => unknown
}
export interface Application {
  id: string
  title: string
  pages: Readonly<Record<string, Screen>> & { desk: Screen }
  available: (setup: Setup) => boolean
  stale?: (read: () => World, plan: Plan) => boolean
  project: (world: World, seat: number) => Workspace | undefined
}

export const number = <K extends string>(key: K, label: string) => ({
  key,
  label,
  kind: "number" as const,
})
export const text = <K extends string>(key: K, label: string, options?: Field["options"]) => ({
  key,
  label,
  kind: "text" as const,
  ...(options ? { options } : {}),
})
export const desk = (title: string, help: string): Screen => ({ title, help, fields: [] })

// Infer keys and input kinds from the exact command. Optional action parameters
// may be omitted entirely from a form. Every displayed field must be supplied.
type Inputs<T> = {
  [P in keyof T]: NonNullable<T[P]> extends number
    ? string
    : { label: string; options?: Field["options"] }
}
export function operation<K extends Exclude<Action["type"], "office">>(
  command: K,
  title: string,
  help: string,
  inputs: Inputs<Omit<Extract<Action, { type: NoInfer<K> }>, "type">>,
): Screen {
  const entries: [string, string | { label: string; options?: Field["options"] }][] =
    Object.entries(inputs)
  const fields = entries.map(([key, input]) =>
    typeof input === "string" ? number(key, input) : text(key, input.label, input.options),
  )
  return {
    title,
    help,
    fields,
    command,
    compile: ({ form, revision, tick }) => {
      if (revision !== tick) return undefined
      const values = Object.fromEntries(fields.map((f) => [f.key, form[f.key]]))
      return { ...values, type: command }
    },
  }
}

type Report = { name: string; title: string; body: string }
export function reports(
  id: string,
  title: string,
  pages: Application["pages"],
  read: (view: View) => { status: string; reports: Report[]; feedback?: string },
): Application {
  const commands = new Set(Object.values(pages).map((p) => p.command))
  return {
    id,
    title,
    pages,
    available: () => true,
    project(w, seat) {
      const view = observe(w, seat)
      const data = read(view)
      const documents = data.reports.map(({ name, title: heading, body }) => {
        const key = ["s" + String(seat), id, String(view.tick), name].join("-")
        return document(key, heading, title, view.tick, body)
      })
      return {
        documents,
        status: data.status,
        revision: view.tick,
        feedback: data.feedback ?? lastOperation(view, commands),
      }
    },
  }
}

export function table(headers: string[], rows: (string | number)[][]) {
  if (!rows.length) return "No entries."
  return [headers, headers.map(() => "---"), ...rows]
    .map((row) => "| " + row.join(" | ") + " |")
    .join("\n")
}

export const siteField = { label: "Site", options: "sites" } as const

function lastOperation(view: View, commands: ReadonlySet<unknown>) {
  for (const e of view.events.toReversed()) {
    if (e.seat !== view.seat) continue
    if (e.kind === "order" && commands.has(e.type))
      return "Order submitted · Check last clearing for fills"
    if (e.kind === "tariff" && commands.has("tariff")) return "Freight offer updated"
    const a = e.action
    if (!commandIn(a, commands)) continue
    if (e.kind === "rejected") return a.type + " declined · " + String(e.reason)
    if (e.kind === "executed") return a.type + " executed · Check records"
  }
  return ""
}

function commandIn(a: unknown, commands: ReadonlySet<unknown>): a is { type: string } {
  return (
    typeof a === "object" && !!a && "type" in a && typeof a.type === "string" && commands.has(a.type)
  )
}
