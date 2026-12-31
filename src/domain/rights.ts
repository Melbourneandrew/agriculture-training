import { Schema } from "effect"
import type { World } from "./world.ts"

const tick = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 1000000 }))
export const rightsSchema = Schema.Struct({
  allowances: Schema.Array(Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 100000000 }))).check(
    Schema.isBetweenLength(1, 12),
  ),
  seasonTicks: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 1000000 })),
  curtailments: Schema.Array(
    Schema.Struct({
      announcedTick: tick,
      effectiveTick: tick,
      cutBps: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 10000 })),
      basis: Schema.Literals(["remaining", "grant"]),
    }),
  ).check(Schema.isMaxLength(64)),
})
type Rights = typeof rightsSchema.Type
export function rightsIssue(rights: Rights | undefined, seats: number) {
  if (!rights) return undefined
  if (rights.allowances.length !== seats) return "Each firm needs one water allowance"
  let last = -1
  for (const e of rights.curtailments) {
    if (e.announcedTick > e.effectiveTick || e.effectiveTick <= last)
      return "Curtailments require distinct chronological effective dates and timely notice"
    last = e.effectiveTick
  }
  return undefined
}
export function accounts(rights: Rights) {
  return rights.allowances.map((grant) => ({ grant, used: 0, cancelled: 0, remaining: grant }))
}
export type Accounts = ReturnType<typeof accounts>

function cancel(a: Accounts[number], e: Rights["curtailments"][number]) {
  const base = e.basis === "grant" ? a.grant : a.remaining
  const revised = Math.floor((base * (10000 - e.cutBps)) / 10000)
  const next = e.basis === "grant" ? Math.max(0, revised - a.used) : revised
  const removed = Math.max(0, a.remaining - next)
  a.remaining -= removed
  a.cancelled += removed
  return removed
}
export function allocate(w: World) {
  const r = w.initial.setup.water.rights
  if (!r) return
  if (w.tick > 0 && w.tick % r.seasonTicks === 0) {
    w.rights = accounts(r)
    w.events.push({ seat: null, kind: "waterRenewal" })
  }
  for (const e of r.curtailments) {
    if (e.announcedTick === w.tick) w.events.push({ seat: null, kind: "waterNotice", ...e })
    if (e.effectiveTick !== w.tick) continue
    for (const [seat, a] of (w.rights ?? []).entries()) {
      const removed = cancel(a, e)
      w.events.push({ seat, kind: "waterCurtailment", removed, remaining: a.remaining })
    }
  }
}
export function mayWithdraw(w: World, seat: number, n: number) {
  return w.water >= n && (!w.rights || (w.rights[seat]?.remaining ?? 0) >= n)
}
export function debit(w: World, seat: number, n: number, source: "planting" | "irrigation" | "process") {
  const account = w.rights?.[seat]
  if (!account || !n) return
  account.remaining -= n
  account.used += n
  w.events.push({ seat, kind: "waterDebit", source, withdrawn: n, remaining: account.remaining })
}
export function rightsView(w: World, seat: number) {
  const r = w.initial.setup.water.rights
  if (!r) return {}
  const notices = r.curtailments.filter((e) => e.announcedTick < w.tick && e.effectiveTick >= w.tick)
  return { waterRights: { ...w.rights?.[seat], notices, seasonTicks: r.seasonTicks } }
}

export function validRights(before: World, after: World) {
  const r = before.initial.setup.water.rights
  if (!r) return after.rights === undefined
  const balances = after.rights
  if (!balances || balances.length !== r.allowances.length) return false
  const opening = before.tick % r.seasonTicks === 0 ? accounts(r) : structuredClone(before.rights)
  if (!opening) return false
  const revision = r.curtailments.find((e) => e.effectiveTick === before.tick)
  if (revision) for (const a of opening) cancel(a, revision)
  return reconcile(after, opening, balances)
}
function reconcile(after: World, opening: Accounts, balances: Accounts) {
  let withdrawn = 0
  for (const [seat, a] of balances.entries()) {
    const prior = opening[seat]
    if (!prior || a.grant !== prior.grant || a.cancelled !== prior.cancelled) return false
    const sum = after.events.reduce(
      (n, e) => (e.kind === "waterDebit" && e.seat === seat ? n + Number(e.withdrawn) : n),
      0,
    )
    if (a.used !== prior.used + sum || a.remaining !== prior.remaining - sum || a.remaining < 0)
      return false
    withdrawn += sum
  }
  const b = after.waterBudget
  return withdrawn === b.irrigation + b.planting + b.processUse
}
