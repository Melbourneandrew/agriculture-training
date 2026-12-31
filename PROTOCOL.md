# Acreworld pilot protocol

## Connect a participant

Run the local commands in [README](README.md). The printed world URL ends in `/worlds/<id>/mcp`. Each numbered file contains one seat's `ACREWORLD_TOKEN`. Give a client exactly one of those files. Do not send the operator's key to an agent. For a local Codex CLI configured to read a bearer-token environment variable, start a shell in the repo and use the URL printed by the helper, or derive it from the local pointer.

```sh
id="$(cat tmp/current-world)"
set -a
. "tmp/$id/seat-0.env"
set +a
codex mcp add acreworld --url "${BASE_URL:-http://127.0.0.1:8787}/worlds/$id/mcp" --bearer-token-env-var ACREWORLD_TOKEN
```

Launch the client from an environment that retains that variable. Use distinct client configurations for different participants. The configuration command above is optional and changes that client's settings. The [SDK integration test](scripts/smoke.ts) provides an alternative without changing any client settings.

Use [Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) with an Authorization bearer header on every request. The Worker serves stateless JSON POSTs, rejects browser Origin headers and does not require an SSE stream. No browser UI or inbound webhook is required. Tool results carry serialized JSON in the text block except for Markdown documents and plain error messages. Check the protocol error flag and the operation status.

| Tool | Input | Meaning |
|---|---|---|
| `catalog` | `{}` | Product keys, prices, asset costs, durations, action examples and units |
| `observe` | `{}` | Own cash, debt, pending settlement, stock, busy facilities, visible cargo and public market |
| `submit_plan` | `{tick, actions}` | One immutable plan for the open tick, up to 24 actions |
| `history` | `{after, limit}` | Last committed frames in ascending order after an exclusive tick cursor, up to 50. Optional `gap` reports the missing inclusive range (`fromTick`, `throughTick`) before retained frames |
| `office_open` | `{app?, page?}` | Private desk, current form, revision, document list, pending flag and latest filing feedback |
| `office_document` | `{app?, id}` | A current report or issued Markdown document for this seat |
| `office_submit` | `{app?, tick, revision, signed:true, form, alongside?}` | Compile a form into a game action first, followed by up to 23 other actions, as the immutable plan |

### Business applications

Use `catalog.applications` or the `applications` list from `office_open({})` for discovery. Pass the selected `app` ID on reads and writes. Omission selects `insurance` in worlds with `setup.office`, otherwise `erp`. `office_open` returns structured content and the same JSON as text. The opaque world `scope`, seat, app and page identify the workspace. Select a listed page, read the field keys, input kinds, labels and choices, then send its values under `form` including `form.page`. The embedded MCP App uses the same calls. Its signature is a simulated confirmation.

| Application | Forms beyond `desk` | Records and revisions |
|---|---|---|
| `erp` | `purchase`, `sale`, `work`, `service` | Stock, receivables, work in progress, equipment, quotes and fills. Report revision equals the observed tick. |
| `dispatch` | `shipment`, `move`, `fuel`, `repair`, `tariff` | Fleet, routes, station costs, custody and freight offers. Report revision equals the observed tick. |
| `insurance` | `enrollment`, `monitor`, `planting`, `notice`, `tickets`, `inspection`, `claim` | [Issued records](worlds/farm-office.md) persist. Revision counts the seat's issued records. |

Example sale for the grower in [Harvest](worlds/harvest.yaml), using `office_submit` after `office_open({"app":"erp","page":"sale"})`.

```json
{"app":"erp","tick":0,"revision":0,"signed":true,"form":{"page":"sale","site":"farm","good":"grain","quantity":12,"limit":184}}
```

Report IDs expire on advance. A claim document remains readable. A document ID grants no access to another seat or application. A new plan with a stale first filing is refused before admission. Each filing also checks the revision at its place in execution order. Private `officeDocument` events identify newly issued records. Use `history` to recover individual decisions, including order rejections, after the one-frame feedback window. [Application architecture](architecture/business-software.md) describes how all forms share the same plan slot and replay semantics.

### Native plan example

The initial tick is 0. First call `catalog` and `observe`. For example, submit the following batch for an otherwise uncommitted seat at tick 0 in the classic scenario. For a custom world, first check its sites, routes, facilities and inventory.

```json
{
  "tick": 0,
  "actions": [
    {"type":"build","asset":"mill","site":"valley"},
    {"type":"start","recipe":"milling","site":"valley"}
  ]
}
```

After two advances the eight flour units should be in that depot. A client sleeping through both ticks can call `history` with `after=0`. Save the last returned frame's tick, which may be earlier than the top-level current world tick. Read the next page using that cursor. A response to submission confirms admission. An operation can still fail when another use consumes an input. Empty plans are allowed. Sending an identical plan again, including after advancement, acknowledges a duplicate. Changing it at the same boundary fails. A future submission is rejected.

## Clock and replay

The operator uses the admin bearer, never a participant token. POST `/worlds` accepts either a compiled [world definition](worlds/README.md) or the classic JSON shortcut below. The definition has `version` set to 1, `ruleset` set to `acreworld/0.8.0`, an unsigned 32-bit `seed` and the complete `setup`. The local operator parses YAML into JSON. The Worker validates JSON again before creating any seats. The classic shortcut takes a seed, 1–12 participants and optionally a scenario. The 201 response returns the world ID and a zero-based token array once. The server retains hashes. Protect the response, since anyone holding a seat token can submit its orders. Creating twice makes two worlds.

```json
{
  "seed": 73,
  "participants": 3,
  "scenario": [
    {"type":"waterCut","tick":200,"percent":30},
    {"type":"outage","tick":240,"duration":8}
  ]
}
```

The optional scenario has at most 24 dated events. A water cut removes the integer floor of the specified fraction of current basin storage after natural replenishment, once, before that tick's commands. It does not reassign private rights. An outage disables chilling for a number of six-hour intervals. A naturally occurring interruption can extend it. Participants learn of the event through the resulting public frame. Keep future schedules private when the research design calls for surprise.

POST `/worlds/<id>/step` with `{"tick":0}` commits the transition from 0 to 1. The tick field is a precondition. Retrying a committed step returns the current tick with a duplicate flag. A request from the future fails. The local `clock` utility counts new commits, so a new invocation adds steps. A paused driver leaves the world unchanged. To operate continuously, run a separate driver at the cadence of the experiment. No remote timer is started automatically.

GET `/worlds/<id>/log` is privileged and contains private submitted plans, seed, participant count, scenario and rules version. The entry at index t defines the plans consumed at t. Unsubmitted ticks appear as empty arrays. Exports exclude credentials and pending commands. From ruleset 0.2.0 onward the log includes the private starting definition in `initial`. Its seed alone cannot reproduce the economy. The Worker streams the committed prefix as one JSON document in pages of 128 ticks. Pass the parsed document to the matching revision. The current client checks the ruleset, envelope, nested fields, redundant metadata and tick count before returning a reconstructed world.

```ts
import { Effect } from "effect"
import { replay } from "./src/engine.ts"

const state = Effect.runSync(replay(log))
```

### Resume in a new environment

Both routes require the admin bearer and return HTTP 201 with `{ id, tick, tokens }`. Store the new seat tokens privately. Every request creates a new district, including repeated requests. The original district and its pending submissions remain untouched.

| Request | Body | Result |
| --- | --- | --- |
| POST `/worlds/import` | `{ "log": <parsed log> }` | Rebuild the exported boundary, all committed inputs and seat-filtered event history. |
| POST `/worlds/<id>/fork` | `{ "cursor": { "tick": 12 } }` | Rebuild the source after 12 commits. Plans for tick 12 may now be submitted. |
| POST `/worlds/<id>/fork` | `{ "cursor": { "tick": 12, "seat": 2, "index": 0 } }` | Keep actions through seat 2’s first action at tick 12 in dispatch order. Finish all tick phases and resume at 13. |

Both routes accept either cursor. Omit it to use the latest committed boundary in the log or send `{}` to fork the current committed world. An action cursor cuts inputs. Markets clear again with the retained orders, so even earlier orders may settle differently. An empty plan has no action cursor. Submitted plans awaiting a step are excluded. The destination runs the original rules and regenerates the snapshot and receipts. Imported data is operator-supplied scenario material and does not attest to the source of the actions.

The bounded Worker paths accept an import body up to 1 MiB and a source of at most 1,024 ticks, or the corresponding committed prefix on a direct fork. Restored history is limited to 8 MiB of encoded event arrays. For larger runs export and replay locally. Keep every export and private credential out of participant context.

**Compatibility.** Earlier worlds are read-only under 0.8.0. History and privileged log export remain available. To continue or exactly replay them, use `7b4dd6c` for 0.7.3, `60074d3` for 0.7.2, `f85b5b7` for 0.7.1, `8e748ff` for 0.7.0, `e0a090f` for 0.6.0, `e4318c6` for 0.5.0, `f1e3cd7` for 0.4.0, `bd8233b` for 0.3.0, `b80d473` for 0.2.0 or `24a40b9` for 0.1.0. Replay for 0.1.0 starts with `initialize(log.seed, log.participants, log.scenario)`. Opening a new world from YAML starts another timeline at tick zero.

## Order within a boundary

1. Validate all submitted plans, derive firm priority from the seed, seat and tick, and copy the prior world. One invalid batch is rejected at the transport boundary. No partial submission is recorded.
2. Draw rain, heat, grid and road conditions using the optional climate seed or the world seed. Apply an active [weather episode](worlds/README.md#weather-episodes) before water enters the basin. Its type appears in the public `weather` receipt and `lastWeather.episode` only for affected ticks. Replenish shared water, apply scheduled events in supplied order and expose public receipts at the end. Stock and cash constraints apply to the resulting world.
3. Execute nonmarket commands by firm priority and then action order. A successful build can immediately support production. A declined operation leaves subsequent commands eligible. Freight tariffs take effect for the next tick. Orders are collected separately.
4. Reserve one order per seat, good and site. A buyer must cover its full limit commitment from available cash. A seller must have the full lot. Sort bids descending and asks ascending. Equally priced standing outside orders come before player orders, then firm priority breaks ties. Match compatible quantities to exhaustion. The integer midpoint of the last matched limits sets one uniform price for all fills at that book. The rest expire. One-sided membership prevents self-matching. Trade transfers the oldest eligible stock without renewing shelf life.
5. Take buyer cash and hold seller proceeds until the configured settlement tick (default t+2). External parties have a separate offsetting account. There is no spending against an uncollected receivable. Freight service pays at dispatch. For `ship`, specify the origin in `site` and the destination in `to`. A sole outgoing route can be inferred. A truck leaves the origin and is busy for the route duration plus one tick under a road delay. It parks at the destination. The classic routes take two ticks before delays. Cargo moves one edge and keeps its remaining shelf life. Each additional leg needs its own dispatch.
6. Clear each futures series in declaration order using available cash after spot debits. A completed offset can release funds for the next series.
7. Charge powered cooling and age stored lots, accrue interest and release mature claims. Age goods in transit before delivery. Apply crop uptake and heat exposure, finish jobs and release capacity. Fresh output enters after aging.
8. Mark futures on daily boundaries, release expiring collateral once and process office notices, inspections and expirations, then publish the next reference values. Advance the clock and commit the snapshot and events together.

## Markets and clearing

Read [the world guide](worlds/markets.md) for the price model, configuration and worked numbers. `catalog` lists contracts, underlying index names, locations and input sourcing. `observe` supplies regional `indices`, local `bidsAndAsks` with pressure and available depth, `lastTrades` and active `futures`. Each series includes a common mark, mark tick, open interest and only this seat's signed position (`units`) and `restrictedCents`. `firm.cash` is spendable. Never add notional value to equity.

A participant in Harvest can submit the following through `submit_plan` at tick zero.

```json
{"tick":0,"actions":[
  {"type":"sell","site":"farm","good":"grain","quantity":12,"limit":184},
  {"type":"buy","site":"farm","good":"fertilizer","quantity":5,"limit":110},
  {"type":"future","contract":"grain-d2","side":"short","quantity":10,"limit":200}
]}
```

A different seat must submit a crossing `long` order in the same tick for a hedge to open. Quantities are 1–1,000 underlying units per order. A long limit is a maximum, a short limit a minimum. The spot matching rule applies to a separate book with no outside orders. One admissible order per seat per series can execute, with opposing fills first reducing existing exposure. Reversals are permitted. Limits must be in range and the entire intended net position must be within the series limit. The last order window is the tick immediately before expiry.

At price P, a long unit requires P minus the payoff floor and a short unit requires the cap minus P. Before entry the account must fund the maximum new requirement at its limit. An execution replaces prior security at the fill price with the requirement for the new net position at that price. Its restricted value is then reported at the common mark. Mark at tick zero and every four elapsed ticks using the independent reference clipped to the contract range. Daily changes stay restricted. An offset or expiry releases collateral. Expiry closes remaining exposure at the new mark and never delivers stock. See [the proof and accounting trace](architecture/clearing-design.md#net-positions-and-a-proof-of-funding).

- Public `futureAuction` gives volume, price and open interest after trade. `fixing` gives the daily mark and open interest before any expiry release. `indices` records raw values effective at the resulting tick.
- Private `futureOrder` records an admitted order. `futureExpired` covers the unfilled remainder. `futureFill` records signed delta, execution price, cash change, resulting position and `valuationCents` relative to the previous official mark. `futureMark` records `variationCents` since that mark and any final cash release. For trading profit sum valuation and variation, excluding cash transfers into and out of collateral. For cash reconciliation use `cashDelta` alone. A private `rejected` event explains a declined order.

## Physical actions

Read `catalog` for `unitGrams`, `boundaryGrams`, `fleetRules`, `equipmentRules`, directed routes and local service prices. Read `observe.trucks` for owned vehicles and `observe.firm.depots[site].machines` for stationary units. A machine's key is the asset type and zero-based slot within a depot. A truck ID is a positive integer. Public freight offers count parked, fueled vehicles with at least one tick of condition. A specific route may require more. `ship.truck` is optional and restricted to self-carriage. Hired service automatically selects the first eligible truck.

| Action example | Effect |
|---|---|
| `{"type":"service","site":"mill","asset":"mill","slot":0}` | Restore an idle stationary unit and reserve it for this interval |
| `{"type":"refuel","site":"town","truck":1,"litres":21}` | Buy fuel for a parked truck, rejecting an overfill |
| `{"type":"repair","site":"town","truck":1}` | Restore a parked truck to full condition |
| `{"type":"reposition","site":"town","to":"mill","truck":1}` | Drive an owned truck empty over a directed edge |

See [physical accounting](architecture/physical-ledgers.md) for equations, receipt visibility and simplifications. A truck tariff applies to every outgoing route from that site. A third-party booking can therefore leave a vehicle at a site with no return road.

## Persistent plots in 0.4.0

A plot belongs to a seat, site, asset and zero-based machine slot. `observe.plots` shows only the owner's plots. The owner sees the harvest count and last eight crops, harvest ticks and quantities, the most recent sample if any, and orchard age, recovery and biological readiness. The exact nitrogen stocks, moisture and perennial reserves stay private to the operator. Readiness does not guarantee machine availability.

| Action at the terrace in [Rotation](worlds/rotation.yaml) | Effect |
|---|---|
| `{"type":"start","site":"terrace","recipe":"pulse","slot":1,"water":0}` | Start a 448-tick field job using carried soil moisture and rainfall. Omit `water` to withdraw the full recipe amount. |
| `{"type":"sample_soil","site":"terrace","asset":"field","slot":1}` | Pay 35 cents to estimate moisture and mineral nitrogen at execution. Errors are bounded by 5% of capacity and 100 g respectively. Repeated measurements on a plot in one tick share noise. |
| `{"type":"fertilize","site":"terrace","asset":"field","slot":1,"grams":500}` | Apply 1–5,000 g of mineral nitrogen at 2 cents/g in direct mode. Inventory mode consumes previously acquired 100 g N units at this depot. Commands execute in order. Uptake is bounded each interval. |
| `{"type":"start","site":"terrace","recipe":"picking","slot":1,"water":10}` | Pick for 36 ticks if the stand is ready and a usable machine is available. |

`start.slot` selects a stationary unit. Outdoor `start.water` ranges from zero to 30 units on a field or 10 on an orchard. Crops inherit the plot store, and unused moisture returns to the plot at harvest. Idle plots continue receiving rain and losing water to evaporation.

Moist plots release 1/4,000 of organic nitrogen per interval with fractional carry. Pulses fix a share of their water-supported demand. Grain, pulse and fruit remove nitrogen at harvest. Residue returns to the organic pool. Nitrogen is a constituent of wet mass, recorded separately to avoid double counting. See [the parameters and limits](worlds/README.md#plots-and-perennial-stands) and [biological precedents](architecture/biological-precedents.md).

## Physical and economic conventions

The [catalog](src/domain/catalog.ts) defines goods, recipes and facilities. In the classic scenario a firm opens with 180,000 cents, 20 grain units, 12 feed and 10 fruit at the valley location. Physical units are specific to each product. Conversion ratios describe saleable output, with waste and ancillary inputs outside the modeled boundary. The pilot allows construction at any permitted location up to four units of each type present per depot. Parking arriving trucks can exceed that count. Its immediate build rule abstracts away permitting, land acquisition and capital-project lead times. Productive cycles start on demand. Water is common, with priority rationing by execution order.

- **Production.** Build a compatible facility, then start a recipe. A job locks one machine, consumes its inputs and pays its operating bill. Both grain and pulses take 448 ticks. The orchard recipe represents a picking window on a productive orchard. Livestock, controlled environment and aquaculture use stylized batches. They are deliberately coarse.
- **Water.** Outdoor crops use a synthetic bucket. Of each withdrawal 85 percent reaches the plot, with overflow counted as runoff. A seasonally varying rain draw replenishes the store. Demand uses a sinusoidal canopy factor and heat multiplier. Limited storage reduces uptake. Saleable output depends on cumulative uptake relative to demand. The response form draws on [FAO 56, chapter 8](https://www.fao.org/4/x0490e/x0490e0e.htm). The coefficient 1.25 is a pilot choice for these processes and has no general orchard interpretation. A paid inspection returns an observation with error up to 5 percent of capacity, timestamped before that interval's growth. Repeating the same probe at the same time shares its noise.
- **Storage.** Lot lifetime is expressed in quarter-ticks. Ambient time consumes four units each tick, heat consumes six and active refrigeration consumes one. Fertilizer ages at ambient rate without refrigeration or heat acceleration. Each chiller protects 40 eligible units in order of earliest expiry and costs 65 cents per powered tick when enabled and funded. Refrigeration is a simplified state transition, not a food safety model.
- **Exchange.** External depth is finite per tick. Each site's product pressure responds to net outside fills and recovers over time. Peer transfers preserve local ownership totals and never move the outside reference. Physical settlement, hedging and input consumption follow the [market rules](worlds/markets.md).
- **Finance.** Borrowing creates cash and an equal debt obligation. Interest accrues at a configurable nominal annual rate (default 10 percent) over 1,460 ticks. Fractional cents carry forward. Interest can take debt above the firm’s borrowing limit (default 120,000 cents). Repayment requires available funds and cannot exceed debt. The computational ceiling is 10¹⁵ cents of debt per firm. Any excess interest is waived and reported privately as `interestLimit`. There is no forced liquidation or insolvency administrator. Optional cereal cover pays only on an approved filing.

The pilot has no built-in definition of success. The ledger guards free cash, restricted collateral, pending settlement and the outside account together. Checking this identity does not validate prices, investor behavior or the physical response of a real farm.

## Optional disruptions in 0.7

See the [combined example](worlds/disruption.yaml) and [decision map](research/disruption-decisions.md). A tick remains six simulated hours. Minute offsets order notices and impacts within that interval. Participants can act only at tick boundaries. The public event stream can show a warning, arrival and clearance in one update. Only issued and unexpired warnings persist in the current hail view. Authored future paths remain operator data. A published scenario file is itself full information, so use a private realization for blind experiments.

When configured, water rights are gross limits per seat. Withdrawal debits and applicable cuts appear in private records. Field starts can choose a harvestPolicy of wait or proceed when compaction is enabled. Waiting occupies the job for up to twelve extra ticks. Observe the current due tick. A route closure can change in-flight arrival dates. A temperature rejection can create a private coldAward receivable with a lossId. Settlement records the same identifier. The two entries describe one payment.

### Disruption discovery and ordering in 0.7.1

Read `catalog.clock` for simulated hours and minutes per tick, ticks per day and days per year. `catalog.waterRules.deliveryBps` is the outdoor conveyance rate. `seasonTicks` is null without seasonal rights. The public catalog omits private policies and future incident schedules.

- `observe.coldCover` exists only for the covered seat. It contains the insured good and site, unit value, deductible, limit, settlement delay and status. The states are `available`, `receivable` and `settled`. The latter two include lossId, lostUnits, cents and due. Chillers share one cash budget in setup site order. Only cooling affordable without the outage counts toward compensation. From 0.7.3, only units held at the insured depot with cooling enabled before the first interrupted interval qualify (`outageStock`). Transfers lose eligibility. Extending the outage cannot enroll fresh purchases or output. A later distinct outage determines eligibility anew.
- Optional `setup.commerce.coldChain.incident` requires existing cover. Without it eligible stock losses still pay automatically. With it the first positive covered loss opens a private case. Cover gains states `open` and `expired`. The participant reads `observe.incident` for the last 32 monitored frames and case details. The covered depot omits raw lot thermal state. Grid outages remain observable.
- `subscribe_monitor`, `rent_backup` and `inspect_loss` each require a fee ceiling `maxCents`. Subscription and rental begin on the action tick and exclude their end tick. Rental allocates slots by earliest expiry each outage interval. Arm each subscription with `arm_monitor` and `thresholdDeciC`. During an active armed interval, an outage or threshold crossing issues an alert. An alert at the loss frame provides evidence. Otherwise an inspection can supply it.
- `file_loss` requires matching `lossId`, `evidenceId` and `units`. Correct rejected filings through the loss frame plus `claimTicks`, inclusive. A successful submission at tick T creates a receivable at T+1, due at T+1 plus settlementTicks. Only one payment is possible. See [incident examples](worlds/incidents/README.md).
- `observe.closures` lists announced, still-closed directed routes with from, to and reopens. The field is omitted when empty. A one-tick closure can open and end between observations. Its washout event remains in history.
- Simultaneous hail notices sort by minute, then clearance, warning, arrival, front ID and site ID. Arrival losses compound in that order with integer rounding. The legacy office cereal shock occurs at the exact boundary hailTick × minutesPerTick. World creation rejects a damaging local passage covering that instant. Passage ends are exclusive.
- Frost and wet harvest receipts include the plot asset so an orchard and field at the same numbered slot remain distinct.
