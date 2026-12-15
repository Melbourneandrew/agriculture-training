import { recipe } from "../catalog.ts"
import type { Job, World } from "../world.ts"
import type { Office, Cover, Terms } from "./types.ts"
import { issue } from "./records.ts"
import { runMonitor } from "./instrument.ts"

export function planting(w: World, j: Job) {
  const o = w.offices[j.owner],
    c = o?.cover
  if (!o || !c || c.closed || c.job !== null || j.recipe !== "cereal") return
  if (j.slot !== c.slot || j.site !== c.site) return
  c.planted = w.tick
  c.job = j.id
  issue(
    o,
    w.tick,
    "plant",
    "Seeding log",
    "Planter",
    `Cereal job ${String(j.id)} · ${j.site} / ${String(j.slot)}. Planted tick ${String(w.tick)}. Report by tick ${String(w.tick + 4)}.`,
  )
}

// Hail affects all cereal jobs spanning the event, including uninsured fields.
export function damageFactor(w: World, j: Job) {
  const t = w.initial.setup.office
  if (!t || j.recipe !== "cereal") return 1
  return j.due - recipe(j.recipe).ticks < t.hailTick && j.due > t.hailTick
    ? (10000 - t.hailLossBps) / 10000
    : 1
}

export function weigh(w: World, j: Job, kg: number) {
  const o = w.offices[j.owner],
    c = o?.cover,
    t = w.initial.setup.office
  if (!o || !t || j.recipe !== "cereal") return
  const tick = w.tick + 1,
    weighed = Math.ceil((kg * 4) / 7)
  const logged = runMonitor(o, j, tick, weighed, kg - weighed)
  if (!c || c.closed || c.job !== j.id) return
  c.harvest = { tick, kg, weighed, logged, corrected: !t.ticketCorrection }
  const tag = t.ticketCorrection
    ? "Unmatched field. Request correction."
    : j.site + " / " + String(j.slot)
  issue(
    o,
    tick,
    "scale-1",
    "Scale ticket · revision 1",
    "Elevator",
    `Load 1 · ${String(weighed)} kg · ${tag} Weight only. Title stays with the grower.`,
  )
  issue(
    o,
    tick,
    "bin",
    "Bin survey",
    "Warehouse",
    `Load 2 · ${String(kg - weighed)} kg · job ${String(j.id)} · ${j.site} / ${String(j.slot)}. Excludes load 1. Claim by tick ${String(tick + t.claimTicks)}.`,
  )
}

function expired(t: Terms, c: Cover, next: number) {
  if (c.planted === null) return next > t.plantThrough ? "Planting deadline missed" : undefined
  if (!c.reported && next > c.planted + 4) return "Planting report overdue"
  if (!c.notified && next > t.hailTick + t.noticeTicks) return "Damage notice overdue"
  return c.harvest && next > c.harvest.tick + t.claimTicks ? "Claim deadline missed" : undefined
}

function progress(o: Office, c: Cover, t: Terms, next: number) {
  if (c.harvest && c.inspectionDue === next)
    issue(
      o,
      next,
      "inspection",
      "Production certificate",
      "Independent assessor",
      `Verified job ${String(c.job)} · ${String(c.harvest.kg)} kg across both loads. No additional production.`,
    )
  if (c.closed) return
  if (c.award) {
    if (next === c.award.due) {
      c.closed = "paid"
      issue(
        o,
        next,
        "paid",
        "Payment received",
        "Treasury",
        `Deposited ${String(c.award.cents)} cents for the insured loss.`,
      )
    }
    return
  }
  const lapse = expired(t, c, next)
  if (lapse) {
    c.closed = "lapsed"
    c.reserved = 0
    issue(o, next, "lapsed", "Policy closed", "Prairie Mutual", lapse + ". No payment.")
    return
  }
  if (next === t.hailTick && c.job !== null) {
    c.damaged = true
    issue(
      o,
      next,
      "damage",
      "Hail damage bulletin",
      "Field service",
      `Observed hail at ${c.site} / ${String(c.slot)}. Submit notice by tick ${String(next + t.noticeTicks)}.`,
    )
  }
}

export function advanceOffices(w: World, revisions: number[]) {
  const t = w.initial.setup.office
  if (!t) return
  const next = w.tick + 1
  if (next === t.hailTick)
    w.events.push({
      kind: "hail",
      seat: null,
      crop: "cereal",
      lossBps: t.hailLossBps,
      effectiveTick: next,
    })
  for (const o of w.offices) {
    if (o.cover) progress(o, o.cover, t, next)
    for (const d of o.documents.slice(revisions[o.seat]))
      w.events.push({ kind: "officeDocument", seat: o.seat, id: d.id, title: d.title })
  }
}
