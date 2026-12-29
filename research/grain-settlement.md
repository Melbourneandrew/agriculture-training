---
type: mechanism
title: Grain settlement
status: draft
generated: {by: "process:codex"}
sources:
  - resource: ../PROTOCOL.md
scope: Commons, two counterparties, identical limits and no external bidder
evidence: synthetic
implementation: implemented
paths: [worlds/commons.yaml, src/domain/market.ts, test/settlement-dst.test.ts]
experiment: Replay identical orders at one through five ticks of settlement latency and compare spendable cash to independently scheduled payments.
reviewers: []
---

The buyer funds a matched sale immediately. Seller liquidity depends on maturity. In the seeded check, cash and the remaining receivable must sum to the contracted proceeds at every boundary, even when a subsequent order fails. This checks implementation consistency. It provides no measurement of typical payment delays. To estimate those, match deliveries with settlement statements and bank dates for a specified contract and region.
