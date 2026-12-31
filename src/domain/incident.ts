import type { Action, IncidentAction } from "./catalog.ts"
import type { ColdChain } from "./commerce.ts"
import { at, payment, type World, type Firm } from "./world.ts"

type Terms = NonNullable<ColdChain["incident"]>
type Reading = { tick: number; outage: boolean; peakDeciC: number | null; alert: boolean }
type Loss = {
  frame: number
  deadline: number
  lossId: string
  lostUnits: number
  evidenceId?: string
  filed?: number
}
export interface Incident {
  monitorUntil: number
  backupUntil: number
  thresholdDeciC?: number
  readings: Reading[]
  loss?: Loss
}

export function isIncident(a: Action): a is IncidentAction {
  return ["subscribe_monitor", "arm_monitor", "rent_backup", "inspect_loss", "file_loss"].includes(
    a.type,
  )
}

function empty(): Incident {
  return { monitorUntil: 0, backupUntil: 0, readings: [] }
}

function fee(w: World, f: Firm, a: Extract<IncidentAction, { maxCents: number }>, cents: number) {
  if (cents > a.maxCents || f.cash < cents) return false
  payment(w, f, cents)
  w.events.push({ seat: f.seat, kind: "incidentFee", service: a.type, cents })
  return true
}

function claim(
  w: World,
  f: Firm,
  a: Extract<IncidentAction, { type: "inspect_loss" | "file_loss" }>,
  i: Incident,
  t: Terms,
) {
  const l = i.loss
  if (!l || l.filed !== undefined || w.tick > l.deadline) return "No open loss within deadline"
  if (a.type === "inspect_loss") {
    if (l.evidenceId) return "Evidence already issued"
    if (!fee(w, f, a, t.inspectionCents)) return "Inspection exceeds budget"
    l.evidenceId = "inspection/" + l.lossId
    w.events.push({ seat: f.seat, kind: "inspectionIssued", evidenceId: l.evidenceId })
    return
  }
  if (l.lossId !== a.lossId || l.evidenceId !== a.evidenceId || l.lostUnits !== a.units)
    return "Check loss, evidence and quantity"
  l.filed = w.tick
  return undefined
}

function applyService(w: World, f: Firm, a: IncidentAction, i: Incident, t: Terms) {
  switch (a.type) {
    case "subscribe_monitor":
      if (i.monitorUntil > w.tick) return "Monitoring already active"
      if (!fee(w, f, a, t.subscriptionCents)) return "Subscription exceeds budget"
      i.monitorUntil = w.tick + t.subscriptionTicks
      delete i.thresholdDeciC
      return
    case "arm_monitor":
      if (i.monitorUntil <= w.tick) return "Subscribe before setting an alarm"
      i.thresholdDeciC = a.thresholdDeciC
      return
    case "rent_backup":
      if (i.backupUntil > w.tick) return "Backup already booked"
      if (!fee(w, f, a, t.backupCents)) return "Backup exceeds budget"
      i.backupUntil = w.tick + t.backupTicks
      return
    default:
      return claim(w, f, a, i, t)
  }
}
export function handleIncident(w: World, f: Firm, a: IncidentAction) {
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule?.incident || rule.cover?.seat !== f.seat) return "Incident services unavailable"
  const i = w.incident ?? empty()
  const reason = applyService(w, f, a, i, rule.incident)
  if (!reason) w.incident = i
  return reason
}

export function backup(w: World, seat: number, site: string) {
  if (!w.climate.outage || !w.incident || w.incident.backupUntil <= w.tick) return 0
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule?.incident || !rule.cover) return 0
  return rule.cover.seat === seat && rule.cover.site === site ? rule.incident.backupUnits : 0
}

function peak(w: World, f: Firm, site: string, rule: ColdChain) {
  let result: number | null = null
  for (const lot of at(f, site).stock) {
    if (lot.good !== rule.good) continue
    const temp = lot.thermal?.tempDeciC ?? rule.coldDeciC
    result = Math.max(result ?? temp, temp)
  }
  return withSpoilage(w, f, site, rule, result)
}
function withSpoilage(w: World, f: Firm, site: string, rule: ColdChain, result: number | null) {
  for (const e of w.events) {
    if (e.truck !== undefined) continue
    if (e.kind !== "spoilage" || e.seat !== f.seat || e.place !== site || e.good !== rule.good) continue
    const temp = (e.thermal as { tempDeciC?: number } | undefined)?.tempDeciC
    if (temp !== undefined) result = Math.max(result ?? temp, temp)
  }
  return result
}

export function monitor(w: World, f: Firm, rule: ColdChain, site: string) {
  const i = w.incident
  if (!i || i.monitorUntil <= w.tick) return false
  const peakDeciC = peak(w, f, site, rule)
  const outage = w.climate.outage
  const alert =
    i.thresholdDeciC !== undefined && (outage || (peakDeciC !== null && peakDeciC >= i.thresholdDeciC))
  const reading = { tick: w.tick + 1, outage, peakDeciC, alert }
  i.readings.push(reading)
  if (i.readings.length > 32) i.readings.shift()
  if (alert) w.events.push({ kind: "monitorAlert", seat: f.seat, site, ...reading })
  return alert
}

export function recordLoss(
  w: World,
  f: Firm,
  terms: Terms,
  lossId: string,
  lostUnits: number,
  alert: boolean,
) {
  const i = (w.incident ??= empty())
  const frame = w.tick + 1
  i.loss = {
    frame,
    deadline: frame + terms.claimTicks,
    lossId,
    lostUnits,
    ...(alert ? { evidenceId: "sensor/" + lossId } : {}),
  }
  w.events.push({ kind: "lossNotice", seat: f.seat, ...i.loss })
}

function status(w: World, l: Loss) {
  if (w.coldCase) return w.coldCase.settled ? ("settled" as const) : ("filed" as const)
  return w.tick > l.deadline ? ("expired" as const) : ("open" as const)
}

export function incidentView(w: World, seat: number) {
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule?.incident || rule.cover?.seat !== seat) return {}
  const { loss, ...service } = w.incident ?? empty()
  const incident = {
    terms: rule.incident,
    site: rule.cover.site,
    good: rule.good,
    ...service,
    backupTicksRemaining: Math.max(0, service.backupUntil - w.tick),
    ...(loss ? { loss: { ...loss, status: status(w, loss) } } : {}),
  }
  return { incident }
}
