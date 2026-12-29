---
type: mechanism
title: Notice of loss
status: draft
generated: {by: "process:codex"}
sources:
  - resource: https://www.rma.usda.gov/sites/default/files/2025-11/Basic-Provisions-26-BR.pdf#page=26
  - resource: https://www.rma.usda.gov/about-crop-insurance/managing-your-farm-risk/insurance-cycle/claims-process
scope: Synthetic claim world, informed by US crop insurance
evidence: design
implementation: partial
paths: [research/harvest-instruments.md, src/domain/office/season.ts, worlds/claim.yaml]
experiment: Vary the date of discovery independently of the public bulletin and policy end. Compare the final eligible filing tick.
reviewers: []
---

The [policy edition](https://www.rma.usda.gov/sites/default/files/2025-11/Basic-Provisions-26-BR.pdf#page=26) and [claims overview](https://www.rma.usda.gov/about-crop-insurance/managing-your-farm-risk/insurance-cycle/claims-process) are the starting points. The [instrument study](harvest-instruments.md) distinguishes discovery, notice and filing. Its description of section 14 needs checking against the applicable policy before calibration. The scenario uses a common bulletin and four ticks. Those are fictional assumptions.

An operator can learn to preserve evidence yet still miss a deadline if the event triggering notice differs from the event they observed. Hold harvest and documents fixed. A date change should affect eligibility only through the applicable policy. A separately approved claim still has a [settlement delay](grain-settlement.md), with different terms from grain sales.
