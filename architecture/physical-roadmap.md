# How physical shortages reach an agricultural market

Design study against [Acreworld 0.4](https://github.com/Melbourneandrew/acreworld/tree/f1e3cd7). The market branch introduces an inventory option for nitrogen. Other extensions below are proposals. The YAML fragments with new fields deliberately sit outside the accepted world schema. All fixture sizes, coefficients and control limits below are synthetic unless attributed.

## What to build first

The smallest informative market has two farming districts, one supplier and one transport link. A storm delays the supplier's truck to one district. A firm that held local inventory can still apply its input on time. The other misses part of the uptake window. Their later harvests can differ, and a local buyer can bid for the shortfall. A separate shock to the price of the affected crop would double-count that shortage if the world already models the buyer and seller responses.

Keep the exchange ignorant of weather, animal physiology and machine internals. It needs to know which lots exist, where they sit, who can transfer title and which quality attributes the order requires. A change in production enters the market through available stock, participant orders and explicit external flows. Keep exogenous price paths for influences beyond the modeled economy. There is no guaranteed price change in the absence of trade.

| Priority | Smallest useful implementation | Decision that becomes possible | Condition for proceeding |
|---|---|---|---|
| 1 | Inventoried farm inputs with local title, freight and application receipts | Buy locally, stock up or wait for a shipment | One lot cannot be sold, shipped and consumed simultaneously |
| 2 | Spatial weather, dimensional water and a pinned weather history | Expose two sites to common and local shocks | Water closes per plot and catchment. Reordering sites preserves weather |
| 3 | Local cooling, route exposure and one owner-installed controller | Compare holding inventory, preventive cooling and expedited carriage | Delayed telemetry and cash competition survive replay |
| 4 | A persistent dairy cohort linked to feed, cooling, storage and transport | Compare a continuous feed commitment with seasonal purchases | Animal counts, milk capacity, feed and residue close across empty ticks |
| 5 | Expanded observations, contracts with grade requirements and insurance experiments | Allocate exposure across places and delivery windows | Independent quality and observation records exist before settlement uses them |

This order exploits the existing [tick schedule](../src/domain/step.ts), [custody accounting](../src/domain/materials.ts) and [private observations](../src/domain/views.ts). Keep domain rules inside the existing transaction. External data preparation belongs in an offline importer. Training objectives remain external.

## 1. A supply is a physical good until it is used

In 0.4 the [plot operation](../src/domain/plots.ts) converts cash directly into mineral nitrogen. [Fleet service](../src/domain/fleet.ts) similarly buys fuel when a parked truck requests it. Those boundaries are useful for an isolated experiment. A world studying scarcity needs an explicit choice of supply route.

The market branch's `setup.fertilizerSource: inventory` treats a traded unit as **400 g gross containing 100 g N**, a synthetic 25% formulation. Order quantity counts units. Freight and storage count the full mass. The `fertilize` action specifies nitrogen grams in multiples of 100. Under inventory sourcing a missing local lot must produce a rejection. No implicit emergency purchase or automatic borrowing can bypass the shortage.

A worked check begins with five units at the port. Move three to the valley and apply 200 g N there. Closing depot holdings should be two units at the port and one in the valley, assuming no other activity. Of the original 2,000 g, 1,200 g remain as stock and 800 g cross the application boundary. Of the applied mass, 200 g enter the nitrogen budget and 600 g are outside that subledger. The applied N may move through other pools later that tick. Count it once as input, never a second time as newly manufactured goods. The same sequence with a late truck should decline the application and leave all five units in custody.

**A price check with real units.** The [USDA AMS Illinois report for May 1, 2026](https://mymarketnews.ams.usda.gov/filerepo/sites/default/files/3195/2026-04-27/1321488/ams_3195_00164.pdf#page=1) reports a distributor average ask of $543 per ton for 28-0-0. Interpret the first number as [nitrogen percentage by mass](https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/quick-guide-to-fertilizing-plants). Assuming a US short ton with [2,000 pounds of 453.59237 g each](https://www.nist.gov/system/files/documents/2024/01/14/NIST%20HB%2044%202024%20Appendix%20C%20General%20Tables%20of%20Units%20of%20Measurement.pdf#page=30), the implied cents per 100 g N are

```text
54,300 × 100 / (2,000 × 453.59237 × 0.28) = 21.377
```

The 0.4 fee is 200 cents per 100 g N. That difference motivates separating product, freight and application charges. The quote is a single regional offer on a different formulation, with no evidence of executed quantity or field application cost. It cannot identify market depth or a price response to selling another unit. Keep fractional cents while converting source prices and round once at the defined price tick.

**Next candidate is fuel.** Model distributor stock in litres, gross freight mass by documented product density, truck tank litres and fuel consumed as separate custody states. Fuel in a truck's propulsion tank cannot also be cargo. A refuel action should check owner, location, source stock, pump capacity, available tank volume and any service fee before transferring anything. Existing trucks can open full under 0.4. A scarce-fuel world must also specify initial fuel for *new* vehicles and how that fuel was funded. Otherwise building vehicles can create a parallel supply route. Distinguish grid capacity in kW from energy consumed per interval in kWh. A binding power limit can ration chillers and pumps without creating tradable electricity inventory at a depot.

**Price and quantity evidence.** Use [USDA ERS commodity costs and returns](https://ers.usda.gov/data-products/commodity-costs-and-returns) for regional operating-cost shares, [AMS grain transport](https://www.ams.usda.gov/services/transportation-analysis/gtr) for grain movement and rates, and [AMS refrigerated transport datasets](https://www.ams.usda.gov/services/transportation-analysis/agricultural-refrigerated-truck-quarterly-datasets) for produce lanes. Match commodity, origin, vehicle type, period, unit and whether freight was already included before comparing a delivered cost. A quarterly aggregate cannot identify a six-hour dispatch delay. Retain historical intervals and report which short-run parameters remain assumptions.

## 2. Geography should affect more than transport distance

The [0.4 weather draw](../src/domain/weather.ts) sets one rain value, heat flag, road delay and grid state for every location. [Hydrology](../src/domain/hydrology.ts) scales rain by storage capacity. A plot twice as deep can effectively receive twice the rainfall. That convenient pilot convention has no dimensional interpretation until area, water depth and volume are linked.

A future world could add this fragment under `setup`. It represents one physical region with overlapping weather, grid and catchment memberships. Asset addresses remain independent of station IDs.

```yaml
forcing:
  mode: recorded
  seriesId: district-2018-v1
  startUtc: "2018-01-01T00:00:00Z"
  onExhaustion: stop
zones:
  - {id: upper, station: ridge}
  - {id: lower, station: plain}
catchments:
  - {id: basin, initialL: 400000, capacityL: 500000, inflowSeries: upstream}
sites:
  - {id: farm, zone: upper, catchment: basin, grid: west}
  - {id: port, zone: lower, catchment: basin, grid: west}
```

Resolve `seriesId` against an operator registry before opening. Freeze content digests, units, calendar, quality flags, zone mapping and importer version in the replay bundle. Validate station coverage, all IDs, unique assignment and the first usable interval. A missing chunk pauses the driver before committing, with an explicit failure. Exhaustion never silently wraps a historical year. A replay archive needs the referenced bytes alongside the digest. Keep those bytes and future observations away from participant catalogs. Publicly identifiable historical dates can reveal the future to an external client, so offer an anonymized calendar when surprise matters.

### Three ways to drive the same interval interface

| Mode | Source for each six-hour interval | Main limitation |
|---|---|---|
| Scripted | Bounded fixtures of rain, temperature, humidity, radiation and external inflow per zone | Useful for causality and conservation checks only |
| Recorded | Archived joint measurements or reanalysis aligned to UTC | Coverage gaps, station placement and grid smoothing |
| Seeded blocks | Pick one contiguous block of historical **multisite** vectors near the matching season, keyed by world seed and block index | Seams can break droughts. Rare events outside the archive cannot emerge |

An operator wanting a fresh random episode can draw a seed once, store it privately and reuse the seeded path. Never generate fresh entropy on retry. The [multisite weather literature](https://doi.org/10.1029/2009WR007902) motivates retaining cross-site dependence. Start with a joint block draw because it preserves observed intra-block spatial and temporal structure with minimal fitted parameters. Compare 1-, 7- and 28-day blocks on wet and dry spell lengths, coincident heat, cross-site correlations and joint tail events. An isolated per-site shuffle is a useful negative control. Give roads a declared zone or sequence of zones and grids their own outage state. Two nearby farms may share the rain while losing power at different times.

**Import traps.** The [Copernicus ERA5-Land time-series product](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land-timeseries?tab=download) offers de-accumulated precipitation. The [raw forecast accumulation convention](https://confluence.ecmwf.int/pages/viewpage.action?pageId=753671372) instead places the previous day's 24-hour total at 00 UTC. Difference accumulated steps within a forecast run exactly once. Sum interval precipitation and radiation, compute time-weighted temperatures and retain extremes. Check daily totals across midnight and leap day. Preserve the actual UTC timeline for recorded runs, with a separate mapping to the pilot's 365-day crop calendar. Compare against [NOAA surface observations](https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database) using station flags and collection periods. Flag missing observations. A missing interval and a dry interval convey different information.

**Water accounting.** Give plots an area in m², root-zone storage in litres and named source catchments. One mm over one m² gives one litre. Example for 2,000 m² and 3 mm rainfall gives 6,000 L incident. With 10,000 L opening storage, 2,000 L withdrawal, 300 L conveyance loss, 500 L runoff, 400 L drainage and 1,200 L evapotranspiration, closing storage is 15,600 L. The basin loses 2,000 L. Only routed return flows can replenish it. An imported basin inflow series must exclude local return flows already simulated.

Use [FAO 56 chapter 8](https://www.fao.org/4/X0490E/x0490e0e.htm) as a daily accounting reference. Aggregate interval flows to daily totals for comparison. A six-hour stress rule needs its own evidence. Carry fractional residuals through intervals and debit rain once, including across harvest. Mature orchard demand should persist between picks. Split evaporation from transpiration before assigning water to multiple soil layers. Check the result against the same measured storage depths as the sensors.

## 3. Control a device without embedding an agent

A good first case is a refrigerated depot exposed to local heat, a limited grid and delayed stock readings. The owner can already toggle cooling through [operations](../src/domain/operations.ts). Give that same actuator an optional, bounded program. Build on the [equipment design](logistics-equipment.md#5-programmable-machinery-without-resident-agents) and keep installation, revocation, errors and realized work in the replay log.

The [AEF task-controller functions](https://www.aef-online.org/aef-tour/) distinguish planned site-specific work from the record of actual application. [AgGateway ADAPT work records](https://adaptstandard.org/docs/work-record/) group completed operations by field or crop zone. Apply this separation to the simulation. A participant may request cooling, a controller may accept the command and a grid outage may still leave the goods warm. Assign one operation ID across all three facts. For a future field implement record zone, prescribed quantity, delivered quantity, resource draw, elapsed time and cause of shortfall. Compatibility with the external standards would require a separate adapter.

Example owner-authored installation fragment for a **future** private command, never enabled by default.

```yaml
target: {site: port, actuator: depotCooling}
revision: 3
periodTicks: 1
maxObservationAgeTicks: 2
maxSpendCentsPerTick: 130
rules:
  - when: {sensor: perishableUnits, comparison: above, value: 0}
    request: {enabled: true}
fallback: {enabled: false}
```

Pin the installed revision, target, activation tick and sensor grants. At most one active controller per actuator, one evaluation per boundary and one proposed command. Evaluate ordered predicates against permitted samples with measurement and availability timestamps. A missing or stale sample takes the declared fallback. Manual commands suppress a controller for that actuator at the same tick. Installation or replacement takes effect next tick. Commands use normal ownership, cash, wear, power and capacity checks. A budget is a ceiling on the actuator's realized charge. At the pilot's 65 cents per active chiller this example can fund at most two per tick. A request for more must be curtailed before incurring expense. Programs cannot issue financial orders or inspect hidden weather.

The [USDA transport handbook](https://www.ams.usda.gov/sites/default/files/media/Protecting%20Perishable%20Foods%20During%20Transport%20by%20Truck.pdf#page=13) makes accumulated exposure during handling and transit relevant to quality. Represent commercial quality separately from title. A lot's temperature and accumulated damage survive sale, split and unloading. Initially use a product-specific, bounded exposure table per temperature band, conservative rounding and a measured energy budget. Fit against time-stamped shipment observations before claiming an improvement over quarter-tick aging. Do not infer food safety or exact internal temperature from a refrigeration command.

## 4. Make the barn and the herd independent assets

The [0.4 milking recipe](../src/domain/catalog.ts) consumes six feed units for ten milk units in two ticks. At the [pilot conversion weights](../src/domain/materials.ts) that is 4,800 g of feed plus a fixed 5,200 g boundary allowance. It balances gross material without representing a herd. A firm can leave a barn empty for a year and restart immediately.

Use [USDA ARS IFSM, chapter 8](https://www.ars.usda.gov/ARSUserFiles/80700500/reference%20Manual.pdf#page=91) for the distinction between animal groups at different stages of production and feed requirements. Begin with age and production cohorts. Animal-level identities would be justified later by a traceability use case. Model the herd as a physical stock with a persistent maintenance obligation. Explicitly disable the legacy batch recipe for a cohort barn.

| State | Owner and unit | Transition |
|---|---|---|
| Cohort | Firm, site, barn slot, cohort ID, integer heads, age ticks, stage and ticks in stage | Advance once per interval, including empty plans. Only recorded entries, exits and transfers change head count |
| Feed allocation | Owner's local stock, grams of named feed and dry-matter fraction | An explicit ration reservation transfers eligible lots from depot to trough before market reservation. Age remaining feed there |
| Maintenance and output | Cohort-level water, feed use, accumulated deficit, milk pending collection in grams | Debit measured availability first. Current shortfalls constrain production and carry a bounded deficit. Dry groups require maintenance and produce zero milk |
| Collection | Barn time, capacity, cooling access and packed milk lots | Move collected mass from the pending pool into marketable lots, preserving age. Carry sub-unit remainders. Account for overflow and spoiled stock |
| Residue | Separate owner, location, gross grams and nutrient content | Debit the animal balance before crediting a residual lot. Only an actual subsequent transfer can benefit a plot |

For the first release, use finite cohorts with declared opening ages, durations and explicit replacement purchases. No automatic renewal of expired productive capacity. Keep feed and water obligations active even when milk cannot be collected. Hold feed consumption, water intake, change in body mass, milk output, recoverable residue and unresolved environmental exchange in **one** gross balance. Declare boundary terms before output and track nutrient fractions as constituents. Do not award saleable residue by simply renaming a balancing error. Reject impossible opening occupancy, mixed units, negative pools and age resets on a change of title.

**Calibration check.** [USDA NASS 2024 summary, page 5](https://esmis.nal.usda.gov/sites/default/release-files/4b29b5974/79409w163/2z10zn413/mlkpdi25.pdf#page=5) reports 24,178 lb of milk per milk cow in the United States. The implied average for that leap year is `24,178 × 0.45359237 / 366 ≈ 29.96 kg per cow-day`. This is a population denominator with cows at multiple stages. Assigning the mean to every actively milking animal would mishandle dry periods. Compare simulated totals divided by matching cow-days with the [monthly state series](https://www.nass.usda.gov/Surveys/Guide_to_NASS_Surveys/Milk/index.php). Compare milk produced separately from milk sold and do not infer a per-barn rate from one national average.

## 5. Integration and evidence gates

The future schedule should be explicit and versioned.

1. Read the last committed frame. Freeze all orders, manual requests and controller proposals from observations available at tick t. Prepare the immutable forcing data outside the transaction. Recheck the tick and data digest at admission.
2. Apply current weather and interventions. Credit basin inflows, resolve actual grid and route availability and record the physical facts separately from any delayed reading.
3. Dispatch ordinary operations in seeded priority order. Enforce reservations for named lots, tank and equipment use. An eligible controller acts through the owner's dispatch path. Clear spot orders on the remaining unreserved resources.
4. Evolve stocks, animals, equipment, crops and transit once. Credit a shipment or freshly produced output at the next boundary. A delivery due at t+1 cannot meet an application at t. Ensure feed and output balances use the same cutoff.
5. Post charges, dated settlements and any realized costs at their declared phase. Verify cash, claims, custody, per-plot water and N, cohort head counts and machine capacity before commit. Publish separate public conditions, owner receipts and delayed sensor records.

| Paired check | Evidence to retain | How the model could fail |
|---|---|---|
| Shipment on time vs one tick late | Missed application, stock location, applied N, crop uptake, eventual harvest | Orders use incoming inventory before arrival. A last-minute application erases a season's deficit |
| Shared storm vs isolated district | Zone rain, basin withdrawals, heat exposure at both destinations | A global heat flag survives in one code path. Swapping zone order changes unrelated weather |
| Powered cooler vs outage with the same command | Request, realized energy and charge, remaining quality after transfer | A successful command automatically protects cargo. Resale resets its age |
| Identical herd with and without a buyer | Cow-days, feed use, packed and spoiled milk, residual stock | A closed market suspends maintenance or causes invisible disposal |
| Same series and controller across a restart | Per-tick receipts, private samples, controller revision, cursor, final state | Historical data changed or the controller gained an extra action on resume |

For a first empirical crop study, [USDA ARS Bushland maize](https://www.ars.usda.gov/research/publications/publication/?seqNo115=393683) provides paired water-use, weather, management, growth and yield evidence across six seasons. Predeclare a split, for example 1989, 1990, 1994 and 2013 for development, 2016 and 2018 for held-out comparison. Audit treatment and technology shifts before pooling. Compare daily evapotranspiration error in mm, seasonal water balance and harvest mass per area against the simpler bucket under identical inputs. Report each treatment-year and failures, including days excluded for missing data. Use [NRCS SCAN](https://www.nrcs.usda.gov/resources/data-and-reports/soil-climate-analysis-network) for a separate soil-moisture check only where depth, land cover and weather align. A point measurement does not represent an entire root zone.

Keep the raw source identifier, date, units, transformations, consent or license status, fitted coefficients, split and residuals with each versioned scenario. These are proposed comparisons. No parameters have been fitted and no empirical accuracy is claimed here.
