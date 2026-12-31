import { yearTicks } from "./calendar.ts"
import { verifyLoss } from "./cold-cover.ts"
import { Balance } from "../core/balance.ts"
import { costs, recipe, type Action } from "./catalog.ts"
import { terms } from "./terms.ts"
import type { Event, Firm, World } from "./world.ts"

// A computational limit on capitalized debt, far above every opening credit line.
// Waive only the portion of new interest above the limit. Repayments resume headroom.
// Keep this separate from any insolvency or default rule.
export const financeRules = Object.freeze({
  debtCeilingCents: 1_000_000_000_000_000,
  interestDenominator: 10_000 * yearTicks,
})

const divisor = BigInt(financeRules.interestDenominator)

function accrual(debt: number, carried: number, bps: number) {
  // Use integer arithmetic for the intermediate product. No bigint enters a snapshot.
  const total = BigInt(debt) * BigInt(bps) + BigInt(carried)
  const room = BigInt(financeRules.debtCeilingCents - debt) * divisor
  const posted = total > room ? room : total
  const waived = total - posted
  return {
    interest: Number(posted / divisor),
    accrued: Number(posted % divisor),
    waivedCents: Number(waived / divisor),
    waivedRemainder: Number(waived % divisor),
  }
}

export function settle(w: World, f: Firm, next: number): void {
  const { annualInterestBps } = terms(w.initial.setup)
  const charge = accrual(f.debt, f.accrued, annualInterestBps)
  f.debt += charge.interest
  f.accrued = charge.accrued
  if (charge.interest) w.events.push({ seat: f.seat, kind: "interest", cents: charge.interest })
  const { waivedCents, waivedRemainder } = charge
  if (waivedCents || waivedRemainder)
    w.events.push({ seat: f.seat, kind: "interestLimit", waivedCents, waivedRemainder })
  f.receipts = f.receipts.filter((r) => {
    if (r.due > next) return true
    f.cash += r.cents
    if (r.lossId && w.coldCase?.lossId === r.lossId) w.coldCase.settled = true
    w.events.push({ seat: f.seat, kind: "settlement", ...r })
    return false
  })
}

function amount(x: unknown): x is number {
  return typeof x === "number" && Number.isSafeInteger(x) && x >= 0
}

function validFirm(f: Firm, tick: number) {
  return (
    amount(f.cash) &&
    amount(f.debt) &&
    f.debt <= financeRules.debtCeilingCents &&
    amount(f.accrued) &&
    f.accrued < financeRules.interestDenominator &&
    f.receipts.every((r) => amount(r.cents) && amount(r.due) && r.due > tick)
  )
}

function claim(seat: number, due: number) {
  return ["claim", seat, due].join("/")
}

function balances(b: Balance, w: World, sign: number) {
  if (!Number.isSafeInteger(w.externalCash)) return false
  b.post("outside", sign * w.externalCash)
  for (const [seat, f] of w.firms.entries()) {
    if (seat !== f.seat || !validFirm(f, w.tick)) return false
    for (const r of f.receipts) b.post(claim(seat, r.due), sign * r.cents)
  }
  return true
}

interface Book {
  residual: Balance
  available: number[]
  principal: number[]
  opening: readonly Firm[]
  next: number
  due: number
}

// A later loan or settlement cannot retroactively fund a prior debit.
function moveCash(book: Book, seat: number, delta: number) {
  const prior = book.available[seat]
  if (prior === undefined || !amount(prior + delta)) return false
  book.available[seat] = prior + delta
  return true
}

function outside(book: Book, seat: number, cents: number) {
  book.residual.post("outside", cents)
  return moveCash(book, seat, -cents)
}

function postCredit(book: Book, seat: number, action: Extract<Action, { type: "borrow" | "repay" }>) {
  const prior = book.principal[seat]
  const firm = book.opening[seat]
  if (!firm || prior === undefined || !amount(action.cents) || !action.cents) return false
  const change = action.type === "borrow" ? action.cents : -action.cents
  const next = prior + change
  // Interest can push debt above the line. Only new draws must fit under it.
  if (next < 0 || (change > 0 && next > firm.creditLimitCents)) return false
  book.principal[seat] = next
  return outside(book, seat, -change)
}

function executed(book: Book, seat: number, e: Event) {
  // Only successful, schema-checked commands have an executed receipt.
  const a = e.action as Action | undefined
  if (!a) return false
  if (a.type === "build") return outside(book, seat, costs[a.asset])
  if (a.type === "start") return outside(book, seat, recipe(a.recipe).cents)
  if (a.type === "borrow" || a.type === "repay") return postCredit(book, seat, a)
  return true
}

function valued(e: Event): e is Event & { cents: number } {
  return amount(e.cents) && amount(e.price) && amount(e.units) && e.cents === e.price * e.units
}

function counterparty(e: Event, bought: boolean, seat: number, peer: number) {
  const [buyer, seller] = bought ? [seat, peer] : [peer, seat]
  return peer === -1 ? "outside" : ["trade", buyer, seller, e.site, e.good].join("/")
}

function fill(book: Book, seat: number, e: Event) {
  const peer = e.counterparty
  if (peer !== -1 && !amount(peer)) return false
  if (!valued(e)) return false
  const bought = e.side === "buy"
  if (!bought && (e.side !== "sell" || e.due !== book.due)) return false
  const offset = counterparty(e, bought, seat, peer)
  const delta = bought ? -e.cents : e.cents
  book.residual.post(offset, -delta)
  if (bought) return moveCash(book, seat, delta)
  book.residual.post(claim(seat, book.due), delta)
  return true
}

function expense(e: Event): unknown {
  if (
    ["incidentFee", "officeFee", "soilSample", "fertilizer", "refuel", "repair", "maintenance"].includes(
      e.kind,
    )
  )
    return e.cents
  switch (e.kind) {
    case "pump":
    case "measurement":
    case "cooling":
      return e.fee
    case "departure":
      return e.cost
    default:
      return 0
  }
}

function postAward(book: Book, seat: number, e: Event) {
  if (!amount(e.cents) || e.due !== book.next + 2) return false
  book.residual.post("outside", -e.cents)
  book.residual.post(claim(seat, book.next + 2), e.cents)
  return true
}
function sales(book: Book, seat: number, e: Event) {
  if (e.kind === "coldAward") return postCold(book, seat, e)
  if (e.kind === "indemnity") return postAward(book, seat, e)
  if (e.kind === "fill") return fill(book, seat, e)
  if (e.kind === "settlement") {
    if (e.due !== book.next || !amount(e.cents)) return false
    book.residual.post(claim(seat, book.next), -e.cents)
    return moveCash(book, seat, e.cents)
  }
  if (!amount(e.client) || !amount(e.fee)) return false
  // Only freight posts the transfer. Booking is the client's mirror receipt.
  return moveCash(book, e.client, -e.fee) && moveCash(book, seat, e.fee)
}

function postInterest(b: Balance, seat: number, e: Event) {
  if (e.kind === "interest") {
    if (!amount(e.cents) || !e.cents) return false
    b.post("interest/" + String(seat), e.cents)
    return true
  }
  if (!amount(e.waivedCents) || !amount(e.waivedRemainder)) return false
  if (!e.waivedCents && !e.waivedRemainder) return false
  b.post("waived/" + String(seat), e.waivedCents)
  b.post("fraction/" + String(seat), e.waivedRemainder)
  return true
}

function postClearing(book: Book, e: Event, seat: number) {
  if (typeof e.cashDelta !== "number" || !Number.isSafeInteger(e.cashDelta)) return false
  return moveCash(book, seat, e.cashDelta)
}
function postCold(book: Book, seat: number, e: Event) {
  if (!amount(e.cents) || !amount(e.due)) return false
  book.residual.post("outside", -e.cents)
  book.residual.post(claim(seat, e.due), e.cents)
  return true
}
function post(book: Book, e: Event) {
  const seat = e.seat
  if (seat === null) return true
  if (book.principal[seat] === undefined) return false
  const b = book.residual
  if (["futureFill", "futureMark"].includes(e.kind)) return postClearing(book, e, seat)
  if (["freight", "fill", "settlement", "indemnity", "coldAward"].includes(e.kind))
    return sales(book, seat, e)
  switch (e.kind) {
    case "executed":
      return executed(book, seat, e)
    case "interest":
    case "interestLimit":
      return postInterest(b, seat, e)
    default: {
      const cents = expense(e)
      if (!amount(cents)) return false
      return cents === 0 || outside(book, seat, cents)
    }
  }
}

function debts(book: Book, before: World, after: World) {
  const bps = terms(before.initial.setup).annualInterestBps
  for (const f of after.firms) {
    const p = book.principal[f.seat]
    const prev = before.firms[f.seat]
    if (!prev || !amount(p) || p > financeRules.debtCeilingCents) return false
    if (book.available[f.seat] !== f.cash) return false
    if (prev.creditLimitCents !== f.creditLimitCents) return false
    const charge = accrual(p, prev.accrued, bps)
    if (f.debt !== p + charge.interest || f.accrued !== charge.accrued) return false
    book.residual.post("interest/" + String(f.seat), -charge.interest)
    book.residual.post("waived/" + String(f.seat), -charge.waivedCents)
    book.residual.post("fraction/" + String(f.seat), -charge.waivedRemainder)
  }
  return true
}

// Each firm's cash and each maturity must clear individually. A peer transfer
// cancels in the global balance even if posted to the wrong firm's account.
export function verifyFinance(before: World, after: World): boolean {
  if (!verifyLoss(before, after)) return false
  // The office audit checks each insured seat. In a world without an office
  // no crop indemnity is authorized, even if the postings balance.
  if (unsupportedAward(before, after)) return false
  if (before.firms.length !== after.firms.length || after.tick !== before.tick + 1) return false
  const residual = new Balance()
  const book: Book = {
    residual,
    opening: before.firms,
    available: before.firms.map((f) => f.cash),
    principal: before.firms.map((f) => f.debt),
    next: after.tick,
    due: before.tick + terms(before.initial.setup).settlementTicks,
  }
  if (!balances(residual, before, 1) || !balances(residual, after, -1)) return false
  for (const e of after.events) if (!post(book, e)) return false
  return debts(book, before, after) && residual.balanced()
}

function unsupportedAward(before: World, after: World) {
  return !before.initial.setup.office && after.events.some((e) => e.kind === "indemnity")
}
