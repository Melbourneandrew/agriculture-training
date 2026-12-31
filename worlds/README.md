# Authoring a world

Try the [16 cold chain scenarios](incidents/README.md). In Valley Dairy, monitor the cooler, dispatch milk, sell it, rent emergency refrigeration and file a claim. Run `npm run study:incidents` for three strategies under the same outage.

Copy [Commons](commons.yaml) for a tiny two-party market, [Creamery](creamery.yaml) for a cash and refrigeration problem, or [Estuary](estuary.yaml) for a supply chain already in motion. The first line in each file points editors at the generated [JSON Schema](world.schema.json). All numbers are illustrative model units. Seat order is the order of the firms list, starting at zero.

```sh
npm ci
npm run world -- worlds/*.yaml
# With the local Worker running and .dev.vars already configured
npm run open -- worlds/estuary.yaml
npm run clock -- 4 1000
```

The validator materializes a world in memory, prints the compiled JSON digest and exits. No Worker or key is required for validation. Opening sends validated JSON to the authenticated Worker. The server revalidates it and creates new seat credentials. Editing YAML later cannot mutate a running instance. Never commit a participant secret, private deal or a hidden intervention to a repository visible to the participants in that experiment.

### Equipment, paperwork and losses

[Claim](claim.yaml) enables `setup.office`. Its [walkthrough and configuration](farm-office.md) cover one regional hail event, a programmable recorder, private documents and a single-season policy per firm. Omit the block to disable this case.

## Smallest useful definition

```yaml
version: 1
ruleset: acreworld/0.8.0
seed: 17
setup:
  water: {initial: 20, capacity: 40}
  sites: [{id: farm}]
  routes: []
  firms:
    - cashCents: 150000
      depots: []
```

The farmer can build a field and start cereal production but has no customer. Add a second firm, or set a market on the site. A configuration can be economically difficult or intentionally isolated. Validation checks whether the structure is coherent. It makes no promise that a firm can thrive.

## The current starting parameters

### World and shocks

| Key under setup | Effect and default |
|---|---|
| `climate.startDay` | 1–365. Day 1 by default. |
| `climate.startQuarter` | 0–3, offset in six-hour increments. Default 0. |
| `climate.dryDays` | First 0–365 days of each year designated dry. Default 120. |
| `climate.rainBps`, `heatBps` | Optional fixed per-tick probabilities in basis points. Without overrides, dry/wet rain probabilities are 600/2,800 and heat probabilities are 4,800/1,200. |
| `climate.roadDelayBps` | Chance of one extra dispatch tick. Default 1,200. |
| `climate.outageBps` | Chance of an eight-tick grid outage starting at a boundary. Default 120. An overlapping event can extend it. |
| `climate.initialOutageTicks` | Already offline at opening, 0–1,460 ticks. Default 0. |
| `water.initial`, `capacity` | Current and maximum shared storage. Nonnegative whole model units. Initial cannot exceed capacity. |
| `water.catchment` | Multiplier on inflow from rain and the wet-season baseline, 0–1,000,000. Default 1 in authored worlds. Setting 0 isolates a finite reservoir. |
| `interventions` | Up to 24 ordered events indexed by **elapsed** ticks starting at zero. `waterCut` removes 1–100 percent of shared water once. `outage` takes a duration of 1–1,460 ticks. |

A basis point is one part in 10,000. Zero really means zero. The simulator only applies a default to an omitted value. Climate is common to the region. A site's market and productive capacity are independent of that choice. To start on day 215 at 06:00 use startDay 215 and startQuarter 1. Tick zero remains the first decision window.

### Weather episodes

[Storm](storm.yaml) fixes the world seed at 82 and the weather seed at 17. In this example the storm affects decisions at ticks 1 and 2. A truck leaving at tick 1 arrives at tick 4 instead of 3. The basin gains ten water units in each storm interval, spills five and finishes with fifteen. The second event can start on any tick from 5 through 8. With seed 17 the heatwave occurs at ticks 8–11.

```yaml
# Inside setup.climate
seed: 17
episodes:
  - {type: storm, startTick: 1, durationTicks: 2}
  - {type: heatwave, startTick: 5, latestStartTick: 8, durationTicks: 4, chanceBps: 7000}
```

Each of up to 64 regional episodes has one chance to occur, defaulting to 10,000 basis points. Zero disables an episode. The onset is uniform across the inclusive window, defaulting to exactly `startTick`. Both start bounds are elapsed ticks from 0 to 1,000,000. The duration of 1–1,460 ticks includes the first affected tick. Possible intervals must be disjoint, even for disabled events. The next episode may start at `latestStartTick + durationTicks`. Reordering windows leaves draws unchanged.

| Type | Override while active |
|---|---|
| `storm` | Set rain to five synthetic units and delay new dispatches one tick. Journeys already underway keep their schedule. |
| `drySpell` | Suppress rain. The wet-season baseline inflow continues. |
| `heatwave` | Set heat on, increasing crop water demand and slowing orchard recovery. |

All other per-tick draws continue. A storm can coincide with a grid outage or an independently scheduled water cut. Participants learn the current episode type from the public weather receipt after the tick commits. Onset bounds, duration, probabilities and seeds stay in the private manifest. The office's separate hail case retains its own rules.

Omit `climate.seed` to use the world seed. Set it to a 32-bit unsigned integer for independent rain, heat, road, grid and episode draws. Use `--random-weather` to replace that number once when opening a YAML world while preserving nonweather draws. Use `--random-seed` to draw a new world seed while preserving any explicit weather seed. Neither flag adds live entropy during a run.

With the local Worker running and a private `.dev.vars`, generate weather once and replay the recorded seed and commands locally.

```sh
npm run open -- worlds/storm.yaml --random-weather
npm run clock -- 13 0
node --env-file=.dev.vars --input-type=module <<'JS'
import { readFileSync } from "node:fs"
import { Effect } from "effect"
import { replay } from "./src/engine.ts"
const id = readFileSync("tmp/current-world", "utf8").trim()
const log = await fetch("http://127.0.0.1:8787/worlds/" + id + "/log", {
  headers: { Authorization: "Bearer " + process.env.ADMIN_KEY },
  redirect: "error",
  signal: AbortSignal.timeout(5000)
}).then(r => r.json())
const w = Effect.runSync(replay(log))
console.log({ tick: w.tick, weatherSeed: w.initial.setup.climate.seed, water: w.water })
JS
```

### Geography, trade and industry

[Configure the markets](markets.md) for `setup.indices`, `setup.futures`, `setup.fertilizerSource` and per-product `market.books`. The [Harvest world](harvest.yaml) demonstrates fixed, scheduled and seeded references, one-way outlets and a financial hedge. For a fresh replayable draw, use `npm run open -- worlds/harvest.yaml --random-seed`.

| Key | Behavior |
|---|---|
| `sites[].id` | A stable identifier, up to 32 lowercase letters, digits or hyphens, starting with a letter. Unique. `constructor` is reserved. |
| `sites[].buildable` | Optional list of permitted **new** assets. Omitting it allows all catalog assets. An empty list prohibits new builds. Existing assets remain operable. |
| `sites[].market` | Omit for peer-only trading. If enabled, `priceBps` is a multiplier on product base price before spread, local pressure and common price shocks. 10,000 means one times base. |
| `market.buys`, `market.sells` | Outside buyer and seller base volumes per product, each 0–10,000. Actual depth is the floor of a draw around that base. Set one side to zero for one-way trade. |
| `market.goods` | Optional subset of goods quoted by the outside market. Defaults to all goods except fertilizer, which joins by default in inventory mode. Peer activity remains possible in any catalog product. |
| `routes[].from`, `to` | Directed edges between two distinct known sites. One edge per ordered pair. No implied reverse connection. |
| `routes[].transitTicks` | 1–1,460 ticks, plus possible road delay. Each dispatch follows one edge. |
| `routes[].capacity` | Maximum units per dispatch, 1–1,000, in product units. Independent of the mass limit. |
| `routes[].baseCents`, `unitCents` | Carrier operating spend per trip plus per unit. The fee paid to a carrier is separately determined by the service tariff. |
| `sites[].fuelCentsPerLitre` | Parked truck refuel price, 0–10,000 cents per litre. Default 150. Zero disables fuel sales. |
| `sites[].repairCentsPerBps` | Parked truck repair price, 0–10,000 cents per basis point. Default 2. Zero disables truck repair. |
| `routes[].distanceKm` | 1–100,000 km. Default 100 times `transitTicks`. Distance drives fuel requirements. |
| `routes[].payloadGrams` | Optional maximum mass per dispatch, 1–1,000,000,000 grams. This and the truck's own mass capacity both apply. |

Trucks move with their cargo and stay at the destination. Each onward leg requires another dispatch. Plan reverse routes and refueling access when you want repeated deliveries. A valid configuration can include a route that no starting truck can complete. See [Round Trip](roundtrip.yaml) and [the seven-tick walkthrough](../architecture/physical-ledgers.md).

### Ownership and financial position

| Key | Behavior |
|---|---|
| `firms[].cashCents` | Opening cash. Required. |
| `firms[].debtCents`, `creditLimitCents` | Opening principal defaults to 0. Additional draws cannot bring debt above the limit, default 120,000. A distressed firm can start over its limit and still repay. |
| `firms[].receivables` | Up to 32 externally funded payments with positive `cents` and `dueTick` at least 1. These are opening assets. The simulation does not invent a second obligation for another participant. |
| `finance.annualInterestBps` | Annual nominal rate, 0–10,000, default 1,000. Fractional cents carry across 1,460 ticks per year. |
| `finance.settlementTicks` | Spot sale proceeds release after this many ticks, default 2. Applies to newly executed trades. |
| `firms[].depots` | List initial nonempty positions by site. A missing position starts with empty capacity, no stock and no service offer. One entry per site. Every firm can trade at every site. |
| `depots[].assets` | One line per asset type with `asset` and `count` from 1–4. Names come from the [catalog](../src/domain/catalog.ts). |
| `assets[].conditionBps` | Optional list for stationary assets. One value per unit in slot order, 0–10,000. Default 10,000 each. |
| `depots[].trucks` | Optional list with exactly one entry per truck counted in this depot's assets. Truck IDs follow firm, depot and truck list order starting at 1. |
| `trucks[].tankLitres`, `fuelLitres` | Tank capacity 1–10,000 litres, default 300. Opening fill from zero to capacity. Default full. |
| `trucks[].conditionBps`, `payloadGrams` | 0–10,000 basis points of condition and 1–1,000,000,000 grams of payload. Defaults are 10,000 and 20,000,000. |
| `depots[].stock` | One line per product with `good`, positive `quantity` and optional `remainingTicks`. A whole ambient tick is four internal quarter-ticks. New stock defaults to full life. |
| `depots[].tariffCents` | Freight charge per unit at origin. Zero closes the service. Requires an idle truck to execute. |
| `depots[].cooling` | Enable powered chilling from the first boundary. It still needs assets, cash and an operating grid. Default false. |

The release limits are 1–32 sites, 0–256 routes, 1–12 firms, 64 KiB of YAML and 64 KiB of compiled JSON. These are input limits. Maximum sustained load needs separate testing. The [decoder](../src/domain/setup.ts) checks reference integrity beyond the editor schema. Run `npm run world -- --schema` after editing those types. YAML 1.2 with a single document, string keys and plain data only. Reject unknown keys, duplicate keys, aliases, anchors, explicit tags and excessive nesting.

### Plots and perennial stands

Each field or orchard creates one plot per asset slot. Use `firms[].depots[].plots` to override up to eight plots at that depot. [Rotation](rotation.yaml) runs two plots of each kind with identical regional weather. Run `npm run rotation` to see the operator trace. Participants receive a narrower [observation](../PROTOCOL.md#persistent-plots-in-040).

| Plot key | Opening rule |
|---|---|
| `asset`, `slot` | Required. Address an existing `field` or `orchard` with a zero-based slot. No repeated addresses. |
| `moisture` | Stored water, default 0. Capacity 30 on fields and 10 on orchards. |
| `mineralNGrams`, `organicNGrams` | Each 0–100,000 grams. Defaults 3,200 and 1,000 respectively. |
| `orchard.ageTicks` | 0–1,000,000. An existing orchard defaults to 5,840 ticks. Newly built stands start at zero. |
| `orchard.reservesBps` | 0–10,000, default 10,000. A stand needs at least 2,500 to start picking. |
| `orchard.recoveryTicks` | 0–1,424 remaining idle ticks, default 0. A positive value prevents picking. |

Only orchard plots accept `orchard`. First bearing is at 2,920 ticks with 25% potential, rising linearly to full potential at 5,840. Reserves scale yield. A harvest consumes 4,200–7,000 reserve points depending on water stress and starts 1,424 ticks of recovery. Idle ticks restore three reserve points or one during heat. Machine service cannot accelerate that biological clock.

For an experiment, change only the initial mineral nitrogen on one plot, then repeat with a different crop sequence. Compare the same crop at the same age. These synthetic plots omit soil layers and local weather. The orchard model only charges crop water demand during picking.

## Worked example · what changes if a payment is six hours late?

[Creamery](creamery.yaml) starts during a one-tick power failure. The milk supplier has a chiller, zero cash, no credit and 24 units with two ambient ticks of life left. A different firm owns the processing equipment. The only external buyer buys cheese. No firm is required to trade.

Run two ticks without submitting plans. Copy the YAML, change only `dueTick` in the supplier’s opening receivable and open a fresh world. These are measured 0.2.0 outcomes at the end of tick 2.

| Payment of 2,000 cents arrives | Cash in cents | Milk units | Remaining life in quarter-ticks |
|---|---:|---:|---:|
| Tick 1 | 1,935 | 24 | 3 |
| Tick 2 | 2,000 | 0 | Expired |

During the outage the milk uses four of its eight quarter-ticks. The next cooling decision happens before the second payment would settle. With cash on hand the equipment consumes 65 cents and the milk ages one quarter-tick. Otherwise the milk ages four and expires. The accounting rule and the equipment rule jointly produce the result. Changing the order of these operations is a rules change. Nothing in the YAML declares a preferred outcome.

## Three more experiments using the same engine

1. **Harvest logistics.** In Estuary, seat 0 owns 10 fruit units with four ambient ticks left. The direct road to port takes five ticks. Sending the fruit there without temperature control loses the lot. The alternative is one tick to junction and two to port with a second booking. Heat can consume the margin. The port's outside buyer exists only for the specified finished products and fruit.
2. **A liquidity interruption.** Move the first firm's externally funded claim from tick 4 to tick 20. Leave weather, stock and debt fixed. A cash constraint can now bind during dispatch without changing total contractual receipts. Compare histories at ticks 4 and 20.
3. **A local economy.** In Commons neither participant can trade with the outside. Offer grain on one side and bid on the other. Then repeat the world with a background grain seller enabled. Inspect who takes title, where cash goes and whether any infrastructure gets built. No client is obligated to place either order.

## What should eventually become configurable?

These are proposed inputs. The current loader deliberately rejects them until their rules and accounting exist.

| Domain | Proposed starting state | Required consistency check |
|---|---|---|
| Land | Polygon, area, tenure expiry, parcel use history, easements | An acre cannot be leased twice over the same interval without explicit common rights |
| Soil | Horizon depth, texture, layered water, carbon pools and salinity | Water and material balances across layers and previous seasons |
| Perennials | Mixed-age cohorts, prior harvest dates, remaining establishment costs | Avoid granting mature yield to an unestablished planting |
| Production in progress | Start date, stage, sunk inputs, cumulative stress, maintenance due | Link committed capacity, consumed stock and remaining work |
| Animals and fisheries | Cohorts, age distribution, housing or tank capacity, committed collections | Reconcile opening animals, feed inventory, output and capacity |
| Weather | Station or gridded record, start timestamp, joint regional shocks, forecast vintages | Only reveal data available as of the decision boundary |
| Infrastructure | Terrain, grid feeders, reservoirs, pumping rights and priority classes | Identify the authority that can allocate each scarce resource |
| Machinery | Opening odometer, maintenance interval, part inventory, owner-installed program | Reconcile custody, exclusive use and service obligations |
| Trade | Order queues, contract positions, basis references, bid validity, export windows | Reserve offered cash or stock and preserve price-time priority |
| Freight | Trucks already in transit, driver hours, route progress, cargo title, remaining cooling | One physical cargo, one custodian, one origin and one possible arrival |
| Finance | Security interests, maturity ladder, credit covenants, guarantees, multi-season insurance | Validate every claim against its counterparty and priority before opening |
| People | Labor calendars, crew qualifications, households, cash needs, cooperative membership | No double-booked people or implicit free labor |
| Information | Sensor location, calibration drift, failure history, observation rights, private reports | No seed or future data exposed through catalog, replay or diagnostics |
| Circular flows | Saleable co-products, recoverable fractions, waste and disposal obligations | Balance conserved mass or energy through every cycle |
| Institutions | Tariffs, water rules, taxes, subsidies, eligibility and effective dates | Distinguish active law, announced future change and hidden intervention |

Use an initialization document for a **new** economy, a checkpoint for exact continuation, and a policy configuration for external controllers. A partial midseason initialization may describe existing assets and debts but cannot reconstruct unobserved history. A future checkpoint import should include pending orders, event queue, lot identities and the exact rules build.

## Combined disruption exercise

Load [disruption.yaml](disruption.yaml) with seed 8106. The operator can remove an individual shock and replay the same participant plans in a newly initialized world for a paired comparison. Keep the original log intact.

At tick zero submit these action arrays in seat order. Use empty plans thereafter.

```json
[
  [
    {"type":"ship","site":"farm","to":"port","good":"grain","quantity":4,"carrier":0,"maxFee":0},
    {"type":"sell","site":"farm","good":"grain","quantity":16,"limit":184},
    {"type":"start","site":"farm","recipe":"cereal","water":20,"harvestPolicy":"wait"}
  ],
  [{"type":"start","site":"port","recipe":"cereal","water":20}]
]
```

The first interval issues a warning. The second interrupts cooling and freight and hits the farm. The third brings a water pulse and hail at the port. At boundary four the truck arrives and the cold claim settles. Frost affects the bearing orchard in the fifth interval. Compare the two private event streams, the public market and the water accounts. The [mechanism map](../research/disruption-decisions.md) gives exact parameter meanings and paired experiments.
