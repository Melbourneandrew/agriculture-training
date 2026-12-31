# Growing a world without changing its history

**Decision proposed for Acreworld.** Keep one ordered writer for an economy. Scale independent experimental worlds across different objects. Within one world, store only occupied depots, organize claims by maturity, and bound replay using verified checkpoints. Implement these changes separately. The measurements below use the [0.4 baseline](https://github.com/Melbourneandrew/acreworld/tree/f1e3cd7). Only the profiler is implemented here.

## What actually grows?

Run `node scripts/profile.ts` after `npm ci`. For an exact baseline use the [profiler](../scripts/profile.ts) with engine revision `f1e3cd7`. The script calls the public headless API, uses seed 73 and advances 256 six-hour ticks. It discards the first 56 timings, records nearest-rank percentiles, measures serialization separately, then parses and replays every plan and checks deep equality with the final state. Each step includes copying, execution and audits. Each timing below comes from one local run on Node 26.14.0. There is no Worker, network or SQLite time in these figures.

| Firms / sites | Actions | Median / p95 ms per step | Median JSON encoding ms | Final snapshot bytes | Final seat 0 view bytes | Total replay ms |
|---|---|---:|---:|---:|---:|---:|
| 1 / 2 | Idle | 0.074 / 0.102 | 0.002 | 1,721 | 2,695 | 18 |
| 12 / 2 | Idle | 0.224 / 0.252 | 0.008 | 8,910 | 2,696 | 58 |
| 12 / 32 | Idle, 30 empty sites added | 1.403 / 1.708 | 0.057 | 74,476 | 8,620 | 361 |
| 12 / 2 | Sell, 2-tick settlement | 0.299 / 0.326 | 0.011 | 11,698 | 3,111 | 82 |
| 12 / 2 | Sell, 1,460-tick settlement | 2.050 / 3.071 | 0.055 | 84,539 | 9,181 | 442 |

Adding 30 sites creates 360 additional depot records in this configuration. It adds 65,566 bytes to the final snapshot even though there are no new trades or facilities. Median step time grows by a factor of 6.3. The experiment changes both geography and depot count. It cannot attribute that increase exclusively to copying or to one particular loop.

In the sales pair, each firm starts with 256 grain units and offers one at the valley every tick. The outside buyer has enough depth and both runs execute the same volume. Changing only settlement lag leaves 12 claims outstanding versus 3,072. Median step time grows by a factor of 6.9. The long-lag case is still accumulating claims at the end. A longer trace must include refinancing, replenishment and actual maturities before estimating steady state.

The short-lag run emits **more** frame data over the interval (971,281 vs 817,267 UTF-8 bytes) as payments mature. Both logs are about 321 kB. These are different capacity problems. Shrinking the current snapshot cannot bound retained frames. The figures exclude the tick-zero frame, SQLite indexes, page overhead and credentials. Never treat local timings as a hosted service guarantee.

## Storage choices and independent checks

### Keep geography dense and occupancy sparse

[Bevy's ECS](https://docs.rs/bevy_ecs/latest/bevy_ecs/#component-storage) offers both table and sparse storage, documenting a trade between iteration and component churn. Use the distinction selectively. Acreworld does not need an ECS rewrite to stop allocating empty depots.

1. Keep a registry of every legal site in manifest order. The [0.4 dispatcher](../src/domain/step.ts) currently infers site existence from the firm's depots. Split these checks **first**. An absent depot at a known site must allow a first purchase or delivery.
2. Inside the domain split read access from mutation. An absent read returns immutable empty values. A successful build, tariff change, cooling change, first purchase or arrival allocates a private writable depot. A rejected action, quote or observation cannot allocate one. Keep parked vehicles, configured tariffs, cooling flags and damaged equipment even when stock is empty.
3. Visit active depots in manifest order. A derived index may store site ordinals and must be rebuildable after reload. Avoid iteration order depending on which site received a shipment first. Keep idle biological state advancing, including recovery, mineralization and soil water. A plot can change without a job.
4. Preserve the public depot map in [participant views](../src/domain/views.ts) by expanding defaults only at projection. If clients need a sparse wire format later, version it. Keys and array ordering can influence external policies even when final cash agrees.
5. Compare the dense and sparse versions every tick on the same inputs. Normalize storage representations to compare complete state, events, views, audit results and failure receipts. Include the first arrival at a previously empty site, a failed delivery, a tariff-only depot and an empty return trip. Retain the current dual-copy [kernel](../src/core/kernel.ts) until branch isolation is separately demonstrated.

### Make obligations cheap without losing who owes whom

Group guaranteed, indistinguishable cash claims by owner and due tick for settlement. Preserve individual fills and ordered payment detail in the operator journal. [Current 0.4 views](../src/domain/views.ts) expose individual receipts, so replacing them with totals changes the protocol. Keep a lossless compatibility projection or introduce an explicit version. A servicing index keyed by due tick should be reconstructible from the canonical claims. A derived total must never become a second spendable asset.

The profiler deliberately supplies **one fill per owner per tick**. Grouping same-date fills alone saves nothing in that case. Avoid rescanning and cloning all future obligations by separating immutable dated claim pages from a small working set. Advance a maturity cursor and audit touched buckets, validating the entire ledger on checkpoint creation and recovery. Keep the full audit as an oracle while testing the incremental version. Contracts with different counterparties, recourse, collateral, seniority or default risk cannot be merged just because they mature together. Preserve each economic right and lien.

A similar rule applies to stock. Only combine lots whose ownership, site, good, expiry, quality, restrictions and any promised traceability are identical. Preserve allocation order for ties and the behavior of partially chilled lots. Treat an observable change in lot boundaries as a versioned rule change.

## Replay that survives a restart

[Factorio's desynchronization investigation](https://www.factorio.com/blog/post/fff-340) illustrates how a save and reload can change traversal order. In Acreworld, [the simulator](../src/domain/replay.ts) reconstructs outcomes from submitted plans, the complete manifest, elapsed ticks and matching transition code. Public receipts omit private detail. They are insufficient to reconstruct the economy. Microsoft's [event sourcing guidance](https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing#issues-and-considerations) motivates keeping authoritative history alongside occasional acceleration snapshots. [Temporal's Continue-As-New](https://docs.temporal.io/workflow-execution/continue-as-new) gives a precedent for linked execution segments. Here a segment must preserve absolute tick and seed because random draws depend on both.

### Proposed private checkpoint contract

- Bind a checkpoint to world ID, lineage, state schema, ruleset, build digest, random draw version, manifest digest, next tick `k`, digest of the committed plan prefix and digest of the state. Use a specified canonical encoding such as [RFC 8785](https://datatracker.ietf.org/doc/html/rfc8785) for hashing. Reject nonfinite values, ambiguous keys and unsafe integer amounts. Keep semantic ordering in arrays. Authenticate the manifest separately if files cross a trust boundary. A checksum alone provides no provenance.
- At boundary `k`, complete plans for ticks `[0, k)` are reflected in the snapshot. Include weather, markets, order obligations, partial jobs, fractional carries, transport, plot histories, outstanding claims, counters and the most recent frame needed for observations. Derivable indexes can be rebuilt. Exclude passwords, seat tokens and pending plans at tick `k` from portable replay. On an in-place restart reattach pending plans from the committed local submissions table.
- Capture a candidate boundary in the same SQLite transaction as the snapshot and frame. Write large archives asynchronously using an idempotent staging key. Verify all parts, sizes, digests and contiguous tick ranges before publishing the archive pointer. A crash before publication leaves the prior checkpoint valid. Never await external storage inside the simulation or the synchronous transaction.
- To restore at tick `T`, select the newest verified checkpoint with `k ≤ T`, validate the state against its schema and ownership invariants, then apply `[k, T)` in order. Represent empty ticks explicitly. Detect a missing page, duplicate range, mismatched build or prefix before exposing state. Fall back to an earlier verified checkpoint on corruption. If none is trustworthy, replay from the definition and retained journal or stop with an integrity error.
- Keep [the existing export](../src/runtime/export.ts) compatible. Add an operator-only range interface with a fixed high-water tick, lineage, previous digest and next cursor. Cap each page by bytes and ticks. A reader should hold one page plus the current world. A 128-tick server chunk currently leaves the full JSON document in the client. Do not expose checkpoints or future shocks to seats.
- Test cadence at 128, 512 and 2,048 ticks using actual reload plus state-validation costs. For interval `K` and uniform target ticks, the average replay suffix is `(K − 1) / 2` steps and the worst case is `K − 1` when checkpoints are healthy. Shorten the interval if recovery misses its target, lengthen it if archive traffic dominates. Keep checkpoint cadence outside simulation time.

### Version and numerical boundaries

Use a storage version independent of simulation rules. A pure storage transform can rebuild indexes or decode old fields if all future behavior remains identical. Preserve the previous reader until the migrated copy replays to the same boundaries. Changes to price formation, margin, exposure ordering, biology or rounding create a new ruleset. Continue the old world under its original build or make an explicit fork recording the parent state digest, tick, conversion and any wealth or material adjustment. Keep the source world intact.

[ECMAScript permits implementation-specific approximation of sine](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-math.sin). [Canopy demand](../src/domain/water.ts) uses it. Pin the runtime where possible and exercise restart parity in Node and workerd over complete seasons with integer harvest thresholds. A future fixed-point lookup table would require comparison and rule versioning. Canonical serialization cannot repair a numerical divergence.

The [interest limit](../src/domain/finance.ts) at 10¹⁵ cents bounds a single firm's capitalized balance. Twelve such balances together exceed the exact integer range of a JavaScript number. Use checked arithmetic on individual postings and exact integer intermediates for aggregated exposures and margin. Preserve the private waiver record, distinguish numerical clipping from economic default, and never silently net away losses. Test the ceiling alongside repayments and same-tick margin calls.

## Cloudflare envelope and release gates

Cloudflare's [SQLite Durable Object limits](https://developers.cloudflare.com/durable-objects/platform/limits/) list an 8 MB ceiling on a row, string or BLOB, and a 30-second default CPU budget per object invocation. The same page discusses 10 GB on Paid and 1 GB on Free in its storage exhaustion guidance. Verify the actual account at rollout. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) include 128 MB per isolate shared across concurrent requests. A single oversized frame or snapshot can fail well before total storage fills.

[Current persistence](../src/runtime/storage.ts) keeps the latest state in one row and each frame in another. Plans and frames accumulate. An SQL row limit, full database, CPU overrun and a slow history reader need different responses.

| Priority | Proposed change | Failure or acceptance probe |
|---|---|---|
| 1 | Record encoded bytes for plans, snapshots and frames, tick duration, active depots, claims, lots, history read sizes and SQLite database size. Keep metrics free of private inputs. | Run the five local traces and a hosted test mixing full plan batches, arrivals, expiry and many simultaneous settlements. Report high percentiles and peak bytes per row. |
| 2 | Preflight storage headroom. Bound history by response bytes as well as frame count. Preserve space for diagnostics and archive progress. | Force a quota or oversized write. Throw inside the transaction to roll back all writes. Preserve accepted plans and permit exact retry after capacity is restored. No selective dropped fills or silent tick advancement. |
| 3 | Introduce sparse depots and a due-date index behind equivalence checks. | Compare each tick against the dense reference and after a restart. Confirm improved sparse cases without material regression when every site is occupied. |
| 4 | Ship private checkpoints, paged replay and verified archival. | Interrupt uploads, reorder pages and retry old submissions. Retain deduplication evidence and cursor behavior after archiving. No pruning before a verified restore. |
| 5 | Increase limits only after exercising busy worlds on the target plan. | Measure repeated traffic on one object separately from many independent worlds. A world with shared water, shipping and settlement still needs a single consistent order. |

Cloudflare's [SQLite API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) documents synchronous transaction rollback on exceptions, database size reporting and 30-day recovery. Operational recovery can rewind credentials and submissions as well as simulation data. Use a fresh lineage after a destructive restore and reconcile outstanding client acknowledgments before allowing writes. [Durable Object class changes](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) address namespace lifecycle. They do not validate an Acreworld state upgrade.
