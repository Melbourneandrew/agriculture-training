import assert from "node:assert/strict"
import test from "node:test"
import { initialize } from "../src/engine.ts"
import { firm } from "../src/domain/world.ts"
import { financeRules, settle, verifyFinance } from "../src/domain/finance.ts"

await test("Interest carries exact fractions, saturates explicitly and preserves each creditor", () => {
  const before = initialize(1, 2)
  before.initial = {
    ...before.initial,
    setup: { ...before.initial.setup, finance: { annualInterestBps: 9999 } },
  }
  // Reached after 13,307 intervals on 100,000,000 cents. The intermediate product is unsafe in Number.
  const debtor = firm(before, 0)
  debtor.debt = 904_848_665_663
  debtor.accrued = 916_090
  debtor.receipts.push({ due: 1, cents: 200 }, { due: 2, cents: 500 })
  firm(before, 1).debt = financeRules.debtCeilingCents - 1
  const after = structuredClone(before)
  for (const f of after.firms) settle(after, f, 1)
  after.tick = 1
  assert.equal(firm(after, 0).debt, debtor.debt + 619_697_384)
  assert.equal(firm(after, 0).accrued, 2_480_427)
  assert.equal(firm(after, 1).debt, financeRules.debtCeilingCents)
  assert(after.events.some((e) => e.seat === 1 && e.kind === "interestLimit"))
  assert(verifyFinance(before, after))
  // Interest may exceed the credit line, but even a same-tick round trip cannot draw above it.
  const overdraft = structuredClone(after)
  overdraft.events.unshift(
    { kind: "executed", seat: 0, index: 0, action: { type: "borrow", cents: 1 } },
    { kind: "executed", seat: 0, index: 1, action: { type: "repay", cents: 1 } },
  )
  assert(!verifyFinance(before, overdraft))
  const redirected = structuredClone(after)
  firm(redirected, 0).cash -= 200
  firm(redirected, 1).cash += 200
  assert(!verifyFinance(before, redirected))
  firm(after, 0).receipts = [{ due: 3, cents: 500 }]
  assert(!verifyFinance(before, after))
})

await test("An offsetting draw cannot fund an earlier repayment against pending cash", () => {
  const before = initialize(42, 1)
  const debtor = firm(before, 0)
  debtor.cash = 0
  debtor.debt = debtor.creditLimitCents
  debtor.receipts.push({ due: 1, cents: 100 })
  const after = structuredClone(before)
  settle(after, firm(after, 0), 1)
  after.tick = 1
  assert(verifyFinance(before, after))
  after.events.unshift(
    { kind: "executed", seat: 0, index: 0, action: { type: "repay", cents: 1 } },
    { kind: "executed", seat: 0, index: 1, action: { type: "borrow", cents: 1 } },
  )
  assert(!verifyFinance(before, after))
})
