---
type: study
title: "What a farm agent can actually know"
status: draft
generated: {by: "process:codex"}
---
# What a farm agent can actually know

**Make information a scarce resource.** Give the operator a weather forecast, a work order, a pump meter and a bank balance. Let it decide what it would pay for a soil probe, a field inspection or an independent scale ticket. The value of each comes from decisions it can still change before a deadline.

This is a research and interface design for Fieldwork. The sources document available equipment, software, data or standards. The proposed interfaces, costs, timings and faults below are design choices for simulation. They are independent of which adapters the prototype currently implements. All controls target simulated assets only.

## A measured delivery beats a perfect plan

Imagine a 10 ha field. A morning forecast suggests rain, the nearest soil probe is 14 hours stale and a pump slot closes at noon. A controller asks for 500 m³ of water. This is a 5 mm gross application if completed evenly. Dispatch accepts the job and reserves capacity. A power interruption stops the pump after 360 m³. The flow totalizer buffers the reading and the agent sees it two hours later. An energy meter records 72 kWh.

- The **operator** sees a pending job, then a partial delivery. It must decide whether to use a second slot before that reading arrives. Repeating the original command with the same request ID returns its existing status.
- The **water account** loses 360 m³ under a scenario metered at the pump. Gross depth is 3.6 mm. At an illustrative delivery efficiency of 80%, 2.88 mm reaches the modeled soil before runoff and drainage. The remaining 72 m³ needs an explicit loss destination.
- The **bookkeeper** accrues $10.80 for energy at an illustrative $0.15/kWh. The invoice can arrive days later. Paying it settles the liability once. A missing meter packet cannot erase the bill.
- The **evaluator** can inspect true flow, loss, soil storage and the eventual rainfall. Those values stay private until observed or settled. This makes the timing of the decision measurable even if the crop finishes the season in good shape.

[Oklahoma State’s center-pivot test](https://extension.okstate.edu/fact-sheets/understanding-the-results-of-master-irrigator-center-pivot-energy-efficiency-test) connects measured flow, pressure and energy use. [Minnesota Extension’s water balance](https://extension.umn.edu/natural-resources/conservation/agricultural-soil-and-water/irrigation/evapotranspiration-based-irrigation-scheduling-or-water-balance-method) explains the separate accounting for soil water. The numbers above are illustrative.

## Decisions, instruments and software

Each row defines an independently useful agent job. The software examples establish feasible signal types. A vendor feature alone gives no right to stream that vendor’s data, and says little about the return on investment.

| Enterprise and decision | Evidence available to an operator | Simulation consequence |
|---|---|---|
| Open field · allocate scarce water | [Soil moisture probes](https://extension.umn.edu/natural-resources/conservation/agricultural-soil-and-water/irrigation/soil-moisture-sensors-for-irrigation-scheduling) report local volumetric water content or tension. Combine several depths and locations with a rain gauge, flow, power and reference evapotranspiration (ET₀). | A probe covers a small volume. Give it a depth, calibration and soil zone. Water tension and water content need a soil-specific relationship. A shallow wet reading can coexist with deeper depletion. |
| Grains · schedule combines, trucks and dryers | [Deere Operations Center](https://developer.deere.com/dev-docs/field-operations) exposes processed field work. Position, cut width, moisture and mass flow contribute to a yield map. [Mississippi State](https://cto.extension.msstate.edu/sites/default/files/document/2025-09/P4133_web.pdf) documents flow delay, incorrect widths and calibration error. | Shift observations along the path by the transport delay. Respect overlap and partial swaths. Reconcile the resulting wet mass with truck tickets before learning a zone response. Preserve moisture basis. |
| Orchards · budget water, estimate harvest labor | [UC Davis chill calculator](https://fruitsandnuts.ucdavis.edu/chill-calculator) uses station and model choices. [UC Agriculture and Natural Resources](https://ucanr.edu/sites/default/files/2018-05/283498.pdf) describes stem water potential as an additional almond water-status observation. | A block retains age, cultivar, prior seasons and location. Keep chill metric and model together. Make manual sampling a paid, sparse observation. Harvest estimates by block remain uncertain until grading. |
| Protected crops · trade climate against energy and sale windows | A [Priva climate computer](https://www.priva.com/horticulture/solutions/climate-and-process-computers/priva-compact-cc) coordinates climate, irrigation, lighting and energy. [Wageningen’s greenhouse challenge](https://research.wur.nl/en/datasets/4th-autonomous-greenhouse-challenge-dwarf-tomato-timeseries-and-i/) records climate, controls, outside weather, images and harvest observations. | Model compartment measurements, desired settings, actual equipment positions and energy meters separately. Shared electrical capacity and hourly tariffs couple compartments. Camera counts are estimates. Saleable weight arrives at grading. |
| Grazing · assign paddocks and contract supplemental feed | [DairyNZ](https://www.dairynz.co.nz/feed/fundamentals/pasture-assessment/) describes visual assessment, rising plate meters and seasonal equations converting compressed height to pasture mass. | Charge for walking a route. Store the sampling date, dry-matter basis and conversion model. Reusing the wrong season’s model biases all sampled paddocks together. |
| Dairy · allocate staff, service equipment, schedule pickup | [Lely’s farm example](https://www.lely.com/gb/centers/eglish/farmer-stories/Kieran-McCullugh/) includes robot visits, yield, composition and activity. [ICAR milk recording](https://www.icar.org/Guidelines/02-Overview-Cattle-Milk-Recording.pdf) describes animal identification and sampling. | Treat a visit, an animal-level yield, a tank balance, a shipment and a buyer’s quality result as separate events. A missing ID leaves mass in the tank. Constrain schedules with welfare and staffing requirements independently of revenue. |
| Aquaculture · allocate fleet visits, energy and harvest capacity | [AKVA’s buoy](https://www.akvagroup.com/camera-sensors/environmental-sensors/akva-oceangraphic-enviromental-buoy) records environmental conditions such as current, temperature and oxygen. [Norway’s production-area statistics](https://www.fiskeridir.no/statistikk-tall-og-analyse/data-og-statistikk-om-akvakultur/biomassestatistikk-etter-produksjonsomrade) report biomass at a much coarser scale. | Record instrument location, depth and maintenance. Weather can simultaneously restrict boat access and degrade communications. Give each cohort an uncertain biomass estimate. Use regional statistics only to constrain aggregate scenarios. |
| Storage and packing · dry, hold, grade or divert | [Minnesota Extension](https://extension.umn.edu/agriculture/crop-production/small-grains/storing-wheat-and-barley) discusses temperature cables and uneven moisture migration. [GS1 EPCIS](https://ref.gs1.org/guidelines/epcis-cbv/2.0.0/) captures product handling events and shipment sensor evidence. | A bin average can hide a local loss. Maintain lot identity through splitting, blending, packing and transport. Distinguish packaging a pallet from converting input lots into new products. Track shrink, waste and quality discounts. |
| Sales · nominate deliveries, reserve freight and price risk | [USDA Market News](https://mymarketnews.ams.usda.gov/general-resources/Specialty-Crops) covers shipping-point markets and truck rates. [Iowa State](https://www.extension.iastate.edu/agdm/crops/pdf/a2-73.pdf) explains cash, basis and other grain contracts. | Reported prices are context. Generate executable quotes with buyer, grade, location, volume, expiry, delivery window and freight. Separate committed volume, delivered quantity, accepted grade and final payment. |
| Whole business · assign capital and labor | [farmOS](https://farmos.org/development/api/changes/) relates assets, logs, people and quantities. [Minnesota Extension](https://extension.umn.edu/agriculture/farm-operations-and-systems/agricultural-business-management/farm-finance/income-statement) connects cash records to inventory and accrual adjustments. | Reserve operator hours, equipment, cash and inventory when a job is accepted. Release unused reservations on completion. Show working capital, open commitments, receivables, payables, stock and margin separately. |

**A useful efficiency metric has a denominator and a boundary.** Compare delivered m³ per kWh at a pump, saleable kg per m³ withdrawn at a farm, grade-adjusted margin per hour in a packhouse, or net cash per constrained truck slot. Record replacement labor, downtime, service subscriptions, sensor depreciation and the opportunity cost of a shared bottleneck. An agent maximizing combine utilization can leave trucks queued and earn less for the enterprise.

## Building a replayable data library

Fetch and version inputs outside the training loop. Keep a manifest with provider, exact product, release, query bounds, units, timezone, license and attribution, access date, original checksum, transformation version and the earliest time each item was observable. Preserve original quality flags. If historical publication times are unavailable, impose and disclose a conservative synthetic delay or restrict the data to post-episode evaluation.

| Input and source | Ingest and use | Access boundary or confounder |
|---|---|---|
| Station observations · [NOAA GHCN-Daily](https://www.ncei.noaa.gov/pub/data/ghcn/daily/) and [format guide](https://www.ncei.noaa.gov/pub/data/ghcn/daily/readme.txt) | Freeze stations and years. Decode per-element scaling, quality flags, missing codes and trace precipitation. Track station distance and observation-day boundaries. | Historical daily totals suit forcing and held-out verification. Feeding a full day’s rain to a morning policy leaks the future. A silent station differs from a dry day. |
| Forecasts · [NWS API](https://www.weather.gov/documentation/services-web-api) and [Open-Meteo single runs](https://open-meteo.com/en/docs/single-runs-api) | For live US data use a descriptive User-Agent, resolve point to grid, cache hourly forecasts with receipt time. For historical tests select a model run by initialization and valid time. | Initialization can precede publication. Archive coverage varies by model. A [stitched series](https://open-meteo.com/en/docs/historical-forecast-api) cannot reproduce the exact forecast a grower saw. Check [API access terms](https://open-meteo.com/en/terms) separately from data attribution. |
| Irrigation · [California CIMIS](https://cimis.water.ca.gov/web-api/overview), [quality flags](https://cimis.water.ca.gov/Content/PDF/CurrentFlags2.pdf), [OpenET](https://etdata.org/faqs/) | Use station weather and reference ET for demand inputs. Compare simulated actual ET with spatially aggregated 30 m OpenET estimates over matching dates and fields. | CIMIS web access requires an application key. OpenET is a modeled estimate with regional coverage. Keep reference ET, actual ET and metered withdrawals distinct. Shared inputs can correlate model errors. |
| Soil · [USDA SSURGO](https://www.nrcs.usda.gov/resources/data-and-reports/soil-survey-geographic-database-ssurgo) and [ISRIC SoilGrids](https://isric.org/explore/soilgrids) | Join US map units to components and horizons. Elsewhere use 250 m predictions across six standard depth intervals and their uncertainty. Draw persistent zone parameters per episode. | A map unit can mix soils. Intersect by area and overlap by depth. Conversion from texture to available water capacity requires a documented model or measured data. |
| Canopy and land use · [NASA HLS L30](https://hls.gsfc.nasa.gov/products-description/l30/), [access](https://hls.gsfc.nasa.gov/data-access-and-tools/) and [NASS Cropland Data Layer](https://developers.google.com/earth-engine/datasets/catalog/USDA_NASS_CDL) | Cache image tiles, apply reflectance scaling and quality masks, compute field summaries with valid area fraction. Use previous released crop maps to initialize plausible rotations. | Plan for Earthdata credentials. Clouds and mixed boundary pixels can invalidate a pass. Withhold current-year classified crop maps until published. Spectral indices alone cannot identify the cause of poor growth. |
| Prices and output · [USDA AMS reports API](https://mymarketnews.ams.usda.gov/mars-api/getting-started/basic-instructions) and [NASS Quick Stats](https://quickstats.nass.usda.gov/) | Retain report ID, market level, origin, grade, package, currency, weight basis, release date and revisions. Validate regional production and price distributions separately. | Plan for API keys or freeze permitted downloads. Do not impute a suppressed estimate as zero. A carton price cannot be converted to a weight price without the product’s pack definition. |
| Greenhouse · [WUR 2024 challenge data](https://research.wur.nl/en/datasets/4th-autonomous-greenhouse-challenge-dwarf-tomato-timeseries-and-i/) | Match five-minute climate and control series to four daily canopy captures and manual harvest labels. Hold out whole compartments or operating teams. | One facility and crop. A controller reacts to conditions, so correlations between settings and yield do not identify a causal response. Replay observed controls first. |
| Dairy · [Swiss barn activity and area use](https://zenodo.org/records/14886594) | Minute-sampled files for 20 cows can test identity joins, occupancy and activity autocorrelation. Hold out animals and contiguous days. | The record covers a specific barn. It cannot establish milk prices, production response or general welfare effects. |
| Aquatic conditions · [NOAA NERRS monitoring](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.nodc%3ANERRS-SWMP) | Sample contiguous 15-minute estuarine records with site metadata. Estimate joint environmental variability and empirically observed missing intervals. | Ambient estuarine stations are imperfect proxies for farm locations. Keep farm-specific process dynamics separate and validate them independently. |

**Lowest-friction empirical path.** Start with one station, one year, one field boundary and a separate holdout year. Add a forecast archive with overlapping coverage or explicitly synthetic forecast errors estimated by season and lead time. Attach a released regional price report, a soil prior and a simulated meter. Test the end-to-end economic decision before expanding imagery coverage. The greenhouse challenge is a strong next dataset because controls and observations share a time axis.

## Interoperability without building a universal device driver

Use a narrow internal vocabulary for observations, jobs, allocations, movements, ownership and settlements. Translate external standards at the boundary. Preserve each source’s native identifier and payload hash so an import can be audited or repeated.

| Boundary | Reference and translation |
|---|---|
| Sensor observation | [OGC SensorThings](https://docs.ogc.org/is/15-078r6/15-078r6.html) links a sensor, observed property, datastream and feature of interest. Map phenomenon time to the measurement interval and result time to when the result was produced. Add a separate release clock per recipient. |
| Tractor and implement | [AEF ISOBUS functionalities](https://www.aef-online.org/aef-tour/) distinguish job documentation, geographic operations and section control. Model those as equipment capabilities. ISO-XML task exchange belongs in a batch importer. Avoid assuming every tractor and implement supports every capability. |
| Completed field work | [AgGateway ADAPT](https://adaptstandard.org/) defines agricultural data types, units and operations. A [work record](https://adaptstandard.org/docs/work-record/) can group multiple machine operations on a field. Store planned prescriptions and actual coverage separately. |
| Farm system and permissions | [farmOS JSON:API](https://farmos.org/development/api/changes/) offers a useful asset and event mapping. [Deere’s authorization model](https://developer.deere.com/dev-docs/notifications) requires user and organization access. Scope credentials to an importer. Give agents tenant-filtered records, never provider credentials. |
| Animal records | [ICAR Animal Data Exchange](https://wiki.icar.org/index.php/Section_15_%E2%80%93_Data_Exchange) provides a vocabulary for exchanging animal events. Bind temporary tags to stable identities over time and preserve unresolved readings for reconciliation. |
| Product chain | [GS1 EPCIS and CBV](https://ref.gs1.org/guidelines/epcis-cbv/2.0.0/) give business meaning to observations, aggregation and transformations. Persist input and output quantities, custody, event time, recording time and condition evidence. Physical custody, legal ownership and payment can change on different dates. |

### Example simulation contracts

The following is a proposed wire format. These example names are independent of the prototype API. A public stream should use its own sequence per authorized view. Global sequence gaps could reveal a competitor’s activity.

```json
{
  "schema": "observation.v1",
  "event_id": "event-882",
  "view_seq": 148,
  "source": "meter-7",
  "feature": "field-3/inlet",
  "property": "irrigation_volume",
  "aggregation": "interval_sum",
  "unit": "m3",
  "value": 360,
  "observed_from": "2025-07-10T09:00:00Z",
  "observed_to": "2025-07-10T11:00:00Z",
  "result_at": "2025-07-10T11:01:00Z",
  "available_at": "2025-07-10T13:00:00Z",
  "quality": ["buffered"],
  "calibration": "meter-7/rev2",
  "job_id": "job-43",
  "supersedes": null
}
```

- **Submission.** An action carries tenant, actor, request ID, expected asset revision, expiry, requested amount, units and spending ceiling. Scope deduplication to the tenant and actor. A second payload using the same ID with different content is a conflict. Evaluate competing requests at the same decision boundary with a published, deterministic allocation rule.
- **Receipt.** Emit accepted or rejected, reservation, started, then a terminal outcome with the reason and actual amount. A receipt can expose completion before a separate meter upload. Keep its contents consistent with what that device could know. A bookkeeper sees only permitted receipts and provisional costs.
- **Revision.** A corrected 355 m³ meter estimate arriving tomorrow supersedes event 882 for future reads. Retain the original observation for yesterday’s policy replay. Do not rewrite physical delivery. Post any billing adjustment separately if the contract uses the corrected meter.
- **Forecast.** Key by provider, model version, run time, issue time, available time, target interval, geographic support and ensemble member. Resolve the latest *available* vintage at decision time. Preserve the full member trajectory across lead times. A probability of rain is a different quantity from an expected accumulation.
- **Derived features.** Carry input event IDs, quality, covered fraction, method version and computation completion time. Earliest release is after all permitted inputs and the computation arrive. Apply the same rule to rolling features, summaries, maps, alerts, agent memory and retrospective queries.

Store canonical instants in UTC and retain source timezone and local business day for settlements, daylight-saving transitions and field diaries. Record spatial reference system, geometry version, sensor height or depth, field footprint and aggregation operator. A cumulative meter needs a reset or rollover marker. A number without units or moisture basis goes into quarantine until resolved.

## Simulating information failures

[USDA’s 2025 technology survey](https://esmis.nal.usda.gov/sites/default/release-files/h128nd689/bv73dz25x/n8711q81s/fmpc0825.pdf#page=5) reports US farm internet access of 85% and broadband use of 55%. These farm-level figures do not measure coverage in the back corner of a field. Offer disconnected, intermittently connected and fully instrumented scenarios. A local controller can continue an accepted job while the business agent loses visibility.

For a continuous sensor, start with a spatial and temporal measurement operator applied to the underlying state. Multiply by persistent calibration gain, add offset, accumulated drift and autocorrelated residual, then saturate and quantize. Sample communication delay separately. For counts or categories use detection probabilities, confusion matrices and delayed manual reconciliation. Hide the true fault mode unless an instrument diagnostic or paid inspection reveals it.

| Illustrative stress case | What the policy sees | What to measure |
|---|---|---|
| Battery fails after a run of low-light days | Last value and timestamp, then a sequence gap. A gateway outage affects several streams together. | Decisions based on stale data, fallback quality and recovery time |
| Storm blocks cameras, roads and satellite views | Missing imagery, delayed truck ETA and fewer inspections when conditions are most uncertain | Loss conditional on the joint shock versus independent dropout |
| Sensor moved to another block | Valid numbers with an outdated location until the installation record is corrected | Detection delay, wasted interventions and auditability |
| Flow counter resets after power loss | A smaller cumulative total, then delayed duplicate uploads | Invalid negative volume rejected, single posting of each interval |
| Scale ticket revised or sale downgraded | Initial estimated grade, later authoritative result, separate settlement | Inventory reconciliation, credit utilization and cash shortfalls |
| Highly delayed data crosses episode boundary | Jobs and receivables still open at cutoff | Outstanding obligations included consistently in terminal valuation |

Run each fault in isolation and in combinations. Fit parameters with colocated instruments, independent tickets, maintenance logs and gateway timestamps where available. Otherwise label severity as a scenario parameter and sweep it. Preserve serial dependence by resampling contiguous days or storms. Never infer an instrument’s precision from the number of decimals in its file.

## Agent roles, observability and experiments

A business can run one policy or split responsibilities while using the same resource reservations. Give a **field agent** local measurements and work orders, a **dispatcher** equipment availability and routes, a **commercial agent** inventory grades and buyer quotes, and a **treasurer** bank events, credit and obligations. A **service provider** may see a job polygon and a promised payment while other farms’ internal balances remain private. A public exchange should publish only agreed bids, trades and delayed aggregates. Keep raw telemetry, business records and evaluator state in separate permission scopes.

For software agents expose a bounded query by asset, property, interval and cursor, a quote request, a simulated work-order submission and a receipt lookup. Include units, freshness, remaining budget and data-quality flags in the response. Enforce the same information boundary for a compact RL vector, a dashboard and a language-model tool. Reserve diagnostics with latent truth for offline evaluation. A privileged reward, action mask or rejection reason can leak the hidden state just as easily as a query.

**Operational dashboard.** Show last successful upload, age of the measurement, p50 and p95 delivery lag, valid coverage, source revision, unresolved identities, duplicate rate, outstanding jobs, unbilled work and cash tied up. Trace a unit of output from field or cohort to sale, payment and margin. A warning should identify the decision affected and when its window closes.

**Value-of-information experiment.** Compare a calendar rule, a weather-only policy, a fixed probe, a paid scout, a redundant pair and a perfect-information benchmark with the same assets. Keep exogenous weather, prices and failure draws aligned across policies using stable episode, asset, time and event keys. Let decisions change later inventory and conditions. Train each policy with the observation set it will actually receive.

1. Measure paired differences in discounted enterprise cash flows including terminal inventory, unpaid liabilities, receivables, equipment residual value and sensor costs. Avoid counting both invoice and payment as expense. Report water use, labor, service failures and welfare constraints alongside monetary results.
2. Estimate break-even data subscription cost from the paired gain *before* that cost, over the same period as the offer. Report median, lower-tail mean, insolvency frequency, paired uncertainty and performance by farm scale, region and shock type.
3. Hold out complete years, farms, operators and device families where data permits. Evaluate forecast errors by lead time and reliability by probability bin. Compare joint outage lengths and delivered quantities to field logs. A historical trace can validate a measurement model without validating a new control policy.
4. Enforce replay invariants. Removing future events cannot change an earlier observation. Replaying an upload cannot duplicate cash or stock. A corrected reading cannot alter what a policy previously saw. An unauthorized tenant sees neither data nor revealing cursor gaps. Every simulated transfer balances quantity, loss and payment independently.

The first strong result would be a defensible estimate of **when a better measurement changes a profitable action**. That same benchmark transfers from an irrigation slot to a greenhouse power limit, a dairy pickup or a cold-storage deadline while allowing the physical model of each enterprise to stay specialized.
