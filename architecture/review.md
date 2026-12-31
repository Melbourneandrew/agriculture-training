# Acreworld 0.4 architecture and scope review

## Decision

Keep one authoritative process per connected economy and one ordered transition per tick. The [import check](../.dependency-cruiser.cjs) keeps the tick kernel independent of accounting and domain code. The [rollback test](../test/boundaries.test.ts) checks that a rejected tick leaves the saved world intact even when verification modifies nested state.

The part that needs the most care is coordination **inside** the domain. Harvest touches a plot, machine, job, water store, nitrogen pools, custody ledger and private event history. Letting modules react to each other in unspecified order would make those interactions hard to replay. Keep static imports, an explicit schedule and one commit point. If the next industry needs the same contracts, extract those contracts from two working consumers.

## Dependency direction

| Boundary | Allowed knowledge and public entry points |
|---|---|
| [Core](../src/core) | Seeded draws, transition, definition envelope, safe integer balance, restricted operator YAML. No product names, financial rules, I/O or platform APIs. |
| [Domain](../src/domain) | The agricultural state, timing, resources, financial postings and participant projections. [Opening](../src/domain/opening.ts) creates the graph. [Step](../src/domain/step.ts) orders changes. [Views](../src/domain/views.ts) and [reference](../src/domain/reference.ts) expose participant data. |
| [Public API](../src/engine.ts) | Named exports for local clients and adapters. Use `createWorld`, `advance`, `observe` and `replay`. A complete world or a replay log confers operator knowledge. |
| [Runtime](../src/runtime) | Authenticate credentials, map to seats, validate wire envelopes, persist the transition, and serve HTTP and MCP. The Durable Object owns serialization. No competing in-memory truth. |
| [External programs](../scripts) | CLI, experiments, policies, phase-independent valuation. They use the same headless engine as the Worker. They cannot change the domain schedule. |

[Dependency rules](../.dependency-cruiser.cjs) reject runtime cycles, inward platform imports, domain imports from core, and direct domain imports from scripts and runtime. Domain modules can share type declarations. A type-only relationship is erased at runtime. Type sharing can still become a design problem, so read large type changes for their effect on callers.

## How to change a rule

1. Define its unit, owner, source of truth and effective boundary. Add authoring fields to [setup](../src/domain/setup.ts) or a participant command to [catalog](../src/domain/catalog.ts). An unknown field must fail local decoding, remote creation and replay.
2. Distinguish infeasible operations from malformed submissions. Invalid submissions fail before the draft. Infeasible operations generate a receipt and allow the rest of the batch to proceed.
3. Make any displacement explicit. A job holds one slot and temporarily holds the plot's moisture. The goods owner retains title in transit. A buyer pays immediately while the seller holds a dated claim. Resource use has to change the right accounts once.
4. Reconcile opening and closing state before commit. Update private views, history visibility, catalog and generated schema. A new sensor should never require returning an entire state object to a participant.
5. Preserve old world versions when timing, defaults, randomness or outcomes change. Test a causal intervention against a paired counterexample. For a refactor compare transitions or observations, including empty ticks, across the same action trace.

## Where Effect belongs

Effect Schema is the input language. Use named Effect functions at fallible boundaries, including setup, plan admission, transition, replay and Worker decoding. Synchronous arithmetic and draft mutation run inside that transition. No fibers, network requests, model inference, async transactions or clocks run inside the calculation. Expected failures use tagged errors. A broken internal invariant aborts the transition. SQLite transactions call the synchronous interpreter at the adapter. Protocol clients and tests are separate runtime boundaries.

The installed Effect source and its diagnostics are pinned. A request-specific Layer is appropriate when two real implementations of a service are needed. A Layer for every formula would introduce lifecycle and dependency concerns without isolating any resource. A general plugin loader, actor per plot, separate database per subsystem and event bus were considered. None solves a present ownership problem. The engine already has an explicit order and the state can be replayed without executing code from YAML.

## Findings from two adversarial passes

| Failure found | Change and check |
|---|---|
| Old definitions could acquire a new rules version during local construction. Replay stripped unknown nested fields. | Validate before construction, pin the log version, check tick count, seed and seats, and strictly decode nested steps. Corrupt log probes fail. |
| Public catalog and event copies could retain live references, including an arrival lot. | Clone returned objects, share visibility rules between history and observation, and select participant fields explicitly. Detached-event and two-seat MCP checks cover the boundaries. |
| Cycles joined world creation to fleet and equipment, and plot lookup to water. | Separate state, construction, projection, rule parameters and audits. Check the import graph, including normalized Node built-in names. |
| Rejected callbacks could mutate the caller's snapshot. | Isolate admission and verification from the original, keep mutations on a separate draft. The cost is a second clone per step. |
| A final purchase could undo an entire crop's nutrient deficit. | Cap interval uptake independently of accumulated deficit. A paired purchase test holds total grams fixed and changes only timing. |
| A globally balanced ledger could hide a wrong recipient, location or maturity date. Large interest products lost cents. | Reconcile posted amounts by firm and claim maturity. Use integer intermediates for interest. Record any waiver at the computational ceiling. |
| A bounded, plausible-looking orchard state could be fabricated. | Check the exact prior stand, elapsed interval, output, retained harvest prefix and recovery. A changed slot, prior harvest or reserve reset fails. |
| Whole-history export accumulated all steps on the server. | Fix the high-water mark at request start and stream committed steps in pages of 128 ticks. A 130-tick local MCP trace crosses a page and replays an active crop. |

## Coverage against the original brief

| Requested area | Present | Still open |
|---|---|---|
| Open-ended RL environment | Deterministic step, empty intervals, fixed inputs and seed, observation boundary, branching from local snapshots, replay | Standard vectorized wrappers and bulk checkpoint import. Objectives and reward functions remain client choices. |
| Diverse businesses | Production, milling, pressing, feed, dairy, orchard, greenhouse, fish, storage, carrier and trader activity | Sector-specific calibration, animal cohorts, labor, leasing and service businesses beyond freight |
| Physical memory | Durable field moisture, crop N pools, residues, fallow intervals, bearing age, recovery and equipment wear | Layered soils, spatial weather, perennial water demand outside picking, realistic heat exchange and congestion |
| Markets and ownership | Local books, optional outside quotes, peer transfers, tariffs, receivables, borrowing, interest and optional NEV | Enforceable forwards, collateral, reference prices, insolvency, insurance and derivatives. See [contract design](contracts-finance.md). |
| Autonomous equipment and information | Owner actions, active equipment limits, partial observations and noisy probes | Bounded owner-installed machine programs, sensor drift, permissions beyond a seat and communications delays. See [equipment design](logistics-equipment.md). |
| Configurable worlds | YAML, strict references, asymmetric capital, pre-existing assets, directed routes, shocks, plots and synthetic climates | Terrain, local catchments, configurable crop physiology and exact continuation from arbitrary checkpoints |
| Continuous operation | Local Worker, MCP, serialized SQLite updates, authenticated driver, idempotent submission, paged history and streamed log | Hosted deployment, automatic scheduling, quotas, key rotation, retention and load-tested multiplayer. See [runtime study](multiplayer.md). |
| Research | Versioned source register, five proposals and empirical atlases in [edition 1](../README.md#research-edition-1), plus [biological precedents](biological-precedents.md) | Independent validation against observed multi-season, logistical and settlement histories |

## Local cost of one transition

One run on Node 26.14.0 at revision `f73b11c` measured elapsed time around `Effect.runSync(advance(world, []))` using `performance.now()`. All runs started with `classic(73, seats)`. For 32 sites, append `farm-2` through `farm-31` with no markets or additional routes. Discard 100 warm-up ticks. The first three runs then measured 1,000 ticks each. The fourth added four fields at each valley depot, started all 48 cereal jobs with zero water at tick zero, then warmed up and measured 300 active ticks before harvest. Snapshot size is the final serialized world length. All characters in these examples were ASCII.

| Firms | Sites | Active crops | Snapshot bytes | Median ms | 95th percentile ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 2 | 0 | 1,679 | 0.055 | 0.086 |
| 12 | 2 | 0 | 8,366 | 0.205 | 0.265 |
| 12 | 32 | 0 | 73,932 | 1.485 | 1.684 |
| 12 | 32 | 48 | 101,074 | 2.015 | 2.292 |

Even adding empty sites raised median elapsed time sevenfold at 12 firms. Every firm currently has a depot object at every site. Before splitting a world into multiple services, profile how much time goes to cloning, visiting unused depots, auditing and persistence. Compare a sparse depot representation under identical plans and check observations as well as totals. These timings exclude authentication, network, SQLite, participant projection and heavy order flow. They cannot establish hosted throughput.

## Remaining architectural debt

- Snapshots contain full starting definitions and working state. They are cloned, serialized and rewritten each tick. Measure CPU, serialized bytes and replay time before raising the world limits. Bound or compact long-lived claims and lot fragments before expanding hosted use.
- The server streams the journal, but the current replay helper consumes a parsed document. Introduce resumable checkpoints with build digests before using very long runs as a shared dataset.
- The current receipt envelope allows additional fields. Auditors check postings at runtime. As the protocol stabilizes, migrate related receipt families to discriminated schemas with explicit versions. Preserve old logs and bound frame size.
- Some audits reuse production formulas and cannot detect an error shared by both. Keep independent hand-computed cases. For external validity, the next investment is independent multi-season data and sensitivity analysis. Passing a ledger is evidence of consistency only.

## Extension boundaries after the 0.7.1 audit

Use the [disruption review](../research/disruption-decisions.md) and [protocol](../PROTOCOL.md) for the worked example. An extension is a statically imported TypeScript module with optional, validated setup. The ruleset fixes its execution order and owns compatibility. YAML can choose parameters. It cannot register executable handlers.

1. Keep generally reusable timing in [schedule](../src/core/schedule.ts). Rulesets own time units and draw names. Preserve a stable purpose across releases when prior random sequences must remain identical.
2. Connect environment effects in [openEnvironment](../src/domain/environment.ts). Generate weather, fill storage, apply interventions, revise rights, emit local notices and publish the interval summary before participant dispatch. Keep physical losses in the plot or lot module. Office code records and adjudicates evidence.
3. Give an optional mechanism a public description in the catalog, a seat-specific projection in observe and dated receipts where appropriate. Explicitly select fields. Never spread operator setup into participant responses.
4. Add an independent accounting check before commit, then run a negative case, replay and a matched baseline. Keep the ruleset version fixed for pure refactors. A changed outcome for any admitted input requires a new ruleset.
5. Keep feature-specific modules out of the shared kernel. Import checks also prevent physical rules from directly importing claims, and prevent weather from orchestrating water rights. Reconsider dynamic plugins if multiple independently released domains must be loaded into the same runtime.
