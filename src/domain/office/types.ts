import { Schema } from "effect"

const integer = (minimum: number, maximum: number) =>
  Schema.Int.check(Schema.isBetween({ minimum, maximum }))
const id = Schema.String.check(Schema.isPattern(/^[a-z0-9-]{1,56}$/))
const field = { site: id, slot: integer(0, 3) }
export const officeTerms = Schema.Struct({
  enrollThrough: integer(0, 10000),
  plantThrough: integer(1, 10000),
  hailTick: integer(2, 10500),
  hailLossBps: integer(1, 10000),
  premiumCents: integer(1, 1000000),
  inspectionCents: integer(1, 1000000),
  priceCents: integer(1, 100000),
  guaranteeKg: integer(1, 140),
  noticeTicks: integer(1, 120),
  claimTicks: integer(4, 240),
  ticketCorrection: Schema.Boolean,
})
export type Terms = typeof officeTerms.Type

export function termsIssue(t: Terms, cerealTicks: number) {
  if (t.enrollThrough >= t.plantThrough) return "Enrollment must close before planting deadline"
  if (t.hailTick <= t.plantThrough + 1 || t.hailTick >= cerealTicks)
    return "Hail must follow planting and precede first harvest"
  return undefined
}

const gain = integer(5000, 15000)
const monitor = Schema.Struct({
  page: Schema.Literal("monitor"),
  ...field,
  lowBps: gain,
  highBps: gain,
  buffer: integer(1, 4),
  program: Schema.String.check(
    Schema.isPattern(/^(read|correct|tag|store|send)( (read|correct|tag|store|send)){0,11}$/),
  ),
})
export type Monitor = typeof monitor.Type
const kg = integer(0, 140)
export const filing = Schema.Struct({
  type: Schema.Literal("office"),
  revision: integer(0, 1000),
  signed: Schema.Literal(true),
  form: Schema.Union([
    monitor,
    Schema.Struct({
      page: Schema.Literal("enrollment"),
      ...field,
      terms: id,
      premiumCents: integer(1, 1000000),
    }),
    Schema.Struct({
      page: Schema.Literal("planting"),
      policy: id,
      job: integer(1, 1000000000),
      plantedTick: integer(0, 10000),
    }),
    Schema.Struct({ page: Schema.Literal("notice"), policy: id, damage: id }),
    Schema.Struct({
      page: Schema.Literal("tickets"),
      ticket: id,
      job: integer(1, 1000000000),
      loadKg: kg,
    }),
    Schema.Struct({ page: Schema.Literal("inspection"), notice: id, feeCents: integer(1, 1000000) }),
    Schema.Struct({
      page: Schema.Literal("claim"),
      notice: id,
      ticket: id,
      bin: id,
      evidence: id,
      productionKg: kg,
    }),
  ]),
})
export type Filing = typeof filing.Type
export type Page = Filing["form"]["page"] | "desk"
export interface Paper {
  id: string
  title: string
  tick: number
  issuer: string
  markdown: string
}
export interface Cover {
  site: string
  slot: number
  bound: number
  job: number | null
  planted: number | null
  reported: boolean
  damaged: boolean
  notified: boolean
  reserved: number
  harvest: null | { tick: number; kg: number; weighed: number; logged: boolean; corrected: boolean }
  inspectionDue: number | null
  award: null | { due: number; cents: number }
  closed: "paid" | "lapsed" | "no-loss" | null
}
export interface Office {
  seat: number
  documents: Paper[]
  device: Monitor | null
  cover: Cover | null
}
