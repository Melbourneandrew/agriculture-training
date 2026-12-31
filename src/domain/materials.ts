import { soilRules } from "./nutrients.ts"
import { goods, recipe, type Good, type Recipe } from "./catalog.ts"
import { Balance } from "../core/balance.ts"
import { thermalScale, type Event, type Job, type Lot, type World } from "./world.ts"

// Synthetic wet masses of one market unit. A quantity is never a mass.
export const unitGrams: Readonly<Record<Good, number>> = Object.freeze({
  fertilizer: 400,
  pulses: 1000,
  grain: 1000,
  flour: 1000,
  feed: 800,
  milk: 1000,
  cheese: 250,
  greens: 1000,
  fish: 750,
  fruit: 1000,
  juice: 1000,
})

export function grams(good: Good, quantity: number): number {
  return unitGrams[good] * quantity
}

// Explicit allowances from outside the goods ledger, fixed before yield is known.
// Biological inputs such as air and water are unresolved at this scale. These grams
// do not count the basin's abstract water units as a second source of goods.
export const boundaryGrams: Readonly<Record<Recipe, number>> = Object.freeze({
  pulse: 75000,
  cereal: 140000,
  milling: 0,
  blending: 0,
  milking: 5200,
  curing: 0,
  hydroponics: 24000,
  fishery: 0,
  picking: 40000,
  pressing: 0,
})

type Batch = Pick<Job, "id" | "owner" | "site" | "recipe" | "due">

function inputGrams(job: Batch): number {
  const r = recipe(job.recipe)
  return r.input ? grams(r.input, r.units) : 0
}

export function recordInput(w: World, j: Job): void {
  w.events.push({
    kind: "materialInput",
    seat: j.owner,
    job: j.id,
    site: j.site,
    recipe: j.recipe,
    due: j.due,
    inputGrams: inputGrams(j),
  })
}

export function recordOutput(w: World, j: Job, amount: number): void {
  const r = recipe(j.recipe)
  const input = inputGrams(j)
  const boundary = boundaryGrams[j.recipe]
  const output = grams(r.good, amount)
  w.events.push({
    kind: "conversion",
    seat: j.owner,
    job: j.id,
    site: j.site,
    recipe: j.recipe,
    good: r.good,
    quantity: amount,
    inputGrams: input,
    boundaryGrams: boundary,
    outputGrams: output,
    residueGrams: input + boundary - output,
  })
}

function natural(x: unknown): x is number {
  return typeof x === "number" && Number.isSafeInteger(x) && x >= 0
}

function product(x: unknown): x is Good {
  return goods.some((g) => g === x)
}

function batchName(x: unknown): x is Recipe {
  return typeof x === "string" && Object.hasOwn(boundaryGrams, x)
}

// Truck IDs and depot names are different namespaces, even for a place called "road".
function holding(owner: number, location: number | string, good: Good): string {
  return [owner, typeof location === "string" ? "depot" : "truck", location, good].join("/")
}

function validLot(w: World, l: Lot) {
  if (!product(l.good) || !natural(l.quantity) || !l.quantity || !natural(l.remaining) || !l.remaining)
    return false
  if (!l.thermal) return true
  return validThermal(w, l)
}

function validCarry(value: number | undefined) {
  return value === undefined || (natural(value) && value < thermalScale)
}

function validTemperature(state: NonNullable<Lot["thermal"]>, cold: number, ambient: number) {
  const { tempDeciC, tempRemainder } = state
  return (
    Number.isSafeInteger(tempDeciC) &&
    tempDeciC >= cold &&
    validCarry(tempRemainder) &&
    (tempDeciC < ambient || (tempDeciC === ambient && !tempRemainder))
  )
}

function validThermal(w: World, l: Lot) {
  const rule = w.initial.setup.commerce?.coldChain
  if (!rule || rule.good !== l.good || !l.thermal) return false
  const { doseDeciCHours } = l.thermal
  return (
    validTemperature(l.thermal, rule.coldDeciC, rule.ambientDeciC) &&
    validCarry(l.thermal.doseRemainder) &&
    natural(doseDeciCHours) &&
    doseDeciCHours < rule.rejectDeciCHours
  )
}

function stock(
  w: World,
  b: Balance,
  owner: number,
  location: number | string,
  lots: Lot[],
  sign: number,
): boolean {
  for (const l of lots) {
    if (!validLot(w, l)) return false
    const mass = sign * grams(l.good, l.quantity)
    b.post(holding(owner, location, l.good), mass)
    b.post("mass", mass)
  }
  return true
}

// Title stays with the shipper. The carrier's custody cannot also count as inventory.
// Work in progress is accounted in total mass, unavailable for sale until output.
function holdings(b: Balance, w: World, sign: number): boolean {
  for (const f of w.firms) {
    for (const [site, d] of Object.entries(f.depots)) {
      if (!stock(w, b, f.seat, site, d.stock, sign)) return false
    }
  }
  for (const s of w.shipments) {
    if (!stock(w, b, s.owner, s.truck, s.cargo, sign)) return false
  }
  for (const j of w.jobs) b.post("mass", sign * inputGrams(j))
  return true
}

function signedMass(e: Event): number {
  if (e.side !== "buy" && e.side !== "sell") return 0
  if (!product(e.good) || !natural(e.units)) return 0
  const mass = grams(e.good, e.units)
  if (e.grams !== mass) return 0
  return e.side === "buy" ? mass : -mass
}

function fill(b: Balance, e: Event, seat: number): boolean {
  const peer = e.counterparty
  const delta = signedMass(e)
  if (
    !delta ||
    typeof peer !== "number" ||
    peer === seat ||
    !product(e.good) ||
    typeof e.site !== "string"
  )
    return false
  b.post(holding(seat, e.site, e.good), delta)
  if (peer === -1) b.post("mass", delta)
  else {
    const [buyer, seller] = delta > 0 ? [seat, peer] : [peer, seat]
    b.post(["transfer", buyer, seller, e.site, e.good].join("/"), delta)
  }
  return true
}

function begin(b: Balance, jobs: Map<number, Batch>, e: Event, owner: number, tick: number): boolean {
  if (!natural(e.job) || jobs.has(e.job) || !batchName(e.recipe) || typeof e.site !== "string")
    return false
  const r = recipe(e.recipe)
  const j = { id: e.job, owner, recipe: e.recipe, site: e.site, due: tick + r.ticks }
  if (e.due !== j.due || e.inputGrams !== inputGrams(j)) return false
  jobs.set(e.job, j)
  if (r.input) b.post(holding(owner, j.site, r.input), -e.inputGrams)
  return true
}

function finishes(j: Batch, e: Event, tick: number): boolean {
  return j.due === tick + 1 && j.owner === e.seat && j.recipe === e.recipe && j.site === e.site
}

function end(b: Balance, jobs: Map<number, Batch>, e: Event, owner: number, tick: number): boolean {
  const j = natural(e.job) ? jobs.get(e.job) : undefined
  if (!j || !finishes(j, e, tick)) return false
  const r = recipe(j.recipe)
  if (r.good !== e.good || !natural(e.quantity) || e.quantity > r.yield) return false
  if (!validConversion(j, e, grams(r.good, e.quantity))) return false
  jobs.delete(j.id)
  b.post(holding(owner, j.site, r.good), grams(r.good, e.quantity))
  b.post("mass", boundaryGrams[j.recipe] - e.residueGrams)
  return true
}

function validConversion(j: Batch, e: Event, output: number): e is Event & { residueGrams: number } {
  return (
    natural(e.residueGrams) &&
    e.inputGrams === inputGrams(j) &&
    e.boundaryGrams === boundaryGrams[j.recipe] &&
    e.outputGrams === output &&
    e.inputGrams + e.boundaryGrams === output + e.residueGrams
  )
}

function goodsLine(item: unknown): item is Pick<Lot, "good" | "quantity"> {
  if (!item || typeof item !== "object" || !("good" in item) || !("quantity" in item)) return false
  return product(item.good) && natural(item.quantity) && item.quantity > 0
}

function loaded(b: Balance, e: Event, seat: number): boolean {
  if (!natural(e.truck) || !e.truck || typeof e.site !== "string") return false
  if (!goodsLine(e)) return false
  const mass = grams(e.good, e.quantity)
  if (mass !== e.grams) return false
  b.post(holding(seat, e.site, e.good), -mass)
  b.post(holding(seat, e.truck, e.good), mass)
  return true
}

function delivered(b: Balance, e: Event, seat: number): boolean {
  if (!natural(e.truck) || !e.truck || typeof e.site !== "string" || !Array.isArray(e.cargo))
    return false
  // Delivery can contain several lots or none after total spoilage.
  for (const item of e.cargo) {
    if (!goodsLine(item)) return false
    const mass = grams(item.good, item.quantity)
    b.post(holding(seat, e.truck, item.good), -mass)
    b.post(holding(seat, e.site, item.good), mass)
  }
  return true
}

function spoiled(b: Balance, e: Event, seat: number): boolean {
  if (!goodsLine(e)) return false
  const mass = grams(e.good, e.quantity)
  if (e.grams !== mass || typeof e.place !== "string") return false
  if ("truck" in e) {
    if (e.place !== "road" || !natural(e.truck) || !e.truck) return false
    b.post(holding(seat, e.truck, e.good), -mass)
  } else b.post(holding(seat, e.place, e.good), -mass)
  b.post("mass", -mass)
  return true
}

function applied(b: Balance, e: Event, seat: number) {
  if (!natural(e.grams) || !e.grams) return false
  if (e.source === "direct")
    return e.units === 0 && e.cents === e.grams * soilRules.fertilizerCentsPerGram
  if (e.source !== "inventory" || typeof e.site !== "string" || !natural(e.units)) return false
  if (e.units * 100 !== e.grams || e.cents !== 0) return false
  const mass = grams("fertilizer", e.units)
  b.post(holding(seat, e.site, "fertilizer"), -mass)
  b.post("mass", -mass)
  return true
}

function postpone(jobs: Map<number, Batch>, e: Event, tick: number) {
  const j = natural(e.job) ? jobs.get(e.job) : undefined
  if (!j || j.owner !== e.seat || j.site !== e.site || j.due !== tick + 1 || e.due !== tick + 2)
    return false
  jobs.set(j.id, { ...j, due: e.due })
  return true
}

function account(b: Balance, jobs: Map<number, Batch>, e: Event, tick: number): boolean {
  if (e.seat === null) return true
  switch (e.kind) {
    case "fertilizer":
      return applied(b, e, e.seat)
    case "harvestDelay":
      return postpone(jobs, e, tick)
    case "materialInput":
      return begin(b, jobs, e, e.seat, tick)
    case "conversion":
      return end(b, jobs, e, e.seat, tick)
    case "fill":
      return fill(b, e, e.seat)
    case "spoilage":
      return spoiled(b, e, e.seat)
    case "loaded":
      return loaded(b, e, e.seat)
    case "arrival":
      return delivered(b, e, e.seat)
    default:
      return true
  }
}

function pending(jobs: Map<number, Batch>, after: World): boolean {
  for (const j of after.jobs) {
    const expected = jobs.get(j.id)
    if (
      !expected ||
      expected.owner !== j.owner ||
      expected.recipe !== j.recipe ||
      expected.site !== j.site ||
      expected.due !== j.due ||
      j.due <= after.tick
    )
      return false
    jobs.delete(j.id)
  }
  return jobs.size === 0
}

// Opening holdings + signed private receipts - closing holdings = zero.
// Check total mass, each owner's goods per depot and truck, paired peer transfers and job identities.
export function verifyMaterials(before: World, after: World): boolean {
  const b = new Balance()
  const jobs = new Map<number, Batch>(before.jobs.map((j) => [j.id, j]))
  if (!holdings(b, before, 1) || !holdings(b, after, -1)) return false
  for (const e of after.events) {
    if (e.kind === "fertilizer" && e.source !== (before.initial.setup.fertilizerSource ?? "direct"))
      return false
    if (!account(b, jobs, e, before.tick)) return false
  }
  return b.balanced() && pending(jobs, after)
}
