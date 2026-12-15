---
name: acreworld-simulation
description: Add or review Acreworld simulation mechanics, opening conditions or experiments. Use for a new crop, asset, market rule, scenario or physical ledger, especially when the effect crosses multiple ticks.
---

# Design a simulation rule

Read the [current architecture review](../../../architecture/review.md), [protocol](../../../PROTOCOL.md) and [Effect conventions](../acreworld-effect/SKILL.md). Start with the smallest world in which the proposed mechanism changes a decision.

1. Write the causal chain. Identify which stored fact changes, which action or external flow changes it, when a participant learns about it and what consequence can occur later. State units, capacity and rounding. Separate measured inputs, calculations and assumed coefficients.
2. Choose one owner for the state. Check whether it survives the end of a job, a change in custody or a season boundary. Place crop-specific behavior in the domain. Keep the tick kernel usable by a world without companies or prices. A participant's plan, forecast or objective belongs in a client.
3. Add a declarative starting parameter only with its transition rule. Follow the schema, cross-reference validation, initialization, public catalog, projection and replay path. Adversarially try zero, impossible references, depleted resources and multiple operations in the same interval.
4. Check the accounting. Write opening stock plus inflows minus outflows equals closing stock for each owner and relevant location. Match delayed receipts by maturity. Prevent paired mistakes canceling out in a global total. Keep transient transfers single-owner.
5. Compare two runs with the same seed and only one intervention. Change the suspected mediator back to its original value. Explain any remaining difference before claiming a cause. Exercise a restart or replay if state crosses ticks. A unit check protects a mechanism, while empirical validation requires independent observations.

Follow the [repo checks](../../../AGENTS.md). Keep tests sparse. Prefer one consequential counterexample to a suite of snapshots of implementation details.
