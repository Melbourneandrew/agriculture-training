import { payment, type Firm, type World } from "../world.ts"
import type { Cover, Filing, Office, Terms } from "./types.ts"
import { ref, issue } from "./records.ts"
import { calibrated } from "./instrument.ts"

type Form = Filing["form"]
type Entry<P extends Form["page"]> = Extract<Form, { page: P }>
interface Context {
  w: World
  f: Firm
  t: Terms
  o: Office
}

function charge({ w, f }: Context, cents: number) {
  payment(w, f, cents)
  w.events.push({ seat: f.seat, kind: "officeFee", cents })
}
function install({ w, o, f }: Context, a: Entry<"monitor">) {
  if (!Object.hasOwn(f.depots, a.site) || !f.depots[a.site]?.machines.field?.[a.slot])
    return "Unknown field"
  if (o.cover?.harvest || o.documents.some((d) => d.id === ref(o, "monitor")))
    return "Harvest records already sealed"
  const version = o.documents.filter((d) => d.issuer === "Test stand").length + 1
  if (version > 4) return "Four installations used"
  o.device = { ...a }
  issue(
    o,
    w.tick,
    "cal-" + String(version),
    "Calibration " + String(version),
    "Test stand",
    [
      `${a.site} / ${String(a.slot)} · cereal · ${calibrated(a) ? "Passed" : "Out of tolerance"}`,
      `Low ${String(a.lowBps)} bps · High ${String(a.highBps)} bps · Buffer ${String(a.buffer)}`,
      `Program: ${a.program}`,
    ].join("\n\n"),
  )
  return undefined
}

function enroll(ctx: Context, a: Entry<"enrollment">) {
  const { w, f, o, t } = ctx
  if (o.cover || w.tick > t.enrollThrough) return "Enrollment is closed or already bound"
  if (a.terms !== ref(o, "terms") || a.premiumCents !== t.premiumCents)
    return "Check policy terms and premium"
  if (f.cash < t.premiumCents) return "Insufficient premium funds"
  const p = w.plots.find(
    (p) => p.owner === f.seat && p.asset === "field" && p.site === a.site && p.slot === a.slot,
  )
  if (
    !p ||
    w.jobs.some(
      (j) =>
        j.owner === f.seat &&
        j.site === a.site &&
        j.slot === a.slot &&
        (j.recipe === "cereal" || j.recipe === "pulse"),
    )
  )
    return "Field missing or already planted"
  charge(ctx, t.premiumCents)
  o.cover = {
    site: a.site,
    slot: a.slot,
    bound: w.tick,
    job: null,
    planted: null,
    reported: false,
    damaged: false,
    notified: false,
    reserved: t.priceCents * t.guaranteeKg,
    harvest: null,
    inspectionDue: null,
    award: null,
    closed: null,
  }
  issue(
    o,
    w.tick,
    "policy",
    "Certificate of insurance",
    "Prairie Mutual",
    `Terms ${a.terms} · Field ${a.site} / ${String(a.slot)} · Premium paid ${String(t.premiumCents)} cents. Start cereal on a later tick through ${String(t.plantThrough)} inclusive.`,
  )
  return undefined
}
function inspect(ctx: Context, c: Cover, a: Entry<"inspection">) {
  const { w, o, t, f } = ctx
  if (c.inspectionDue !== null || !c.harvest || !c.notified || a.notice !== ref(o, "notice"))
    return "Check harvest, inspection status and notice"
  if (w.tick + 2 > c.harvest.tick + t.claimTicks) return "Inspection would arrive too late"
  if (a.feeCents !== t.inspectionCents || f.cash < a.feeCents) return "Check fee and funds"
  c.inspectionDue = w.tick + 2
  charge(ctx, t.inspectionCents)
  issue(
    o,
    w.tick,
    "booking",
    "Review booked",
    "Independent assessor",
    `Fee ${String(a.feeCents)} cents. Production certificate due at tick ${String(c.inspectionDue)}.`,
  )
  return undefined
}
function correct({ w, o }: Context, c: Cover, a: Entry<"tickets">) {
  const h = c.harvest
  if (!h || h.corrected || a.ticket !== ref(o, "scale-1")) return "No outstanding ticket correction"
  if (c.job !== a.job || a.loadKg !== h.weighed) return "Check the field record and weighbridge load"
  h.corrected = true
  issue(
    o,
    w.tick,
    "scale-2",
    "Scale ticket · revision 2",
    "Elevator",
    `Supersedes ${a.ticket}. Same load 1 · ${String(a.loadKg)} kg · job ${String(a.job)} · ${c.site} / ${String(c.slot)}.`,
  )
  return undefined
}

function evidence({ o, w, t }: Context, c: Cover, a: Entry<"claim">) {
  const h = c.harvest
  if (!h || !c.notified || a.notice !== ref(o, "notice")) return "Check harvest and loss notice"
  if (!h.corrected) return "Request correction of the unmatched scale ticket first"
  if (a.ticket !== ref(o, t.ticketCorrection ? "scale-2" : "scale-1") || a.bin !== ref(o, "bin"))
    return "Attach current scale and bin records"
  return verifySource(o, c, h, a, w.tick)
}
function verifySource(
  o: Office,
  c: Cover,
  h: NonNullable<Cover["harvest"]>,
  a: Entry<"claim">,
  tick: number,
) {
  const logger = h.logged && a.evidence === ref(o, "monitor")
  const assessor =
    c.inspectionDue !== null && c.inspectionDue <= tick && a.evidence === ref(o, "inspection")
  if (!logger && !assessor) return "Provide a verified monitor export or issued inspection"
  if (h.kg !== a.productionKg) return "Reconcile stored and weighed grain"
  return undefined
}
function claim(ctx: Context, c: Cover, a: Entry<"claim">) {
  const reason = evidence(ctx, c, a)
  if (reason) return reason
  const { w, f, o, t } = ctx
  const cents = Math.max(0, t.guaranteeKg - a.productionKg) * t.priceCents
  const due = w.tick + 3
  c.reserved = 0
  if (cents) {
    c.award = { due, cents }
    w.externalCash -= cents
    f.receipts.push({ due, cents })
    w.events.push({ kind: "indemnity", seat: f.seat, due, cents })
  } else c.closed = "no-loss"
  issue(
    o,
    w.tick,
    "award",
    "Claim determination",
    "Prairie Mutual",
    `Evidence ${a.ticket}, ${a.bin}, ${a.evidence}. Counted ${String(a.productionKg)} kg. ${String(cents)} cents ${cents ? "due at tick " + String(due) : "· no covered shortfall"}.`,
  )
  return undefined
}

function report({ o, w }: Context, c: Cover, a: Entry<"planting">) {
  if (c.reported || c.job !== a.job || c.planted !== a.plantedTick || a.policy !== ref(o, "policy"))
    return "Check planting log and policy"
  c.reported = true
  issue(
    o,
    w.tick,
    "report",
    "Planting report accepted",
    "Prairie Mutual",
    `Job ${String(c.job)} · planted tick ${String(c.planted)} · policy ${a.policy}.`,
  )
  return undefined
}
function notice({ w, o, t }: Context, c: Cover, a: Entry<"notice">) {
  if (!c.reported || !c.damaged || c.notified || w.tick > t.hailTick + t.noticeTicks)
    return "Check planting report, event and notice deadline"
  if (a.policy !== ref(o, "policy") || a.damage !== ref(o, "damage"))
    return "Check the certificate and damage bulletin"
  c.notified = true
  issue(
    o,
    w.tick,
    "notice",
    "Notice received",
    "Prairie Mutual",
    `Hail loss under ${a.policy}. Attach this receipt to your post-harvest claim.`,
  )
  return undefined
}

function submit(ctx: Context, a: Form) {
  if (a.page === "monitor") return install(ctx, a)
  if (a.page === "enrollment") return enroll(ctx, a)
  const c = ctx.o.cover
  if (!c || !c.reserved) return "No open policy"
  switch (a.page) {
    case "planting":
      return report(ctx, c, a)
    case "notice":
      return notice(ctx, c, a)
    case "tickets":
      return correct(ctx, c, a)
    case "inspection":
      return inspect(ctx, c, a)
    case "claim":
      return claim(ctx, c, a)
  }
}

export function file(w: World, f: Firm, a: Filing) {
  const t = w.initial.setup.office,
    o = w.offices[f.seat]
  if (!t || !o) return "Farm office disabled"
  if (a.revision !== o.documents.length) return "Reopen the latest office revision"
  return submit({ w, f, o, t }, a.form)
}
