import { Equal } from "effect"
import type { World } from "../world.ts"
import type { Office, Terms, Cover } from "./types.ts"
import { ref } from "./records.ts"

function validDocuments(prev: Office, current: Office, tick: number) {
  const docs = current.documents
  if (new Set(docs.map((d) => d.id)).size !== docs.length) return false
  if (!prev.documents.every((d, i) => Equal.equals(d, docs[i]))) return false
  return docs
    .slice(prev.documents.length)
    .every((d) => d.id.startsWith(ref(current, "")) && (d.tick === tick || d.tick === tick - 1))
}

function validAward(t: Terms, c: Cover, tick: number) {
  const h = c.harvest,
    a = c.award
  if (!a) return true
  if (!h?.corrected || ![c.reported, c.damaged, c.notified].every(Boolean)) return false
  if (!h.logged && (c.inspectionDue === null || c.inspectionDue > a.due - 3)) return false
  return (
    a.cents > 0 &&
    a.cents === (t.guaranteeKg - h.kg) * t.priceCents &&
    tick >= a.due === (c.closed === "paid")
  )
}

function validRisk(t: Terms, c: Cover, prev: Cover | null, w: World) {
  const open = !c.closed && !c.award
  if (c.reserved !== (open ? t.priceCents * t.guaranteeKg : 0)) return false
  if (!validAward(t, c, w.tick)) return false
  if (prev?.award && !Equal.equals(prev.award, c.award)) return false
  return checkQuantity(c, prev, w)
}
function checkQuantity(c: Cover, prev: Cover | null, w: World) {
  if (!c.harvest) return !prev?.harvest
  if (prev?.harvest)
    return prev.harvest.kg === c.harvest.kg && prev.harvest.weighed === c.harvest.weighed
  const output = w.events.find((e) => e.kind === "output" && e.job === c.job)
  return output?.quantity === c.harvest.kg && c.harvest.tick === w.tick
}

function validCash(t: Terms, o: Office, old: Office, w: World) {
  const entries = w.events.filter((e) => e.seat === o.seat)
  const fees = entries.filter((e) => e.kind === "officeFee").map((e) => e.cents)
  const expected: number[] = []
  if (o.cover && !old.cover) expected.push(t.premiumCents)
  if (o.cover?.inspectionDue && !old.cover?.inspectionDue) expected.push(t.inspectionCents)
  if (!Equal.equals(expected, fees)) return false
  return awardEntry(o, old, w)
}
function awardEntry(o: Office, old: Office, w: World) {
  const entries = w.events.filter((e) => e.seat === o.seat)
  const paid = entries.filter((e) => e.kind === "indemnity")
  const a = o.cover?.award
  if (!a || old.cover?.award) return paid.length === 0
  return paid.length === 1 && paid[0]?.cents === a.cents && a.due === w.tick + 2
}

export function verifyOffices(prev: World, w: World) {
  const t = prev.initial.setup.office
  if (!t) return w.offices.length === 0
  if (w.offices.length !== w.firms.length) return false
  return w.offices.every((o, i) => {
    const old = prev.offices[i]
    if (!old || o.seat !== i || !validDocuments(old, o, w.tick)) return false
    if (old.cover && !o.cover) return false
    return (!o.cover || validRisk(t, o.cover, old.cover, w)) && validCash(t, o, old, w)
  })
}
