import { Schema } from "effect"
import { admit, queue } from "./board-admission.ts"
import { readPage } from "./board-read.ts"
import { work } from "./draft-plan.ts"

const request = Schema.Struct({
  key: Schema.String.check(Schema.isMaxLength(48)),
  source: Schema.String.check(Schema.isBetweenLength(1, 24000)),
  board: Schema.NullOr(Schema.String.check(Schema.isPattern(/^[1-9][0-9]{0,18}$/u))),
})
export const readDraft = Schema.decodeUnknownSync(request, { onExcessProperty: "error" })
export type Draft = typeof request.Type
const response = Schema.Struct({
  approved: Schema.Boolean,
  proposal: Schema.String.check(Schema.isMaxLength(10000)),
  auth: Schema.String.check(Schema.isBetweenLength(1, 32768)),
})
export async function requests(s: DurableObjectStorage, owner: string) {
  const rows = Schema.decodeUnknownSync(queue)(await readPage("tasks", new URLSearchParams({ owner })))
  const list = []
  for (const row of rows.tasks) {
    const job = admit(row.message, owner)
    if (!job) continue
    const item = work.find((w) => job.text.trim() === "factory implement " + w.key)
    if (item && (await s.get("job:" + job.id))) list.push({ key: item.key, board: job.id })
  }
  return list
}

async function permitted(s: DurableObjectStorage, owner: string, d: Draft) {
  if (!(await s.get("active"))) return false
  if (d.board === null) return true
  return (await requests(s, owner)).some((r) => r.key === d.key && r.board === d.board)
}

export async function draft(
  s: DurableObjectStorage,
  owner: string,
  d: Draft,
  run: (body: unknown) => Promise<unknown>,
) {
  const item = work.find((w) => w.key === d.key)
  if (!item || !(await permitted(s, owner, d))) throw new Error("Unapproved")
  const key = "draft:" + item.key
  const previous = await s.get<{ source: string; proposal: string; board: string | null }>(key)
  if (previous?.source === d.source && previous.board === d.board) return { proposal: previous.proposal }
  return generate(s, d, item, run, key)
}
async function generate(
  s: DurableObjectStorage,
  d: Draft,
  item: (typeof work)[number],
  run: (body: unknown) => Promise<unknown>,
  key: string,
) {
  const auth = await s.get<string>("auth")
  const date = new Date().toISOString().slice(0, 10)
  const day = "draft-budget-v1:" + date
  const count = (await s.get<number>(day)) ?? 0
  if (!auth || count >= 4 || (await s.get(day + ":" + item.key))) return { deferred: true }
  await s.put({ [day]: count + 1, [day + ":" + item.key]: true })
  const result = Schema.decodeUnknownSync(response)(
    await run({ source: d.source, task: item.task, path: item.path, auth }),
  )
  await s.put("auth", result.auth)
  const proposal = result.approved ? result.proposal : ""
  await s.put(key, { source: d.source, board: d.board, proposal })
  return { proposal }
}
