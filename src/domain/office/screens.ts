import type { World } from "../world.ts"
import type { Page } from "./types.ts"
import { state } from "./records.ts"

type Field = { key: string; label: string; kind: "text" | "number" }
const number = (key: string, label: string): Field => ({ key, label, kind: "number" })
const text = (key: string, label: string): Field => ({ key, label, kind: "text" })
const plot = [text("site", "Site ID"), number("slot", "Field slot (0–3)")]
const policy = text("policy", "Policy ID")
const notice = text("notice", "Notice receipt ID")
const job = number("job", "Crop job number")
const ticket = text("ticket", "Scale ticket ID")
const forms = {
  desk: {
    title: "Farm office",
    help: "Open the terms and test stand in your records. Bind cover before starting cereal through submit_plan. Check the seeding log, report planting and watch for damage. Reopen after each clock step to confirm the result.",
    fields: [],
  },
  enrollment: {
    title: "Buy coverage",
    help: "One plot for the next cereal harvest. Read the price and dates in your policy terms before signing.",
    fields: [...plot, text("terms", "Terms document ID"), number("premiumCents", "Premium in cents")],
  },
  monitor: {
    title: "Yield monitor",
    help: "Read the test stand. Install two calibration gains and a logging program before harvest. Replacing the program preserves prior calibration records.",
    fields: [
      ...plot,
      number("lowBps", "Low flow gain (bps)"),
      number("highBps", "High flow gain (bps)"),
      number("buffer", "Buffer slots (1–4)"),
      text("program", "Recording program"),
    ],
  },
  planting: {
    title: "Report planting",
    help: "Use your certificate and the planter log. File within four ticks of planting.",
    fields: [policy, job, number("plantedTick", "Planting tick")],
  },
  notice: {
    title: "Report damage",
    help: "File notice from the hail bulletin while the window is open. Harvest evidence comes later.",
    fields: [policy, text("damage", "Damage bulletin ID")],
  },
  tickets: {
    title: "Correct ticket",
    help: "Ask the elevator to link an unmatched scale ticket to the job. Read the revised ticket after the next step.",
    fields: [ticket, job, number("loadKg", "Weighed load in kg")],
  },
  inspection: {
    title: "Book inspection",
    help: "Optional independent review after harvest. Requires a notice. Allow two ticks and confirm the fee in the terms.",
    fields: [notice, number("feeCents", "Inspection fee in cents")],
  },
  claim: {
    title: "Submit claim",
    help: "Reconcile the scale ticket and bin survey. Attach one corroborating record. Count each load once.",
    fields: [
      notice,
      ticket,
      text("bin", "Bin survey ID"),
      text("evidence", "Monitor export or inspection ID"),
      number("productionKg", "Total grain in kg"),
    ],
  },
} satisfies Record<Page, { title: string; help: string; fields: Field[] }>
export const pages = [
  "desk",
  "enrollment",
  "monitor",
  "planting",
  "notice",
  "tickets",
  "inspection",
  "claim",
] as const satisfies readonly Page[]

function lastResult(w: World, seat: number) {
  const e = w.events.findLast(
    (e) =>
      e.seat === seat &&
      (e.kind === "rejected" || e.kind === "executed") &&
      typeof e.action === "object" &&
      e.action &&
      "type" in e.action &&
      e.action.type === "office",
  )
  if (!e) return ""
  return e.kind === "rejected"
    ? "Previous filing returned · " + String(e.reason)
    : "Previous filing accepted · Check records"
}
export function officeScreen(w: World, seat: number, page: Page, pending: boolean) {
  const o = w.offices[seat],
    f = w.firms[seat]
  if (!o || !f) return undefined
  const menu = pages.map((p) => ({ page: p, title: forms[p].title }))
  const documents = o.documents
    .map(({ id, title, issuer, tick }) => ({ id, title, issuer, tick }))
    .reverse()
  return structuredClone({
    tick: w.tick,
    revision: documents.length,
    seat,
    cashCents: f.cash,
    status: state(o),
    menu,
    page,
    ...forms[page],
    pending,
    feedback: lastResult(w, seat),
    documents,
  })
}
export function officeDocument(w: World, seat: number, id: string) {
  return w.offices[seat]?.documents.find((d) => d.id === id)?.markdown
}
