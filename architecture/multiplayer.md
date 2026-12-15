# Continuous multiplayer without a distributed clock in the game rules

**Decision proposal · runtime and storage · baseline 24a40b9**

Give each independently simulated economy one authoritative writer and many readers. Independent experiments can scale out immediately. A hundred locations connected by a common auction, bank or water right can live inside one economy. A location in the YAML describes simulated geography. Deciding to place it on another physical machine requires separate evidence.

The first likely bottlenecks in this prototype are replay storage and read amplification. In a local stress case, twelve firms placing unfilled orders generated about 52 kB of new command and event JSON per step. At one step every 2.5 seconds this is 1.80 GB per day before database overhead. Dividing cash settlement between servers would introduce new failure modes without fixing that growth.

All capacity figures below are either documented platform limits, local measurements or explicit planning assumptions. No live Cloudflare throughput test or large-scale multiplayer run is represented here.

## 1. What the first release already provides

This audit and sizing run use the frozen 0.1.0 release at commit 24a40b9, before the YAML and geography changes. The [Worker](../src/runtime/worker.ts) authenticates management and seat requests separately. A created world gets a unique Durable Object ID and per-seat random tokens. The [store](../src/runtime/storage.ts) keeps credential digests, immutable plans keyed by tick and seat, a JSON snapshot row, and one events row per committed boundary. Within one SQLite transaction, the store checks the expected tick, reads plans, runs the [transition](../src/engine.ts), replaces the snapshot and appends events. Clients can verify an accepted submission separately from its execution. The [operator](../scripts/operator.ts) advances locally over HTTP, waiting after each successful response. Once this process stops, time stops.

Those choices give us a good laboratory. They also identify the work needed before hosting a persistent world.

| Present behavior | Consequence under continuous load | First change |
|---|---|---|
| The clock sleeps after a response | Commit latency adds to the period and delays compound | Store the next absolute wake time and expected boundary |
| A single serialized world includes its latest events | Loading one firm's view reads every firm, and the latest frame is written twice | Store facts once and derive bounded read models |
| History deserializes a global frame before filtering by seat | A small reader pays for all other participants' volume | Split public and private rows at projection time |
| Admin replay builds an array as long as the world's lifetime | Even a world with few commands eventually exhausts a request's memory | Page by tick range and store immutable checked segments |
| MCP authenticates every request against the writer before tool calls | Each extra poll consumes at least one RPC, often two | Reduce polls first, then introduce authenticated observation replicas if needed |
| Seed and input plans reconstruct a rules version | Different runtimes or changed content could alter arithmetic or event order | Pin a resolved launch manifest, engine build and state hashes |
| The participant count also affects water capacity | Increasing seats changes economics alongside workload | Fix economic conditions independently for load studies |

Twelve firms, two sites, a 24-action batch limit and one plan per seat define the measured pilot. No extrapolation above those limits establishes that the same implementation will support larger populations. A large launch YAML would also exceed the original management handler’s 2,048-byte request cap quickly. Prefer a separate validated manifest upload and a small create request carrying its immutable digest. For small worlds create the checked, canonical manifest directly in the world's transaction. Large manifests may be cached by digest after verifying their bytes.

## 2. What to borrow from games and where to stop

### Command replication and authoritative execution

The [Age of Empires engineering account](https://zoo.cs.yale.edu/classes/cs538/readings/papers/terrano_1500arch.pdf) describes moving compact orders and scheduling them ahead of execution to accommodate network conditions. This is useful for replay and admission. A peer running a complete copy of this economy could inspect competitors' hidden stocks, scheduled outages and future weather. Keep the full transition on a trusted server and expose filtered observations to clients. Reserve full replay for researchers with explicit access.

[Factorio's desynchronization report](https://www.factorio.com/blog/post/fff-188) describes comparing independently simulated states after divergence. The useful operational practice is to preserve enough context to find the first inconsistent tick. A minimal incident bundle consists of a checkpoint before the divergence, manifest digest, input suffix, per-module digests, expected and actual outputs and engine build. Remove seat credentials and restrict business data to authorized maintainers.

[Factorio's multiplayer packet incident](https://www.factorio.com/blog/post/fff-302) illustrates how an action burst can multiply through broadcast and retries. Open a book only once per boundary and send an incremental result per interested reader. Slow readers need a resume cursor. A single observer must never force every participant's connection to retain its entire backlog.

[Nakama's authoritative match loop](https://heroiclabs.com/docs/nakama/concepts/multiplayer/authoritative/) is the conventional shape to borrow. Messages enter a bounded queue, an authority runs updates on a target cadence, and each update must leave enough time for other operations. A long-running economy additionally needs recovery after an operator disappears, retention across releases and permanent records of settled obligations.

### A connected economy with localized hotspots

CCP's [fleet notification explanation](https://www.eveonline.com/news/view/fleet-fight-notification-tool) describes hosting multiple quiet systems per node and putting a busy system on dedicated capacity. The analogy in a farm economy is a terminal auction on a harvest day, a large elevator during an outage or a cluster of firms drawing from one reservoir. Population count and polygon area both miss the actual contention. Model the interaction graph, measure transactions crossing each proposed cut, and find the resource over which actors compete.

CCP also described [time dilation](https://www.eveonline.com/news/view/introducing-time-dilation-tidi) and its [observed use in a crowded event](https://www.eveonline.com/news/view/observing-the-burn-jita-player-event). Slowing an overloaded simulation buys time for execution. In Acreworld a warehouse bill, a truck ETA and deterioration of its cargo must advance on compatible calendars. Independent regional slowdowns could let an operator arbitrage different clock rates. Slow a whole connected settlement domain together. A world with million-step offline trials can run at a different pace because the two worlds have no shared claims.

## 3. One transition, separate drivers

A fixed increment of simulated time and the wall-time interval between committed steps are two parameters. The pilot uses six hours for the former. Selecting a 2.5-second wall period implies four committed intervals per ten wall seconds, or one simulated day. Do not use request latency, CPU time or missed alarms to increase the duration of a physical update. A logistics module can calculate finer internal stages while the externally visible interval stays fixed.

| Driver | Trigger | How completion is determined |
|---|---|---|
| Offline research | Function call over a prior snapshot and dated input | Return next state and observations, repeat as fast as the caller wants |
| Manual or paused | Authenticated operator submits expected boundary | Commit exactly that boundary once, then pause |
| Continuous | Durable scheduler reaches recorded deadline | Consume the eligible input window and schedule another boundary automatically |
| Forensic replay | Recorded manifest and accepted input sequence | Verify state and event digests at each step, with external delivery disabled |

Controllers, LLM calls and reward calculations stay outside every driver. The authority advances with no participant input. A participant's earlier tariff, actuator configuration or accepted freight order may still operate because those are state in the world. Background market curves are explicitly configured boundary conditions. No built-in business policy is required.

### Proposed continuous clock

Store a control record with world ID, epoch, run mode, committed tick, target period, opening and closing wall instants, and the next maintenance deadline. A simulated command key includes the epoch so that a restored branch cannot accidentally consume an earlier world's submissions. Use wall time only in the scheduling and admission adapter. The engine consumes the resulting sealed input set.

1. At creation, persist the run mode and initial deadline. Arm a wake-up and use an independent, bounded health sweep over active worlds to repair a missing alarm after crashes. For stopped worlds the sweep has no permission to advance. Restrict sweeping to assigned subsets. A centralized health registry must not serialize normal ticks.
2. Authenticate and validate a request before admission. At the writer, check a prior receipt first so late retries can still return the original status. For new requests compare the server's recorded admission instant against a half-open window from open to close. An absent plan is an empty command set. Never backdate late requests and never silently move them to a later market.
3. A wake reads the durable control record. An early, paused or redundant wake cannot force a transition. If a boundary is due, seal the eligible commands and commit the state change, event rows, control update and pending outbound jobs together. All local writes occur in one non-yielding transaction. Remote I/O remains outside that transaction.
4. Re-arm from durable state after commit, checking the earliest pending maintenance or simulation deadline. If the process dies after commit but before re-arming, the next retry or health sweep reads the new deadline. A stale callback has no authority to consume a second step before its own due time. For a deployment with multiple possible clock workers, include an epoch and lease generation in every administrative transition.
5. A small scheduling delay can be absorbed by the next window only if a minimum published decision period remains. Otherwise rebase the next deadline from actual completion, record the slowdown and expose the new deadline to everyone. For an extended scheduling outage, preserve already sealed commands, advance the due interval once and open a full new interval. Never speed through hours of auctions against clients who had no opportunity to participate. A study of unattended catch-up can select a separate explicit driver rule.

[Cloudflare alarms](https://developers.cloudflare.com/durable-objects/api/alarms/) permit a single scheduled alarm per object and use at-least-once delivery with finite retries for exceptions. A scheduler can multiplex due work through that one wake-up. The [Durable Object lifecycle](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/) also allows in-memory state to disappear. A JavaScript interval or constructor flag would be an unreliable source of authority. For tight low-jitter cadences, first measure actual deadline error on the target platform. If jitter remains unacceptable, run a dedicated paced driver that invokes the same expected-tick API. The writer must still reject duplicate or early calls.

### Admission fairness and repeated actions

The current pilot orders firms through seed-derived priority. Retain a stable tie rule independent of TCP arrival order within an open window. For a geographically dispersed cohort, consider a one-window input delay so everybody can inspect the same committed snapshot before a market closes. Publish both the observed tick and intended execution tick. This is a change in the information available to businesses and must be a declared ruleset choice. Acknowledging a plan means the writer committed its intent. Execution, physical delivery and payment remain separate events.

No delayed strategy is needed for a private training loop. It can replay exactly the committed batches, including empty ones. A researcher studying connectivity can inject delays as simulated events with explicit release times rather than treating transient cloud failures as scientific data.

## 4. Capacity model and an actual sizing check

### Local experiment

I exercised the unmodified Acreworld 0.1.0 transition with Node 26.14.0 on arm64, seed 73, 12 firms and two sites. Each run advances 1,100 times. Discard the first 100 steps and measure the next 1,000. A separate in-memory SQLite run inserts the same JSON shapes and primary keys into the pilot schema. At one cent per unit, every bid remains below the outside ask. This isolates the cost of a busy order and expiry stream with few physical changes. A world making frequent deliveries, generating many small lots or filling hundreds of orders could behave differently.

| Per-firm input every step | Transition median / p99 in ms | Plans + events bytes/step | SQLite page growth bytes/step |
|---|---:|---:|---:|
| No plan | 0.060 / 0.108 | 103 | 115 |
| One unfilled bid | 0.107 / 0.248 | 3,399 | 5,665 |
| Eighteen unfilled bids | 0.495 / 0.692 | 52,007 | 53,957 |

The heaviest case ends with a 42,019-byte serialized state, 36,942-byte latest event array and 5,093-byte seat-zero observation. The last two numbers include different kinds of information. The size gap illustrates why global history filtered on every poll is wasteful even for twelve firms. SQLite numbers are changes in allocated pages divided by 1,000. They exclude a persistent write-ahead log, filesystem operations, network requests, credentials and platform billing. Timing covers the synchronous Effect transition only. It excludes SQLite, RPC, authentication, JSON export, MCP transport, cold starts and server queueing. A single local run cannot establish a service percentile or sustainable player count.

At 2.5 wall seconds per tick, 34,560 ticks elapse per day. Under the heaviest local pattern the measured page slope implies about 1.86 decimal GB/day. A naive division of 10 billion bytes by that rate gives 5.36 days. This is a warning about an unbounded journal, not a forecast of an actual exhaustion date. [Cloudflare's platform limits](https://developers.cloudflare.com/durable-objects/platform/limits/) list a 10 GB per-object storage ceiling for paid SQLite-backed objects and a separate size limit for an individual row or value. The single JSON snapshot and single frame row could hit their own limits first. Check the deployed plan's limits again before launch.

Reproduce against the stated baseline in the repo root, after installing the pinned dependencies. The first command times the local transition. The second measures SQLite allocation using the schema extracted from that revision. The scripts are standalone experiments and never open a hosted database.

```sh
node --input-type=module <<'NODE'
import { Effect } from "effect"
import { initialize, observe, advance } from "./src/engine.ts"
import { goods, sites } from "./src/catalog.ts"
const size = x => Buffer.byteLength(JSON.stringify(x))
for (const count of [0, 1, 18]) {
  let w = initialize(73, 12)
  const add = sites.flatMap(site => goods.map(good =>
    ({type:"buy",site,good,quantity:1,limit:1}))).slice(0,count)
  const ms = []
  let written = 0
  for(let t=0;t<1100;t++) {
    const inputs = count ? w.firms.map(f=>({seat:f.seat,tick:t,actions:add})) : []
    const begin = performance.now()
    w = Effect.runSync(advance(w,inputs))
    if(t<100) continue
    ms.push(performance.now()-begin)
    written += size(w.events) + inputs.reduce((z,p)=>z+size(p),0)
  }
  ms.sort((x,y)=>x-y)
  console.log({ count, medianMs:ms[499],p99Ms:ms[989], bytesPerTick:written/1000,
    finalSnapshot:size(w), finalEvents:size(w.events), seat0:size(observe(w,0)) })
}
NODE
```

```sh
node --input-type=module <<'NODE'
import {DatabaseSync} from "node:sqlite"
import {readFileSync} from "node:fs"
import { Effect } from "effect"
import { initialize, advance } from "./src/engine.ts"
import { goods, sites } from "./src/catalog.ts"
const schema=readFileSync("src/storage.ts","utf8").split('this.#db.exec(\u0060')[1].split('\u0060')[0]
for (const count of [0, 1, 18]) {
  const db=new DatabaseSync(':memory:')
  db.exec(schema)
  let w = initialize(73,12)
  const pageBytes = () => db.prepare('PRAGMA page_size').get().page_size*db.prepare('PRAGMA page_count').get().page_count
  db.prepare('insert into district values (1,0,73,12,?)').run(JSON.stringify(w))
  const plan=db.prepare('insert into plans values (?,?,?)')
  const snap=db.prepare('update district set tick=?, snapshot=? where id=1')
  const frame=db.prepare('insert into frames values (?,?)')
  const add=sites.flatMap(site=>goods.map(good=>({type:"buy",site,good,quantity:1,limit:1}))).slice(0,count)
  let baseline=0
  for(let t=0;t<1100;t++) {
    if(t===100) baseline=pageBytes()
    const inputs=count?w.firms.map(f=>({seat:f.seat,tick:t,actions:add})):[]
    for(const p of inputs)plan.run(t,p.seat,JSON.stringify(p))
    w=Effect.runSync(advance(w,inputs))
    snap.run(w.tick,JSON.stringify(w))
    frame.run(w.tick,JSON.stringify(w.events))
  }
  console.log({count,baseline,final:pageBytes(),bytesPerTick:(pageBytes()-baseline)/1000,daysTo10GB:(1e10*2.5/86400)/((pageBytes()-baseline)/1000)})
  db.close()
}
NODE
```

### Request and cost budgets

Let N denote active seats in one world, C requests per seat per interval and T wall seconds per interval. The edge sees approximately NC/T requests per second plus control traffic. With the current adapter each authenticated MCP request calls identify. A stateful tool then calls the writer again. If every request is a single stateful tool call, approximate writer traffic as (2NC + 1)/T including one manual advancement. This excludes MCP handshake traffic, retries, spectators and any subcalls. A one-second synchronized burst can exceed the average substantially.

With twelve seats making one observation and one submission every 2.5 seconds the estimate is 19.6 writer calls per second. For a hypothetical 500 seats under the same pattern it reaches 800. [Cloudflare's guidance](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/) describes 1,000 requests per second per object as a soft limit. CPU, I/O and payloads can bottleneck far earlier. A better path than multiplying polls is to serve seat-scoped committed views and coalesce change notifications. Where possible validate short-lived, scoped capabilities at ingress and bind the generation to writer-side checks so that revocations still work.

Row counts matter independently of bytes. At twelve submitting seats every interval, the primary plan inserts plus a snapshot update and one frame append already imply 14 logical row mutations per step or 483,840 per day at the illustrative pace. Index maintenance, control records, alarms, archiving and projections change the billed total. Record rows read and written, request rate, execution duration, storage growth and archive operations. Compare actual traces with [current Durable Object pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/). Use cost per simulated day per world and cost per active seat-hour as operating measures. No cloud cost, agent token use or wall-clock speed belongs in an agricultural cash ledger unless an experiment deliberately simulates such a service.

## 5. Scale in the order that preserves economic meaning

### Stage A · One writer per independent world

Run many independent worlds, each with an immutable launch manifest and its own SQLite-backed Durable Object. A stateless Worker maps authenticated requests to their authority. Offline runs execute the same pure transition in-process with local input arrays. They require neither cloud accounts nor external model inference. Those are the cheapest paths to Monte Carlo parallelism.

A world owns its own clock, durable command inbox, authoritative state, versioned ledger and pending communications. A rules package describes facts and transitions. A runtime adapter supplies storage, timing, actor identity and export. The Cloudflare object class can host different scenarios using a trusted runtime registry. Adding a map location, product or room requires no new Durable Object class. The [platform architecture guide](https://developers.cloudflare.com/durable-objects/best-practices/architecture-guidance/) recommends choosing boundaries according to coordination requirements and measuring object-level bottlenecks.

Within one writer, replace the single large JSON document when size and rebuild latency justify it. Partition rows by logical component and stable entity ID, storing small hot state separately from large immutable definitions. Keep a due-work index for deliveries, bills and observations. Run continuously integrated processes only at their declared cadence. A dormant lot may age analytically if tests establish equivalence across intervening power failures and transfers. An order missing from a visible observation does not establish that its owning entity can be skipped.

### Stage B · Divide reads, retention and research work

First move archival compression, report generation and full analytics off the authority. Read models carry (world, epoch, committedTick, projectionVersion, audience). A participant can tell which boundary it is seeing. The authority still reserves actual goods and funds when the command executes. The marketplace can offer approximate freshness without ever selling reserved stock a second time.

A transport session can subscribe to a small notification indicating its latest available tick and cursor. For subscribers that need persistent sockets consider [WebSocket Hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/). Keep delivery optional. Reconnect using snapshot plus events after its watermark. If a cursor predates retained history, return an explicit gap response with an authorized recovery route. Coalesce stale notifications before dropping a subscriber and keep a bounded send queue. A broadcast hint can be lost, but a financial receipt must be recoverable.

Archive closed ranges through an outbox. Write a versioned payload keyed by digest to private object storage, verify it and then advance the archive watermark. Retain a hot retry window, compact older command identities into deduplication evidence and trim only verified ranges. [R2's consistency model](https://developers.cloudflare.com/r2/reference/consistency/) supports immediate reads of successful writes through its API. The archive write and SQLite watermark still occur in separate systems. An orphaned object can be reconciled by digest. A pointer to a missing object is a failed checkpoint. Page replay retrieval by a bounded byte budget and exclusive cursor. Preserve a stable high-water mark so a reader cannot mix a changing future into a replay.

### Stage C · Separate authorities only after a failed capacity test

If a single tightly coupled market remains too expensive after read separation, first compare a dedicated long-running match process using the same engine against sharding. A dedicated writer behind a Worker gateway may be simpler than distributed transactions if every participant repeatedly trades the same instrument. It is an escalation option, outside the current Cloudflare-only pilot.

Within Cloudflare, split only when contention analysis shows weakly connected regions with real transit delays. A viable cut gives local authorities control of site custody and plant operations, a single authority for each shared order book and one owning ledger for each spendable balance. Move capacity into an escrow sub-account before using funds outside their home region. Each offer must be backed by a unique, exclusive reservation. A cross-region operation backed by one global auction must respect that auction's single cutoff and tie rule.

A geography with two regions and a pending transfer illustrates the required synchronization. After closing simulated interval t, each producer emits an ordered, sealed manifest for each destination, including an explicit empty manifest. An item dispatched at t for delivery at t+2 cannot appear at t+1, even if a fast network already delivered its message. The destination cannot commit t+2 until every relevant inbound manifest for that horizon is complete. An empty network queue is insufficient evidence. Use application sequence numbers, producer high-water marks, duplicate detection and a metered retry path. If causally necessary data is missing, stall only the affected connected domain and expose lag. Treating a network timeout as crop loss changes the simulation.

The simplest first distributed version coordinates a global barrier at every shared market close. Publish a boundary only once every affected local transaction has committed its phase or durable preparation. Hide tentative views. A unique coordinator record fixes each settlement decision. If operations need repeated same-tick feedback, move them back into a common authority. A measured minimum travel or visibility delay can later allow a region to integrate ahead up to the earliest possible incoming effect. Never assume such a delay for money or global orders.

## 6. A settlement across two regions

This design extends the [contracts study](contracts-finance.md). Physical ownership, custody, balances and claims can all have different authorities. [Durable Object storage](https://developers.cloudflare.com/durable-objects/best-practices/access-durable-objects-storage/) supplies isolated transactions within one object. It does not make messages to other objects part of the same commit. Use an [outbox](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) wherever an accepted business event must lead to a remote obligation. [Cloudflare Queues](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) can redeliver a message and [do not guarantee publication order](https://developers.cloudflare.com/queues/reference/how-queues-works/). A queue is a transport, with the financial decision recorded elsewhere.

Suppose twelve crates sell at 140 cents each on origin acceptance. External freight is 180 cents, paid by the buyer at dispatch. Buyer starts with 2,000 cents. Seller and carrier begin with zero in this illustration.

| Boundary | Durable facts | What can be spent or resold |
|---|---|---|
| 30, reserve | Home ledger locks 1,860 cents. Origin reserves twelve identified units. Carrier reserves capacity. Each authority emits its confirmation. | Buyer has 140 free. Seller cannot offer those units a second time. |
| 31, commit dispatch | Coordinator records one irrevocable settlement ID after checking all reservations. Cash locks become 1,680 cents payable to seller and 180 to carrier. Cargo title shifts to buyer, custody to truck. | The claims exist once even if one regional projection is stale. No destination sale is possible in transit. |
| 32, pay | Each recipient posts its credit under the same settlement ID and a distinct leg key. Reconciliation retires matched obligations. | Buyer 140, seller 1,680, carrier 180. Cash totals 2,000. |
| 33, receive | Destination accepts ten crates and records two damaged. Origin retains an immutable dispatch record. | Buyer has ten saleable crates and bears the two damaged units under these terms. |

Define the transfer ID from world, epoch, local order ID and match sequence. Define each leg by transfer ID, phase, authority and obligation. The recipient inserts the leg key into a table with unique constraint in the same transaction that writes its effect and response. A matching duplicate gets the saved response. A different payload under the same key quarantines the leg and creates an incident. A later phase arriving early remains pending until its prerequisite arrives. One settlement authority owns the durable decision record. Regional credits and debits are projections of that decision while in flight. Never sum a completed credit and its still-visible backing lock as separate assets.

Before a dispatch decision, an authorized abort can release reservations following a durable negative decision. A coordinator timeout alone cannot tell a participant that no commit happened. Recover the decision first. After dispatch, rerouting, spoilage, insurance, repayment or agreed reversal each produce new dated events. A [saga's compensation](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga) is appropriate for genuinely reversible business actions. It cannot unspoil produce, reverse the passage of time or erase binding economic history. A chargeback needs an opposite ledger entry. Delayed delivery needs a new physical outcome.

The practical threshold for introducing this complexity is high. Until a replayed contention test hits a hard limit with a single owner, implement cross-region transport as local state transitions with future effective dates. This preserves exactly the same contractual choices without imposing consensus on every truck.

## 7. Replay, revisions and privacy

### What must be versioned

Preserve the exact user-authored YAML as research provenance. For execution, validate and expand it to a portable manifest, resolve default values and stable IDs, record package and data hashes, and serialize with a canonical encoding such as [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785). Reject duplicate keys before parsing can collapse them. Include units, date conventions, rounding rules, tie-break ordering, clock policy, action schema and any external input tapes. A change in a content package must be observable even if the runtime version stays fixed. Never re-resolve a historical file against today's defaults.

Record both acceptance and actual release or execution tick whenever simulated delay matters. Persist rejected operations that affect the participant's information. Transient HTTP retries do not belong in simulation causality. Key random draws by a stable component namespace, tick, entity and purpose. An extra sensor query must not change tomorrow's weather. Use versioned numeric conventions. Canonical JSON fixes object ordering but cannot reconcile different floating-point results, distinct sort orders or silent integer overflow. Cross-runtime golden traces should compare both outcomes and hidden state, especially near thresholds.

Each commit records prior state digest, tick, manifest digest, canonical batch digest, ordered event digest and next state digest. Store known-good checkpoints at intervals selected by measured replay time. If the target recovery window is 30 seconds, reserve time for detection, loading, verification and reconnection, then bound the replay suffix by the remaining time times sustained verified replay speed. Restore into a private branch, validate the suffix, issue a new epoch and fence earlier writers before admitting fresh plans. Never deliver an external payment or webhook merely because a replay recomputed its event.

[SQLite-backed Durable Object recovery](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) offers object-level point-in-time recovery. For a multi-object world, restoring one region from yesterday can recreate already exported goods or undo its debit after another region retained its credit. Restore the set to a common committed cut or replay the missing settlements from immutable records before authorizing any new transfers.

### Information is an economic asset

* Divide audiences into public, seat-private, named counterparties and privileged researcher. Notifications, cursor pages, snapshots and replay exports need the same visibility rules. Test all four paths independently.
* A controller must be able to run several clients for one firm without granting rights to another. Scope capabilities to world, epoch, seat, operation, expiration and revocation generation. Keep private manifests, seeds, uploaded controller state and logs out of public caches. Separate credentials from replay data.
* A 32-bit seed and a deterministic mixer are useful for reproducibility. They provide no strong secrecy guarantee. If future disturbances must remain unpredictable in a public experiment, keep private randomness separate from public procedural geography, use an auditable secret-backed keyed draw in the authority, publish a commitment before play and disclose only authorized replay material afterward.
* A public trade or a narrow order book can reveal commercial facts by inference even when access filters work. Decide which prices, trade sizes and labels are intentionally public. If aggregation or publication delay is part of a scenario, version it as an information rule. Keep timestamps for measurement, original visibility and revision.
* When logs contain participant-owned information, set retention and deletion policy before inviting players. Be explicit that a redacted archive may support aggregate research but lose exact replay. Do not report deterministic reproduction from an incomplete private tape.

## 8. Release sequence and decision gates

Treat the following as proposed engineering gates, not service commitments.

| Gate | Experiment | Condition to continue |
|---|---|---|
| Parity | Run one manifest through local Effect, the Worker, checkpoint restart and archived replay. Vary retry ordering. | Identical committed state and event digests at every step after canonicalization. No hidden state leaks. |
| Time | Kill the driver before commit, after commit and before re-arm. Deliver duplicate wakes, rejected batches and late orders. | One commit per epoch and tick, no hidden skipped boundary, and recovery follows the published admission rule. |
| Storage | Generate maximal allowed actions, fills, split lots, cooling events and 100 simulated years of sparse frames. Test lost archive acknowledgments. | Hot data obey a measured byte limit. Every trimmed range recovers with matching hashes. Exact historical retries follow a documented retention rule. |
| Residency | Compare many independent small worlds with one heavily contested auction. Include cold starts, connection churn and a burst immediately before closure. | At a provisional 2.5-second wall period, target p99 full commit under 500 ms, pending tick lag no more than one interval in steady state, and no growing inbox over a one-day soak. |
| Privacy | Pair two seats with deliberately different commercial histories. Rotate one key, replay a cursor from another epoch and reconnect through cached views. | No view or response exposes an unauthorized event, pending plan, secret intervention or obsolete authorization. |
| Distributed cut | Run the same multi-region trace on one authority and a partitioned prototype. Duplicate, delay and reorder messages, then restart one authority. | No duplicate claims, missing cargo or divergent effective times. After reconciliation, the same observable facts and economic ledger agree. |

Use matched inputs for every topology. Increase one dimension at a time, including firms, locations, live lots, orders per book, maturities on a single date, stale clients reconnecting and transaction fan-out. Stress the location where every firm wants the same resource. Then compare a dispersed map with identical transaction volume. Report CPU and wall time separately, along with p50/p95/p99 latency, maximum serialized row size, storage slope, commit lag, queue depth and recovery duration. A machine capable of thousands of independent worlds might still struggle with one concentrated exchange.

The first implementation milestone is intentionally small. Preserve the single writer and install durable clock control, paginated journal export, replay checkpoints and seat-scoped views. Keep scenario construction portable across drivers. Let independently run worlds absorb most parallel work. Require a measured failure on that path before committing to geographic sharding.
