import { Schema } from "effect"
import { minutesPerTick } from "./calendar.ts"
import { site } from "./catalog.ts"
import type { World } from "./world.ts"

const minute = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 360_000_000 }))
const front = Schema.Struct({
  id: site,
  warnings: Schema.Array(
    Schema.Struct({
      issuedMinute: minute,
      expiresMinute: minute,
      sites: Schema.Array(site).check(Schema.isBetweenLength(1, 32)),
    }),
  ).check(Schema.isMaxLength(16)),
  passages: Schema.Array(
    Schema.Struct({
      site,
      arrivalMinute: minute,
      clearMinute: minute,
      lossBps: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 10000 })),
    }),
  ).check(Schema.isMaxLength(32)),
})
export const hailFronts = Schema.Array(front).check(Schema.isMaxLength(32))

function warningIssue(f: typeof front.Type, sites: readonly string[]) {
  let last = -1
  for (const w of f.warnings) {
    if (w.issuedMinute <= last || w.expiresMinute <= w.issuedMinute)
      return "Invalid hail bulletin sequence"
    if (new Set(w.sites).size !== w.sites.length || w.sites.some((s) => !sites.includes(s)))
      return "Unknown or repeated warning site"
    last = w.issuedMinute
  }
  return undefined
}
export function hailIssue(events: typeof hailFronts.Type = [], sites: readonly string[]) {
  if (new Set(events.map((e) => e.id)).size !== events.length) return "Duplicate hail front"
  for (const f of events) {
    const issue = warningIssue(f, sites)
    if (issue) return issue
    const seen = new Set<string>()
    for (const p of f.passages) {
      if (!sites.includes(p.site) || seen.has(p.site)) return "Unknown or repeated hail passage site"
      if (p.clearMinute <= p.arrivalMinute) return "Nonpositive hail duration"
      seen.add(p.site)
    }
  }
  return undefined
}

// Local times are absolute simulated minutes. A late warning or a false alarm
// is valid. The operator's schedule never enters the public weather projection.

type Notice = {
  kind: "hailWarning" | "hailArrival" | "hailClear"
  minute: number
  front: string
  site?: string
  sites?: readonly string[]
  expiresMinute?: number
}
// Identifiers compare by code unit, independently of host locale and YAML order.
function compareId(a: string, b: string) {
  if (a === b) return 0
  return a < b ? -1 : 1
}

function noticeOrder(a: Notice, b: Notice) {
  const priority = { hailClear: 0, hailWarning: 1, hailArrival: 2 }
  return (
    a.minute - b.minute ||
    priority[a.kind] - priority[b.kind] ||
    compareId(a.front, b.front) ||
    compareId(a.site ?? "", b.site ?? "")
  )
}

type Arrival = { arrivalMinute: number; front: string; site: string }
function arrivalOrder(a: Arrival, b: Arrival) {
  return a.arrivalMinute - b.arrivalMinute || compareId(a.front, b.front) || compareId(a.site, b.site)
}

export function hailEvents(w: World) {
  const events: Notice[] = []
  const now = (minute: number) => Math.floor(minute / minutesPerTick) === w.tick
  for (const f of w.initial.setup.climate?.hailFronts ?? []) {
    for (const b of f.warnings) {
      if (now(b.issuedMinute))
        events.push({
          kind: "hailWarning",
          front: f.id,
          minute: b.issuedMinute,
          sites: b.sites.toSorted(compareId),
          expiresMinute: b.expiresMinute,
        })
    }
    for (const p of f.passages) {
      if (now(p.arrivalMinute))
        events.push({ kind: "hailArrival", front: f.id, minute: p.arrivalMinute, site: p.site })
      if (now(p.clearMinute - 1))
        events.push({ kind: "hailClear", front: f.id, minute: p.clearMinute, site: p.site })
    }
  }
  // Clearance closes the previous interval when exactly on a tick boundary.
  for (const event of events.sort(noticeOrder)) w.events.push({ seat: null, ...event })
}

// The latest published revision supersedes previous bulletins, even on expiry.
export function hailView(w: World) {
  const fronts = w.initial.setup.climate?.hailFronts
  if (!fronts) return {}
  const boundary = w.tick * minutesPerTick
  const warnings = fronts.flatMap((f) => {
    const last = f.warnings.findLast((b) => b.issuedMinute < boundary)
    return last && last.expiresMinute > boundary
      ? [{ front: f.id, ...last, sites: last.sites.toSorted(compareId) }]
      : []
  })
  const active = fronts.flatMap((f) =>
    f.passages
      .filter((p) => p.arrivalMinute < boundary && p.clearMinute > boundary)
      .map((p) => ({ front: f.id, site: p.site, arrivalMinute: p.arrivalMinute })),
  )
  warnings.sort((a, b) => a.issuedMinute - b.issuedMinute || compareId(a.front, b.front))
  active.sort(arrivalOrder)
  return warnings.length || active.length ? { hail: { warnings, active } } : {}
}

// Apply once on arrival, even if the local exposure spans several ticks.
// Multiple fronts compound against what survives. No future path is projected.
export function hailDamage(w: World, site: string) {
  const hits: (Arrival & { lossBps: number })[] = []
  for (const f of w.initial.setup.climate?.hailFronts ?? []) {
    const hit = f.passages.find((p) => p.site === site)
    if (hit && Math.floor(hit.arrivalMinute / minutesPerTick) === w.tick)
      hits.push({ front: f.id, ...hit })
  }
  // Rounding makes the product sensitive to order. Follow the public arrival sequence.
  let remaining = 10000
  for (const hit of hits.sort(arrivalOrder))
    remaining = Math.round((remaining * (10000 - hit.lossBps)) / 10000)
  return 10000 - remaining
}
