---
type: study
title: "Disruption studies and counterexamples"
status: draft
generated: {by: "process:codex"}
---
# Disruption studies and counterexamples

Ten mechanisms, ten questions each. Grouping by the decision affected keeps alternative implementations of the same rule together. The original study numbers correspond to evidence, YAML, patch, replay, operator records, regional comparison, independent calculation, commercial impact, observation boundaries and falsification. Each heading retains the original ID. All coefficients and monetary examples are synthetic unless explicitly traced to measurements.

Three independent model sessions per topic examined the same ten briefs with different instructions. The evidence pass used cached search. The arithmetic pass challenged calculations and invariants. The engineering pass compared proposals with the baseline module before integration. They use the same model family. The following are provisional reviewer findings and sometimes conflict. A reviewer marking a claim verified refers only to that cited detail. These notes do not certify calibration, reproduce every source or establish that a feature shipped. See the [implementation map](disruption-decisions.md) for scope.

## Hail passage

### study-weather-1

**Evidence** Verified. [Thomison and Geyer](https://acsess.onlinelibrary.wiley.com/doi/abs/10.1094/CM-2009-1123-01-RS) found 24% versus 7% yield losses following 50% upper versus lower canopy defoliation at silking. Five minutes of hail causing that injury remains unsupported. The 30–80 km/h sensitivity range is assumed.

**Counterexample** The 30 km separation at 60 km/h gives 30 minutes. The forecast provides A 15 minutes and B 45 minutes of warning. At minute 360, A has cleared but B has never been exposed. Distinguish pending exposure from completed passage.

**Engineering** Shared climate and global episodes cannot represent local hail passage. Overlaps studies 2–10. Retain six-hour ticks and support minute-offset exposure boundaries for short events. Defer trajectory geometry, crop-specific yield calibration and additional decision boundaries until demonstrated necessary.

### study-weather-2

**Evidence** Verified. The [NWS California investigation](https://www.weather.gov/media/wrh/online_publications/talite/talite0340.pdf#page=1) documents a 15:35 PDT warning following a large-hail report. The 20% leaf loss, 12-hour intersite separation and 30,000 m²/ha starting leaf area lack empirical calibration.

**Counterexample** Each site loses 60,000 m², correctly totaling 120,000 m². West’s injury at the end of tick 2 coincides with clearance at tick 3. Commit injury before clearance removes exposure eligibility, or an implementation could incorrectly skip the loss.

**Engineering** Adopt the common minimum shared across all studies. Add one authored `hailFront` with stable identity, independent forecast and private half-open site intervals. Preserve existing weather draws and basin accounting. Replace the intervention fallback with explicit type dispatch. Allow late or absent warnings.

### study-weather-3

**Evidence** Verified. [NWS La Crosse](https://www.weather.gov/arx/aug1123) records estimated 1-inch hail at 19:15 and measured 0.50-inch hail two miles west at 19:28. These observations cannot establish single-cell movement. The simulated 24-hour separation and 20%/10% injuries are unsupported assumptions.

**Counterexample** The validator rejects forecasts issued at or after arrival. Setting `issue` to 10 makes the example throw despite otherwise valid exposures. Supporting unwarned or late-warning storms requires separating forecast validity from physical scheduling. The prescribed losses correctly leave 80 and 90 units.

**Engineering** The proposed helper duplicates study 2 and lacks integration, persistent identity and crop mutation. Reuse its interval and severity validation. Reject mandatory advance warnings, exactly two sites and strictly ordered arrivals. Standardize injury at arrival unless delayed physical damage has independent justification.

### study-weather-4

**Evidence** Verified. [NWS Norman](https://preview.weather.gov/oun/events-20240519) records 1.50-inch hail three miles west of Crawford at 16:45 CST on May 19, 2024. The report provides no calibration for 30%/20% injury, 12-hour exposure or harvesting restrictions.

**Counterexample** At tick 12, A retains 30 healthy, 30 injured and 40 protected units. B retains 80 healthy and 20 injured. Reapplying B’s injury produces 64 healthy and 36 injured, still totaling 100. Conservation therefore cannot detect duplicate damage.

**Engineering** Baseline lacks assessment scheduling and local operating restrictions. Extend the shared design with delayed assessments and deterministic clearance-before-arrival ordering. Test recovery across commit boundaries and separate command deduplication from injury deduplication. Reconcile harvest eligibility with actual command ordering before imposing restrictions.

### study-weather-5

**Evidence** Verified. [USDA 26-BR §14](https://www.rma.usda.gov/sites/default/files/2025-11/Basic-Provisions-26-BR.pdf#page=26) requires notice within 72 hours of discovery, capped at 15 days after insurance ends, with oral notices confirmed in writing within 15 days. The 20%/5% injury counts and six-hour shelter window are synthetic.

**Counterexample** The 72-hour deadline correctly falls at tick 118. Shelter requested at 103 completes exactly at B’s arrival tick 104, so completion must precede exposure. Delaying A’s public report one tick eliminates that response opportunity, although the earlier forecast could still motivate shelter.

**Engineering** Baseline lacks differentiated publication and observation channels. Combine with study 9 using separate issuance, availability and observation timestamps, revision history and access controls. Resolve clearance-time injury against studies 4, 6 and 7 by recording physical injury at arrival. Defer insurance notices and shelter mechanics.

### study-weather-6

**Evidence** Verified. [NWS Des Moines](https://www.weather.gov/dmx/WindDrivenHail-08092009) reports 45,000 acres completely lost and another 55,000 suffering at least 60% loss during combined wind and hail. The uniform 20% simulated loss and 95% acceptance threshold lack empirical support. The 89.7% calculation is correct.

**Counterexample** For starting offsets 0–322, both reports occupy one tick. Offsets 323–359 cross the boundary. Thus only 37/360, or 10.28%, preserve distinct arrival ticks, far below the proposed 95% threshold. Minute ordering alone still requires explicit command opportunities.

**Engineering** Global outage expiry provides a reusable timing pattern, but cannot track repeated local encounters. Strengthen studies 2 and 7’s deduplication key to include encounter and affected asset. Add the 360-offset timing sensitivity test. Defer additional participant decision opportunities until operational requirements justify them.

### study-weather-7

**Evidence** Verified. [Rao’s 1986 dissertation](https://digitalcommons.unl.edu/dissertations/AAI8706243/) reports 9% higher yields for defoliated corn during the unusually dry 1983 season. Artificial defoliation under experimental irrigation conditions cannot establish general hail benefits. The 20% tissue loss and 12-hour exposures remain uncalibrated.

**Counterexample** Repeated damage leaves 1,000 × 0.8² = 640 units per site. Total loss rises from 400 to 720, correctly overstating damage by 80%. The reference calculation contains no checkpoint or retry mechanism, so its seven events cannot establish recovery idempotence.

**Engineering** The standalone oracle duplicates the proposed lifecycle without exercising baseline integration. Retain it as a regression fixture checking every site-tick, seven hail events, unchanged background draws and duplicate injury prevention. Count hail events separately from existing weather receipts. Treat 20% injury as synthetic.

### study-weather-8

**Evidence** Verified. [NWS Cheyenne](https://www.weather.gov/cys/hailclimo) documents population-related reporting bias and increased quarter-sized reports following the 2010 threshold change. [GTA Award 372](https://graintrade.org.au/wp-content/uploads/2025/01/GTA-Arb-372-Final-Award.pdf#page=8) confirms delivery-instruction disputes. The 30-tonne loss, A$50/t spread and A$500 payment failure are synthetic.

**Counterexample** Closing cash correctly equals A$1,000 + A$21,000 − A$1,500 = A$20,500. Payment failure begins above 20 tonnes of shortfall. The fixture never exercises an intervening operational decision, so simultaneous hail with identical losses could reproduce every settlement figure.

**Engineering** The baseline exposes neither depot inventory damage nor contractual settlement. Reuse study 6’s asset-specific exposure mechanism for vulnerable stored grain. Defer merchant default, replacement valuation and arrears accounting to separate domain work. Simultaneous hail is unsuitable for testing staggered operational decisions.

### study-weather-9

**Evidence** Verified. [NWS Hastings](https://www.weather.gov/gid/55126) records a 18:41 report describing storm impact approximately 20 minutes earlier, supporting separate occurrence and reporting timestamps. The six-hour intersite interval, 100 paired variants and perfect replay requirement are engineering assumptions without empirical calibration.

**Counterexample** Assessments at ticks 112 and 113 occur 72 hours after arrival but only 66 hours after clearance. If recovery requires three full days after exposure ends, use ticks 113 and 114. The leakage test must also preserve identical public observations across variants.

**Engineering** The global weather receipt could disclose local hail if extended indiscriminately. Participant projections are unverified. Add authorization and release-time filtering plus paired hidden-track tests, including forecast misses. Combine with study 5. Defer separate random streams because authored schedules require no additional draws.

### study-weather-10

**Evidence** Verified. [Kopp et al.](https://amt.copernicus.org/articles/16/3487/2023/) report 75th-percentile hailfall durations of 4.4 and 7.7 minutes using five- and twenty-minute separation criteria. The five-minute exposure is plausible. Fixed 20% injury and ten-minute/ten-percentage-point tolerances remain unsupported.

**Counterexample** A single recorded impact makes retrospective arrival and clearance identical, producing an empty half-open exposure interval despite confirmed hail. Define an exclusive endpoint after the final impact and distinguish that endpoint from the later confirmation time. Otherwise the model can discard genuine exposure.

**Engineering** Minute-resolution exposure duplicates study 1 and conflicts with tick-only fixtures. Use one canonical minute-based schedule accepting tick-aligned inputs, with deterministic same-tick ordering. Add short-duration, checkpoint and unexposed-site tests. Defer empirical trajectory and injury calibration. The proposed tolerances remain unvalidated.

## Flood routing

### study-hydrology-1

**Evidence** Verified. [NWS](https://www.weather.gov/dmx/140630summary) reports 1–2 inches within 30 minutes. [USACE](https://www.hec.usace.army.mil/confluence/rasdocs/r2dum/6.2/developing-a-terrain-model-and-geospatial-layers/infiltration-methods) confirms Group C infiltration of 0.05–0.15 inches/hour. The selected 3 mm/hour, 2 mm deficit and reservoir dimensions remain uncalibrated. The 5 m³ spill is mathematically correct under those assumptions.

**Counterexample** Infiltration is min(300, 15, 20) = 15 m³. Spill is 20 + 285 − 300 = 5 m³. The sensitivity bounds also check out. Spill disappears at an infiltration rate of 4 mm/hour, provided at least 20 m³ of soil capacity remains available.

**Engineering** Storage bounds, runoff and spill already exist. Rate limits, physical units and connected drainage are missing. Consolidate with 2, 7, 9 and 10. Defer production coupling until contributing areas and integer basin conversions are defined. Retain the 5 m³ spill fixture and double-counting tests.

### study-hydrology-2

**Evidence** Verified mechanism. [USACE](https://www.hec.usace.army.mil/confluence/hmsdocs/hmstrm/canopy-surface-infiltration-and-runoff-volume/infiltration/deficit-and-constant-loss-model) permits percolation through saturated soil. The 17.1% spill reduction follows correctly from synthetic inputs. Rainfall, infiltration, storage, instantaneous routing and the 50% release lack empirical calibration. Total exported water remains unchanged.

**Counterexample** The 60 m³ export reduces uncontrolled spill by 17.14% and peak hourly spill by 7.69%. A uniform one-tick routing delay merely shifts both spill sequences because tick 0 is dry and subsequent withdrawals are absent. The proposed reversal experiment cannot distinguish policies by peak magnitude.

**Engineering** Duplicates 1’s connected model. Existing `waterCut` already applies after overflow, making the dry opening tick suitable for pre-storm export. Add the five-tick counterfactual to shared fixtures, checking 350 versus 290 m³ spill, actual exports and duplicate rainfall rejection. Preserve existing intervention ordering.

### study-hydrology-3

**Evidence** Verified. [FAO Equation 85](https://www.fao.org/4/x0490e/x0490e0e.htm) distinguishes precipitation, runoff, evapotranspiration and deep percolation. Equating infiltration with retained root-zone water omits drainage. The 25-unit pulse and 21-unit spill are synthetic. The assumed `src/domain/water.ts` attribution and verifier behavior remain unverified.

**Counterexample** The verifier accepts either 35 or 36 units of pulse-inclusive inflow. With `dry=false`, only 36 is valid. Recording inflow 35 and spill 20 preserves basin closure and passes the proposed inflow check. Verification must independently establish the authoritative dry flag.

**Engineering** Best minimal baseline extension. Add a zero-default integer upstream pulse, explicit retained rainfall, rainfall partition verification and pre-debit irrigation validation. Preserve independent catchments. Verify inflow against authoritative weather and scheduled pulses because the proposed patch accepts either dry state. Share pulse handling with 4, 5 and 9.

### study-hydrology-4

**Evidence** Verified. [FAO](https://www.fao.org/4/x0490e/x0490e0e.htm) supports deep percolation above field capacity, making runoff overestimation plausible. The claimed 85% irrigation delivery, 0.004 rainfall multiplier and 0.1 evaporation lack independently verified implementation evidence. The additional 40-unit operation depends entirely on assumed withdrawal rules.

**Counterexample** The flood balance closes at 120 = 20 + 60 + 40. Reversing command priority makes B succeed and A fail in the baseline, leaving 50 units instead of 30. The claimed additional 40-unit operation therefore depends on deterministic admission order.

**Engineering** Reuse 3’s pulse before existing overflow and withdrawals. Add sequential admission tests for competing indivisible withdrawals and independently verify scheduled inflow. `startWater` delegates debiting to its caller. Admission ordering, atomic persistence and retry deduplication belong outside this module and remain unverified.

### study-hydrology-5

**Evidence** Verified. [USGS](https://www.usgs.gov/faqs/how-often-are-real-time-streamflow-data-updated?items_per_page=6&page=0) confirms typical 15-minute recording and hourly transmission. [FEMA Table I-1](https://www.fema.gov/sites/default/files/2020-08/eap_federal_guidelines_fema_p-64.pdf#page=71) genuinely documents an incident log, although the memo’s alternate URL remains unverified. One- and two-tick disclosure delays and the two-unit infiltration ceiling are unsupported assumptions.

**Counterexample** The flood balance is 222 = 100 + 98.9 + 21 + 2 + 0.1. Increasing infiltration capacity from two to four raises infiltration only to three because soil headroom binds. Capacities of three and four are observationally indistinguishable in this fixture.

**Engineering** `idleBalances` already reconciles fallow plots. Extend verification to occupied and harvested plots using attributable flows and custody transfers. Share optional infiltration limits with 10 and delayed observations with 9. Preserve exported runoff under independent drainage. Defer incident paperwork and publication workflows to their respective domains.

### study-hydrology-6

**Evidence** Verified. USGS reports [Chemung](https://pubs.usgs.gov/wsp/0915/report.pdf#page=106) rainfall/runoff of 4.90/1.91 inches and [Harrisburg](https://pubs.usgs.gov/wsp/0915/report.pdf#page=130) 4.96/3.44 inches. The 39.0%, 69.4% and approximately 44% transfer error calculations hold. Harrisburg’s Table 84 is on PDF page 130, not 120. Moisture causation and simulated capacities remain unverified.

**Counterexample** Applying Chemung’s coefficient predicts 1.933 inches, understating Harrisburg runoff by 43.8%. A universal coefficient meeting both 20% relative-error thresholds would need to lie simultaneously in approximately [0.312, 0.468] and [0.555, 0.832]. These intervals are disjoint.

**Engineering** Plot moisture already captures antecedent conditions, but catchment storage is absent. Unlike 1 and 7, this model omits infiltration-rate limits. Defer a separate catchment store pending unit conversion and drainage definitions. Retain dry-versus-wet sensitivity fixtures without treating chosen runoff fractions as regional validation.

### study-hydrology-7

**Evidence** Verified. [USACE](https://www.hec.usace.army.mil/confluence/hmsdocs/hmsum/4.6/subbasin-elements/selecting-a-loss-method) explicitly permits infiltration and percolation at saturation. The assumed 40 mm storm, 120 m³/hour infiltration ceiling and storage capacities lack field support. The 150 m³ spill and 33% sensitivity increase are correct conditional calculations.

**Counterexample** The sweep contains 101 × 3 × 3 = 909 combinations. The defective spill mutation remains undetectable whenever runoff fits available basin space. At baseline storage, exactly 25 mm rainfall produces zero spill, while 26 mm produces 10 m³. Require mutation rejection only when spill is positive.

**Engineering** Connected routing duplicates 1 and 2. Reuse the standalone calculation as a reference oracle and add its 909-case boundary sweep, including omitted-spill rejection. Require matching runoff transfers between contributing and receiving stores. Keep exact integer assertions confined to integer fixtures and basin accounting because root stores are continuous.

### study-hydrology-8

**Evidence** Unverified freight relationship. [USACE](https://www.hec.usace.army.mil/confluence/hmsdocs/hmstrm/reservoir-modeling/reservoir-modeling-concepts-and-equations) supports reservoir continuity but supplies no road-closure evidence. The 15-unit threshold, 24-hour disruption, freight rates and penalties are invented scenario parameters. The $680 deterioration is arithmetically correct, with no demonstrated empirical predictive validity.

**Counterexample** The $680 deterioration reconciles as $380 closing cash versus negative $300 net position. However, a carrier delivering before 06:00 on June 15 avoids the closure entirely. Specify departure time, journey duration and route occupancy to establish that the 24-hour closure necessarily prevents timely delivery.

**Engineering** Existing rainfall, overflow and idle evaporation reproduce the proposed water arithmetic with normalized capacities. No hydrology change is needed. Test a configurable timed route closure driven by `overflow`, independently of field runoff. Defer freight cancellation, revenue eligibility and arrears enforcement to logistics and finance implementations absent from the baseline.

### study-hydrology-9

**Evidence** Verified. [USACE](https://www.hec.usace.army.mil/confluence/hmsdocs/hmsum/4.6/subbasin-elements/selecting-a-loss-method) confirms effectively unlimited infiltration while moisture deficit remains. [USGS](https://www.usgs.gov/faqs/how-often-are-real-time-streamflow-data-updated?items_per_page=6&page=0) confirms typical recording and transmission intervals. The five-unit ceiling, one-tick delay and 23-unit spill remain synthetic. Actual participant information leakage is unverified.

**Counterexample** Delayed routing closes exactly at 133 = 10 + 100 + 15 + 8, including runoff in transit. With no intervening withdrawals, the following tick spills another eight units, restoring cumulative spill to 23. The queue must persist across restarts and enter every conservation check.

**Engineering** Combines connected routing from 1 and 7, upstream pulses from 3 and delayed telemetry from 5. Disable overlapping catchment inflow only in connected fixtures. Add compensating-store corruption tests and participant visibility tests before disclosure. Keep observation filtering outside water accounting and defer persistent routing queues.

### study-hydrology-10

**Evidence** Verified. [USDA Walnut Gulch documentation](https://www.ars.usda.gov/ARSUserFiles/20221000/WGBrochure.pdf#page=31) confirms the 2 × 6.1 m application area and infiltration research. The 20 mm/hour ceiling, 15 m³ spill and 5%, 10%, 25% acceptance thresholds lack empirical support. The `src/domain/finance.ts` water-code citation is unverified and potentially misattributed.

**Counterexample** The rate ceiling permits 10 m³ infiltration, yielding 20 m³ runoff and 15 m³ spill. At observed runoff 17 m³ and spill 12 m³, both prediction errors equal the permitted 3 m³. Combined error falls from 29 to 6 m³, a 79.3% improvement.

**Engineering** Consolidate rate-limited infiltration with 1, 5 and 7. Add an optional per-interval ceiling to `wet()` and matching independent `idleBalances` verification, preserving unlimited-rate defaults. Retain the 15 m³ spill comparison as a connected-model fixture. Defer production routing and calibrated defaults pending measurements and compatible volume conversions.

## Water rights

### study-water-1

**Evidence** [USGS measurements](https://pubs.usgs.gov/sir/2006/5164/pdf/SIR2006-5164_508.pdf#page=53) confirm Picketwire losses of 7–23% and Chilili losses of 2–34%. [DWR](https://water.ca.gov/-/media/DWR-Website/Web-Pages/Programs/State-Water-Project/Management/SWP-Water-Contractors/Files/NTC_21-06_032321.pdf) confirms the calculated 50.3% allocation reduction. Neither establishes uniform 20% conveyance losses or equal farm-level cuts.

**Counterexample** Intervention withdrawals reconcile at 60 + 30 = 90 AF. Delivery is 72 AF, loss 18 AF, and stock 110 AF. Halving unused rights instead permits 110 AF cumulatively, confirming the 10 AF overrun. Historical excess must enter entitlement reconciliation whenever prior withdrawals exceed revised ceilings.

**Engineering** `tend()` lacks per-farm entitlement checks. Add seasonal ceilings and cumulative gross withdrawals, applying dated revisions before pumping without changing physical stock. Consolidate with studies 5, 6, 8 and 10. Defer partial fulfillment to preserve existing rejection behavior.

### study-water-2

**Evidence** [Reclamation’s assessment](https://www.usbr.gov/mp/nepa/includes/documentShow.php?Doc_ID=42944#page=157) confirms full historical supply for A-contract holders above 60% project availability. The exact boundary remains ambiguous. [FAO](https://www.fao.org/4/T7202E/t7202e08.htm) supports indicative 80% efficiency for short sandy canals. Halving unused rights lacks empirical support.

**Counterexample** Both farms retain 15 m³ after curtailment. Subsequent withdrawals total 25 + 5 = 30 m³, yielding 70 m³ cumulatively and 1,050 cents in fees. Order independence depends on sufficient physical supply. With only 20 m³ available at tick two, reversing execution changes individual fulfillment.

**Engineering** Duplicates individual withdrawal accounting but cuts unused balances, conflicting with study 1’s seasonal ceilings. Its clipping also changes admission semantics. Defer both alternatives pending contractual requirements. Retain independent reconciliation of withdrawals, deliveries, losses and retired rights.

### study-water-3

**Evidence** [Reclamation](https://www.usbr.gov/newsroom/news-release/4617) confirms the August 2023 curtailment warning and subsequent preservation of the 260,000 acre-foot allocation. This supports distinguishing warnings from effective decisions. The proposed 25% unused-rights reduction and 80% efficiency remain uncalibrated assumptions.

**Counterexample** The 25% cut leaves 30 units per farm, so rejecting A and accepting B produces 50 cumulative withdrawals and 750 cents in fees. Rounding creates a boundary case. A remaining entitlement of one unit becomes zero, effectively imposing a 100% cut.

**Engineering** Add positive safe-integer validation before calculating irrigation fees. Zero currently triggers inspection, while negative quantities can produce negative fees. Reuse the common entitlement ledger. Defer its hardcoded 25% unused-balance cut. Verify `irrigate()` before adding conveyance losses to prevent double counting.

### study-water-4

**Evidence** [DWR Notice 21-06](https://water.ca.gov/-/media/DWR-Website/Web-Pages/Programs/State-Water-Project/Management/SWP-Water-Contractors/Files/NTC_21-06_032321.pdf) confirms the March 23 reduction from 422,848 to 210,266 acre-feet. DWR would automatically scale schedules unless contractors submitted replacements. The 30% cut, 80% efficiency and seat-based priority lack site-specific evidence.

**Counterexample** The 12 combinations correctly equal two scenarios × two arrival orders × three crash conditions. Swapping seat priority produces intervention withdrawals A/B of 20/50, compared with 60/10 originally. Both outcomes conserve 70 units, demonstrating that deterministic accounting alone cannot establish fair access.

**Engineering** Shared authorization conflicts with individual entitlements and permits priority-based capture. Defer shared rights and seat ordering. Retain duplicate-command and crash-recovery tests covering accepted and rejected requests. The supplied module exposes no command identifiers or recovery guarantees.

### study-water-5

**Evidence** [California’s Water Board](https://www.waterboards.ca.gov/waterrights/water_issues/programs/drought/delta/curtailment-compliance-and-responses.html) confirms mandatory status monitoring and cessation of curtailed diversions, with regulation expiry August 14, 2023. Actual compliance is unproven. WaterNSW’s specific negative-balance attribution remains unverified. The 40% cut, 10% loss and two-tick delay are synthetic.

**Counterexample** Revised balances are 36 − 30 = 6 and 24 − 20 = 4. Both ten-unit requests fail, leaving ten authorized units unused. Corrected requests of six and four imply losses of 0.6 and 0.4 units, requiring fractional subdivisions or an explicit rounding convention.

**Engineering** Existing pump receipts omit allocation revisions and rejection details. Add dated notices separating publication from enforcement, plus private remaining balances and rejection reasons. Reuse study 1’s seasonal accounting. Defer meter telemetry, reservations and supplemental paperwork until operator workflows require them.

### study-water-6

**Evidence** [Reclamation’s monitoring report](https://www.usbr.gov/mp/kbao/docs/2021-annual-monitoring-report.pdf#page=22) confirms the 33,000 acre-foot allocation, canal closures and 32,200 acre-foot North Canal diversion, representing 9.2% of full supply. The district cited supplemental rights. Their validity requires separate verification. The 50% cut and 20% loss are assumptions.

**Counterexample** Intervention delivery is 100 × 0.8 = 80 AF, down 160 AF. Under the shared 200 AF allowance, reversing priority lets B withdraw 100 first. A’s 200 AF request then fails completely, leaving 100 AF unused. Command order changes aggregate withdrawal as well as distribution.

**Engineering** Duplicates studies 1 and 10 on seasonal ceilings and gross withdrawals, while preserving whole-request rejection. Add its reversed-order regression case demonstrating how pooled authorization violates individual limits. Defer configurable priorities, supplemental diversion rights and minimum canal operating volumes pending scenario evidence.

### study-water-7

**Evidence** [DWR](https://water.ca.gov/-/media/DWR-Website/Web-Pages/Programs/State-Water-Project/Management/SWP-Water-Contractors/Files/NTC_21-06_032321.pdf) confirms the allocation figures. The [Water Board factsheet](https://www.waterboards.ca.gov/waterrights/water_issues/programs/drought/resources-for-water-rights-holders/docs/curtailments-2022.pdf) confirms junior-first curtailment, although the memo supplies a different URL. Neither establishes a 50% reduction of unused balances or 10% conveyance loss. The predicted 90 m³ delivery reduction is synthetic.

**Counterexample** The reference rounds losses down separately for each withdrawal. Ten withdrawals of one cubic metre incur zero loss, while one withdrawal of ten incurs one cubic metre. Both satisfy every conservation identity. Fractional accounting or accumulated rounding remainders are necessary to prevent request splitting from improving effective efficiency.

**Engineering** Duplicates study 2’s unused-balance cuts and clipping. Defer the standalone simulator and seed-based ordering. Reuse its deliberate delivered-volume debit error as a reconciliation test. Avoid flooring losses per request, which lets split withdrawals evade modeled conveyance losses.

### study-water-8

**Evidence** [Reclamation](https://www.usbr.gov/mp/nepa/includes/documentShow.php?Doc_ID=50172#page=17) confirms agricultural allocations falling from 5% to zero and municipal/industrial allocations from 55% to 25%. The apparently suspicious [2026 USGS citation](https://pubs.usgs.gov/publication/sir20265075/full) is genuine. The $800 shortfall depends entirely on assumed contractual, financial and conveyance parameters.

**Counterexample** Break-even efficiency is ($9,000 − $1,000) ÷ (60,000 × $0.15) = 88.89%. At 80%, the $800 shortfall is correct. Physical reconciliation requires an explicit opening source balance of at least 100,000 m³ for the baseline. Seasonal authorization alone cannot establish that supply.

**Engineering** Seasonal accounting duplicates study 1. Contractor settlement introduces delivery-based invoicing beyond the existing immediate gross-withdrawal fee. Defer contractor obligations and partial fulfillment until payment relationships are specified to prevent double charging. Retain the regression test for erroneously resetting rights without deducting prior withdrawals.

### study-water-9

**Evidence** [Reclamation’s drought plan](https://www.usbr.gov/mp/kbao/programs/docs/2020-drought-plan-compliant.pdf#page=3) confirms approximately 140,000 acre-feet from specified sources and contractual priorities. [FAO](https://www.fao.org/4/T7202E/t7202e08.htm) confirms indicative 75% efficiency for medium-length earthen loam canals. Actual efficiency, the 50% unused-allocation cut and predicted preemptive pumping remain empirically unsupported.

**Counterexample** Intervention withdrawal is 44 units, leaving 56 physical units and 20 exercisable rights. The 36-unit difference matches cancellations. At 70% efficiency, delivery is 30.8 units and loss 13.2. Exact integer reconciliation therefore requires subdivisions supporting tenths or an explicit rounding policy.

**Engineering** Duplicates study 3’s unused-balance policy and rejection behavior. Adopt privacy tests for identical observations before announcement and inference of another farm’s withdrawals from exact reservoir readings. Participant projections are unavailable for verification. Preserve noisy inspections and conceal retained moisture.

### study-water-10

**Evidence** [Reclamation’s Yakima report](https://www.usbr.gov/pn/programs/yrbwep/2011integratedplan/newsletter/2023ybip.pdf#page=4) confirms successive estimates of 86%, 77% and 73%, with senior holders receiving 100%. These figures establish priority-dependent revisions. The simulated 20% cut, 10% loss, 1% reconciliation tolerance and 8–12% acceptance interval lack empirical calibration.

**Counterexample** Historical excess can defeat the aggregate seasonal ceiling. If A previously withdrew 55 ML and B withdrew 10 ML, the 80% revision leaves rights of 0/22 ML and excess of seven. Exercising B’s balance produces 87 ML cumulatively. Specify whether the aggregate ceiling permits that excess.

**Engineering** Use its explicit seasonal formula for the common ledger, flooring remaining rights at zero and recording historical excess separately. Preserve whole-request rejection. Add a regression distinguishing seasonal revisions from unused-balance cuts. Leave `grow()` unchanged and defer fixed loss coefficients until hydrology and calibration are verified.

## Bloom frost

### study-orchard-1

**Evidence** Verified. [Ribeiro et al.](https://doi.org/10.1016/j.agrformet.2006.08.019) report flower damage reductions of 60 and 37 percentage points. The 30% survival threshold and proportional reserve expenditure lack empirical calibration. The stated recurrence gives approximately 94.8% third-season baseline capacity, contradicting 93.6%, and changes the cumulative intervention benefit.

**Counterexample** The crop-load recurrence gives season-three control reserves of 9,672 − 4,062.24 + 3,872 = 9,481.76 bp. Protected cumulative production is 291.54, versus 243.39 unprotected. The intervention saves approximately 48.15 percentage points, correcting the reported 46.9.

**Engineering** The baseline lacks bloom injury and crop-load-sensitive expenditure. Seasonal loss overlaps studies 2–10. Scaling the harvest debit conflicts with studies 2–9 and overlaps study 10. Defer crop-load scaling, the assumed 30% survival threshold and wind-machine protection pending calibration.

### study-orchard-2

**Evidence** Verified. [Kviklys and Samuolienė](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2020.01213/full) report 68% and 24% lower return bloom in Ligol and Auksis respectively at 150 versus 75 fruits per tree. The experiment measured crop-load effects. Neither the assumed 50% frost yield loss nor identical subsequent recovery is established.

**Counterexample** Totals check out at 26,616 and 22,216 kg. At tick 2059, only 1,423 idle ticks have elapsed since completion at 636, leaving one recovery tick. Eligibility begins exactly at 2060.

**Engineering** Adopt the shared seasonal multiplier as the minimal extension. Persist effective fruit potential and event identity, apply once, and expire at the next reproductive cycle. Preserve age, reserves and recovery. Record exposure duration separately because six-hour ticks cannot resolve 30-minute frost thresholds.

### study-orchard-3

**Evidence** Partially verified. The [indexed research abstract](https://connect.eurekamag.com/research/001/930/001930773.php) confirms 90% flower removal, 7–8 kg/tree yield loss and Golden Delicious fruit set of 65% versus 12%. Original full text unverified. Artificial removal supports compensation, but the assumed 60% frost loss and subsequent recovery remain uncalibrated.

**Counterexample** The 19.82% reduction is correct. However, clearing loss exclusively during harvest permits stale damage if picking is skipped. A 10,000-bp loss could suppress the following season indefinitely. Require expiration at the next reproductive cycle independently of harvest completion.

**Engineering** Reuse the proposed bounds validation and backward-compatible defaults for study 2’s multiplier. Avoid storing both loss and survival. Harvest-only clearing risks stale damage after skipped picking. Maximum-loss aggregation handles duplicate notifications but lacks justification for distinct frost events. Use event identity and seasonal expiry.

### study-orchard-4

**Evidence** Verified. [Serra et al., Table 5](https://wpcdn.web.wsu.edu/cahnrs/uploads/sites/30/Serra-etal-2016-crop-load-honeycrisp.pdf#page=8) report 309.7 versus 37.3 subsequent blossom clusters per Honeycrisp tree at crop loads of 4.7 versus 11.3 fruit/cm². Hand thinning establishes flowering carryover. The 50% frost yield reduction and complete second-season convergence remain assumptions.

**Counterexample** The totals and 16.54% loss are correct. Crash recovery requires atomic persistence of the harvest debit, inventory credit and request receipt. A crash after debit but before receipt persistence permits the retry to reduce reserves from 5,000 to 800.

**Engineering** Seasonal damage duplicates study 2. The baseline cannot enforce exclusive picking or idempotent completion. Add caller-level tests for competing starts, checkpoint restoration and duplicate debits. Verify existing orchestration before adding locks or receipts. Preserve water-stress accounting independently.

### study-orchard-5

**Evidence** Verified. [Djordjevic et al.](https://journals.ukim.mk/index.php/jafes/en/article/view/1025) document −1.5 to −3.3°C exposure, sampling two days later, 75.4% Gala Schniga flower damage and over 90% king-flower damage. The 0.40 fruit-set multiplier, 80-unit picking ceiling and resulting 20% cumulative production loss are synthetic.

**Counterexample** The 20% cumulative loss is correct. If discovery occurs at tick +8, the stipulated 12-tick notice deadline falls at +20. Waiting for the preliminary revision at +28 misses it by eight ticks, requiring an earlier incomplete notice.

**Engineering** Seasonal loss duplicates study 2, delayed scouting overlaps study 9, and replay requirements overlap study 4. The module lacks observation, booking and insurance workflows. Consolidate private assessments with study 9. Defer insurance, booking revisions and quality accounting to separate operational features.

### study-orchard-6

**Evidence** Verified. [USDA NASS, page 14](https://downloads.usda.library.cornell.edu/usda-esmis/files/zs25x846c/8p58pg54x/d791sj695/NoncFruiNu-07-17-2014_revision.pdf#page=14) confirms all six statewide yields, including Michigan’s 88.3% and New York’s 41.0% declines. Both rebounded above 2011 yields. Aggregate statistics cannot isolate frost causality or establish individual-tree recovery. The simulated 80% loss remains assumed.

**Counterexample** The regional calculation checks out at 29,000 × 3,360 / 28,800 = 3,383.33 lb/acre. However, full reserves conceal crop-load effects. Even a fixed debit restores 10,072 bp before capping. Test reduced recovery to distinguish competing mechanisms.

**Engineering** Reuse study 2’s seasonal multiplier with scenario-specific severity. Regional yield differences undermine universal coefficients. The baseline exposes biological potential but lacks equipment throughput. Calculate utilization separately in the caller, preserving mechanical independence. Defer cultivar-specific rebound pending matched observations.

### study-orchard-7

**Evidence** Verified. The [WA38 experiment](https://www.mdpi.com/2073-4395/9/2/107) found statistically insignificant return-bloom differences despite flower-bud averages ranging from 289 to 145 across crop loads. Small samples limit inference. Statistical insignificance cannot establish identical recovery. The assumed 75% production loss lacks direct yield evidence.

**Counterexample** The cumulative reduction is 6,000 / 24,216 = 24.78%. The closed-form simulation immediately resets recovery to zero, so it cannot establish the premature-eligibility invariant. Explicitly test rejection after 1,423 idle ticks and acceptance after 1,424.

**Engineering** Seasonal loss duplicates studies 2–6. Add regression tests proving that severe loss leaves `canPick` unchanged and total failure retains 36 active and 1,424 recovery ticks. Exercise actual baseline functions because the standalone reference incorrectly excludes partially mature stands and introduces flooring. Defer quality modeling.

### study-orchard-8

**Evidence** Verified. [Kofler et al.](https://www.nature.com/articles/s41598-019-54381-x) found that heavy cropping delayed Gala flower-bud initiation by 20 days. [Utah State guidance](https://extension.usu.edu/diverseag/files/2023-usfc-files/ColdInjuryFruit_USFC_2023_Hansen_Final.pdf#page=23) supports possible full cropping with 10–15% bud survival. Neither establishes the 0.40 fruit-set factor. Contract prices, damages and $400 default are synthetic.

**Counterexample** Frost cash before the invoice equals $1,000 + $3,200 − $2,000 − $1,600 = $600. The required $400 outstanding assumes partial payment. If invoices are indivisible, $1,000 remains outstanding alongside $600 cash. Specify settlement semantics before enforcing the gate.

**Engineering** Apply the shared multiplier exactly once, avoiding duplicate application inside and outside `orchardFactor`. Packing contracts, damages and partial defaults are absent from the supplied module. Defer settlement implementation to a separate integration scenario distinguishing physical shortfall from monetary default and preserving outstanding liabilities across seasons.

### study-orchard-9

**Evidence** Verified. The apparently suspicious [Minnesota 2026 citation](https://blog-fruit-vegetable-ipm.extension.umn.edu/2026/08/apples-reflections-on-spring-frost.html) is genuine and reports nearly 80% blossom damage following two freezes. The observation concerns blossoms, with no corresponding yield coefficient established. The 0.40 fruit-set factor, 200 hot ticks and 20.68% cumulative loss are scenario assumptions.

**Counterexample** Recovery and cumulative loss check out at 3,872 bp and 60 / 290.16 = 20.68%. The privacy gate needs a terminal boundary. If scouting is never requested, differing actual harvest quantities must still become observable at harvest.

**Engineering** Combine delayed scouting with study 5. The baseline lacks participant visibility controls and observation scheduling. Keep exact fruit potential private, isolate observation randomness from weather, and test equivalent visible responses before disclosure. Add the hot-idle fixture to verify unchanged recovery under heat.

### study-orchard-10

**Evidence** Verified. [Kofler et al., Figure 4](https://www.nature.com/articles/s41598-019-54381-x) report 35-fold and fivefold greater subsequent flowering density in previously noncropping Fuji and Gala respectively. [Radivojević et al.](https://journals.tubitak.gov.tr/agriculture/vol38/iss6/2/) report no third-year yield penalty in young trees. Neither validates waiving 4,200 reserve points or predicting a ten-percentage-point recovery advantage.

**Counterexample** Six unanimous nonzero differences give a two-sided sign-test probability of 0.03125. One tie leaves five informative pairs, raising it to 0.0625. Require six nonzero independent differences and positive pre-event yields for normalization.

**Engineering** Complete-loss debit waiver overlaps study 1 and conflicts with studies 2–9’s fixed expenditure. Retain the existing 4,200-basis-point debit and independent water penalty. Add the 536-hot-tick comparison as a sensitivity test. Defer configurable expenditure and permanent injury until matched observations resolve competing carryover hypotheses.

## Nitrogen loss

### study-nutrients-1

**Evidence** [Kibet et al., Table 4](https://acsess.onlinelibrary.wiley.com/doi/full/10.2134/jeq2015.09.0495) confirms first-event dissolved nitrogen losses of 0.7%, 1.0% and 0.6%. These include potentially soil-derived nitrogen under runoff-favouring conditions. The 21 g fertilizer-loss assumption lacks independent field validation.

**Counterexample** The fixture balances correctly. Applied nitrogen is 3,000 g, runoff is 21 g, and closing mineral nitrogen is 6,079 g. However, a positive rainfall coefficient must produce zero export when surface runoff is zero. Rainfall alone does not establish transport.

**Engineering** Runoff and application provenance are absent. Shares runoff accounting with 5 and 10, but its recent-fertilizer percentage conflicts with their concentration-based calculation. Defer application tracking and retain the 21 g case as an isolated accounting fixture.

### study-nutrients-2

**Evidence** [Strock et al., Table 5](https://www.ars.usda.gov/ARSUserFiles/50621000/2004/Strocketal.pdf) confirms 9.4 versus 464 mm drainage and 1.2 versus 46 kg N/ha losses. These annual measurements cannot validate the assumed 20 mm storage deficit, 12 mg N/L concentration or 12 g storm loss.

**Counterexample** The 12 g export and 18 g final mineral stock are correct. The validation gate risks circularity if measured drainage and concentration also define observed export. Predict those inputs independently or restrict the claim to accounting accuracy.

**Engineering** Add `leached` to `zeroFlows()` and the outgoing mineral balance. Calculate bounded drainage volume × concentration with a dedicated fractional remainder before uptake. Shared with 6 and 9. Preserve existing carryover, organic and crop equations, and zero-loss defaults. Test uptake limits independently of conservation.

### study-nutrients-3

**Evidence** [USDA primary abstract](https://www.ars.usda.gov/research/publications/publication/?seqNo115=212084) confirms a 55% annual nitrate-loss reduction specifically from denitrification walls lowering nitrate concentrations. Another treatment showed no consistent reduction. The memo obscures this mechanism. Its 25% per-event mineral nitrogen deduction is unsupported.

**Counterexample** Integer truncation creates persistent underestimation. With 3 g available and repeated 25% drainage events, every event exports zero indefinitely. Continuous proportional removal would leave approximately 0.95 g after four events. Carry fractional losses across events.

**Engineering** Duplicates 2’s missing leaching account. Its configurable mineral-pool percentage competes with concentration-based transport and truncates fractional losses. Retain the 25% rule solely as a stress fixture. Adopt snapshot migration and explicit ordering after mineralization, before uptake.

### study-nutrients-4

**Evidence** [Ochsner et al.](https://www.ars.usda.gov/ARSUserFiles/31831/Updates/2017_Ochsner_SoilWater.pdf) confirms 129 kg N/ha leached from one soybean lysimeter in 2007. Preceding corn nitrogen accumulation was a possible explanation. The measurement provides no calibration for the assumed 25% drainage-triggered loss.

**Counterexample** Both branches reconcile to 6,801 g, and the sensitivity calculations are correct. However, tick 40 must explicitly disable uptake. Otherwise, full water satisfaction and 10 g outstanding demand could consume fertilizer before tick 41, invalidating the expected comparison.

**Engineering** Duplicates 3’s drainage-gated 25% fixture. Add the nitrogen-limited regression covering 3 g loss and uptake falling from 10 to 9 g. Defer cumulative storage, stale-command handling, financial reconciliation and restart infrastructure pending inspection of the surrounding systems.

### study-nutrients-5

**Evidence** [Torbert et al., 1999](https://www.ars.usda.gov/ARSUserFiles/60100500/csr/ResearchPubs/torbert/torbert_99c.pdf) confirms wet-run ammonium losses of 3.9 versus 18.9 kg N/ha with versus without added residue under chisel tillage. The assumed 1,000 L runoff, 20 mg N/L concentration and 10% prediction-improvement threshold lack empirical calibration.

**Counterexample** The 20 g runoff loss and 3,270 g closing stock are correct. A 10% estimation-error improvement need not justify sampling. If both controllers choose identical fertilizer quantities, sampling costs an additional 35 cents without improving the decision. Evaluate net decision value.

**Engineering** Runoff duplicates 10. The baseline defines a 35-cent sample price but shows no sampling workflow. Defer private reports and order deduplication to the observation layer. Resolve the four-tick reporting delay conflict with 9 through one configurable delay. Verify sampling leaves physical balances unchanged.

### study-nutrients-6

**Evidence** [Reddy and Reddy](https://www.nrcs.usda.gov/publications/Soil%20Health%20Training/Soil%20Health%20and%20Sustainability%20for%20Field%20Staff%20SHASFS%203.0/In-person%20Training/Supporting%20Documents/Strategizing%20Module/SSSA-Fate-of-Nitrogen.pdf) and the [Brazilian experiment](https://www.scielo.br/scielo.php?pid=S0006-87052018000400557&script=sci_arttext) support the reported nitrogen budgets, including 14.4 and 26.2 kg N/ha unaccounted for. These residuals cannot establish storm leaching. The assumed 10 mm drainage and 20 mg N/L remain uncalibrated.

**Counterexample** Both seasonal balances reconcile. The reversal gate overlooks the fixed-percentage competitor. Suppose mean absolute errors are 10 g for zero loss, 5 g for fixed percentage and 8 g for drainage. Drainage passes its 20% improvement threshold despite performing worse than the simpler alternative.

**Engineering** Duplicates 2 and 9’s drainage calculation. Its mobile nitrogen cap qualifies 2’s assumption that all mineral nitrogen is mobile. Allow a bounded scenario-supplied mobile amount without adding chemical pools. Add a one-gram discrepancy rejection test. Defer fertilizer-source attribution and competing loss pathways.

### study-nutrients-7

**Evidence** [Ochsner et al.](https://www.ars.usda.gov/ARSUserFiles/31831/Updates/2017_Ochsner_SoilWater.pdf) confirms annual corn-system drainage of 145–202 mm, nitrate losses of 30–75 kg N/ha and kura-clover drainage of 53 mm. Complete mixing, 100 mm storage capacity and the calculated 200 g event loss remain unsupported by those measurements.

**Counterexample** The wet fixture correctly exports 200 g. The water invariant is tautological because `(water − drainage) + drainage` always equals `water`. Even erroneous drainage of 130 mm from 120 mm passes that check. Independently require nonnegative retained water and drainage equal to excess above capacity.

**Engineering** Root-zone water storage and complete mixing are absent. Its derived concentration competes with 2, 6 and 9’s prescribed concentrations. Defer hydrology and mixing pending validation. Preserve existing `nutrition()` because the standalone uptake calculation omits water satisfaction, fixation and interval ceilings.

### study-nutrients-8

**Evidence** [Torbert et al., 1992](https://www.ars.usda.gov/ARSUserFiles/60100500/csr/ResearchPubs/torbert/torbert_92e.pdf) confirms three-year Drummer fertilizer-loss estimates of 17%, 44% and 56%. Researchers inferred losses from unrecovered tracer. The proposed 420 g loss, associated 20-unit delivery shortfall and $40 procurement increase are synthetic.

**Counterexample** The $40 incremental procurement cost is correct. The actual first lost unit occurs at 141 g loss, since floor(2,799/14) equals 199. The reported 154 g is merely the first failing tested increment. Losses of 141–153 g also change delivery outcomes.

**Engineering** Environmental loss duplicates the shared ledger extension. Keep 420 g as a stress fixture. `exportedPerUnit` establishes harvest nitrogen accounting, not yield determination. Defer proposed yield conversion and contract reconciliation outside this module. Guard `returnResidue()` against exports exceeding accumulated crop nitrogen.

### study-nutrients-9

**Evidence** [Torbert et al., 1992](https://www.ars.usda.gov/ARSUserFiles/60100500/csr/ResearchPubs/torbert/torbert_92e.pdf) confirms Cisne fertilizer recovery of 88% under ambient moisture versus 61% under excess water. Researchers inferred predominantly denitrification there. The assumed 20 mm drainage, 25 mg N/L and 50 g leaching loss lack event-specific support.

**Counterexample** The 50 g export and 1,050 g closing mineral stock reconcile. Identical pre-intervention observations cannot detect every privacy leak. Both branches could expose their identical opening mineral stock and still pass. Test explicitly that unauthorized fields remain absent before and after intervention.

**Engineering** Duplicates 2 and 6’s leaching mechanism and 5’s sampling proposal. Add paired tests for identical pre-event observations and zero leaching under rain without drainage. Defer privacy enforcement to the participant interface, which the supplied module cannot establish. Resolve the two-versus-four-tick reporting conflict with 5.

### study-nutrients-10

**Evidence** [Torbert et al., 1996, Table 3](https://www.ars.usda.gov/ARSUserFiles/60100500/csr/ResearchPubs/torbert/torbert_96b.pdf) confirms 2.93 kg fertilizer N/ha in surface-banded no-till wet-run runoff. Tillage means were 2.00 and 0.08 kg N/ha. The assumed 20 g export and 25% predictive-improvement threshold are unvalidated.

**Counterexample** The exact two-sided sign-test probability is correctly calculated as 2/64 = 0.03125. However, the model predicts total dissolved mineral nitrogen. Comparing it against fertilizer-derived tracer export alone creates a mismatch whenever pre-existing soil nitrogen contributes to runoff. Validate against matching nitrogen quantities.

**Engineering** Consolidate runoff proposals from 1 and 5 into optional `runoffNGrams`, using bounded volume × concentration and separate fractional carry. Reuse 2’s transport arithmetic while distinguishing surface runoff from drainage. Require explicit pathway inputs, prevent combined losses exceeding available mineral nitrogen, and retain zero-loss defaults.

## Wet harvest

### study-plots-1

**Evidence** [California study](https://www.sciencedirect.com/science/article/pii/S0167198722000022) verifies 2,911 simulated profiles, 85–95% field-capacity thresholds and January recovery exceeding 20–30 days versus under three days in April. These are modeled results. The 30% exposure, linear damage scaling and 27-tonne loss remain unsupported scenario assumptions.

**Counterexample** Only 60 ha are harvested during the three wet days. Applying 30% exposure to wet-harvested area gives 18 ha exposed and 983.8 t subsequent production. The stated 973 t requires explicitly defining exposure as 30% of the entire field.

**Engineering** `harvest()` lacks moisture-based access checks. Merge the wait/proceed choice with studies 2–10. Use authoritative moisture and configurable field-capacity references. The sampling cap of 30 establishes no agronomic threshold. Defer fixed recovery periods and automatic damage penalties.

### study-plots-2

**Evidence** [Swedish experiments](https://www.sciencedirect.com/science/article/pii/S0167198701001696) confirm approximately 90% conductivity reductions in several measurements after four passes. [Danish trials](https://www.sciencedirect.com/science/article/pii/S0167198716301234) confirm contrasting yield responses. Earl’s citation year is incorrectly given as 1996 instead of 1997. The 24/28 mm thresholds, halved capacity and 10% penalty are uncalibrated.

**Counterexample** The 18-hour delay and 30,400 kg subsequent harvest are correct. The binary cutoff finishes at hour 36 only if exactly 24 mm prohibits harvesting. Allowing operation at 24 mm produces completion at hour 30 without modeled damage.

**Engineering** Partial harvest progress and machine reservations are absent from the supplied module. Adopt one shared dry/marginal/blocked capacity rule, tracking remaining area and reserving capacity once per machine per tick. Persist reservations across retries. Defer the proposed 10% penalty.

### study-plots-3

**Evidence** [Arvidsson 2001](https://www.sciencedirect.com/science/article/pii/S0167198701001696) confirms significant physical changes reaching 0.5 m at three sites two to four years after traffic. The paper is single-authored, making “et al.” inaccurate. The 24-unit cutoff, automatic 5% yield deduction and one-season recovery lack empirical calibration.

**Counterexample** At moisture exactly 24, the strict `>` comparison permits harvesting even when the operator selects wait. With prior compaction, this dry harvest yields 95 units and clears compaction. A deferred wet harvest must preserve the prior flag until successful completion.

**Engineering** `harvest()` immediately mutates residue, orchard state, history and harvest count. Introduce explicit deferral before completion and retain jobs for retry. Reject the proposed boolean damage wrapper because it loses partial exposure, permits unrestricted wet operation and conflicts with study 2’s threshold equality.

### study-plots-4

**Evidence** [Kentucky experiments](https://elibrary.asabe.org/abstract.asp?aid=52691) verify typically under 1% harvest losses in standing corn and observed yield reductions reaching 42.5% with prolonged delay and lodging. The assumed 5% lodging loss, 10% carryover penalty, 50% throughput reduction and resulting break-even point remain hypothetical.

**Counterexample** Immediate combined production is `80 − 20p` tonnes for fractional penalty `p`. Waiting produces 79 t. At exactly 5%, both strategies tie. Immediate harvesting wins below 5%, and waiting wins above 5%.

**Engineering** Capacity duplicates study 2. Add deterministic competing-machine allocation and checkpoint tests covering area conservation and duplicate commands. Defer lodging simulation. Applying compaction to potential conflicts with study 3’s retention multiplier under nitrogen limitation. The stated 5% switching point is a tie.

### study-plots-5

**Evidence** [USDA abstract](https://www.ars.usda.gov/research/publications/publication/?seqNo115=103015) confirms first-season maize losses reaching 55% and residual effects lasting up to eleven years. These maxima vary by location and climate. The abstract supplies insufficient treatment detail to justify the simulated 8% penalty, halved capacity or 2.4-tonne loss.

**Counterexample** Two marginal ticks harvest 3 ha, leaving 9 ha for three dry ticks. Waiting gains 2.4 t next season. At equal crop prices without discounting, any additional current loss exceeding 2.4 t makes continued harvesting preferable.

**Engineering** `manage()` already records timestamped noisy samples immediately. Proposed delayed disclosure changes observation semantics. Add private, deduplicated interruption receipts for attempted and completed work. Reuse shared exposure tracking. Defer insurance workflows, photographs, extensive telemetry and publication delays.

### study-plots-6

**Evidence** [Minnesota trials](https://acsess.onlinelibrary.wiley.com/doi/abs/10.2134/agronj1989.00021962008100020031x) verify Webster losses of 9% and 30% initially, 12% subsequently under heavier loading, and wet Ves compaction to 60 cm without subsequent yield loss. The 48-hour closure, halved capacity and five-percentage-point calibration tolerances are unsupported experimental choices.

**Counterexample** Eight closed ticks equal 48 hours. Marginal harvesting completes at boundary 108, saving 24 hours against closure. The fixture cannot distinguish moisture-dependent closure from a fixed 48-hour closure. A four-tick wet interval would distinguish them by 24 hours.

**Engineering** Access duplicates earlier studies. Its conditional rooting or water-uptake mechanism offers an alternative to direct yield deductions, but the supplied module exposes no corresponding growth constraint. Defer physiological modeling and load-specific calibration. Never combine both damage pathways for the same exposure.

### study-plots-7

**Evidence** [Illinois study](https://acsess.onlinelibrary.wiley.com/doi/abs/10.2134/agronj14.0393) verifies optimization across 52 years yielding 73% field capacity or 88% plastic limit alongside a minimum 6°C average temperature. These statewide workability estimates cannot establish harvest-specific 100%/120% thresholds, half capacity or a 10% yield penalty.

**Counterexample** `8168 % 3 = 2`, giving 3 mm daily drying. The expected vectors are correct. At exactly 30 mm, full capacity applies. At exactly 36 mm, authorized harvesting permits half capacity. Only values exceeding 36 mm prohibit operation.

**Engineering** Reuse study 2’s capacity mechanism. The standalone model permits water above its 30 mm reference, while study 2 caps storage there. Verify authoritative hydrology supports the proposed thresholds. Add boundary tests and explicit wet-operation authorization. Defer separate drying logic and daily scheduling.

### study-plots-8

**Evidence** [Australian cotton experiment](https://www.sciencedirect.com/science/article/pii/S0167198721002312) confirms 27% lint loss under bilateral tractor traffic. The [follow-up](https://acsess.onlinelibrary.wiley.com/doi/10.1002/agg2.70220) confirms no detectable wheat yield legacy. Minnesota’s journal is misnamed, correctly *Agronomy Journal*. The 9% exposure penalty, two-day slowdown and 15% financial break-even are scenario assumptions.

**Counterexample** The 153 t default assumes October 5 farm production cannot satisfy the processor deadline. Waiting produces another 250 t that day. If available before delivery, the remaining 250 t replacement costs $57,500, within the elevator’s $80,000 liquidity.

**Engineering** Trafficability duplicates earlier studies. Partial deliveries require incremental inventory accounting beyond `harvest()`’s single completion quantity. Add deadline-based integration tests once partial output exists. Defer elevator replacement purchases, liquidity constraints and settlement liabilities to contract and finance components outside this module.

### study-plots-9

**Evidence** [Idaho Table 2](https://pnwsteep.wsu.edu/pnw-conservation-tillage-handbook/traffic-compaction-affects-productivity/) confirms pea yields of 72% and 117% relative to the lightest traffic treatment. Its accompanying prose incorrectly describes a 72% reduction. The table implies 28%. The separate 1994 depth claim remains unverified. Half capacity and 8% damage lack calibration.

**Counterexample** Wet harvesting covers 10 ha and reduces subsequent production by 4 t. At exactly 1.00 moisture, full capacity applies without damage. Identical previews must also preserve identical admission responses, otherwise rejection messages could reveal the hidden moisture threshold.

**Engineering** Paid noisy sampling makes exact capacity previews an information leak. Restrict estimates to visible observations and machine specifications. Resolve physical feasibility during execution and disclose realized progress afterward. Add paired hidden-state tests. This supersedes proposals exposing exact prospective capacity or reopening times.

### study-plots-10

**Evidence** [Swedish primary research](https://research.wur.nl/en/publications/subsoil-compaction-caused-by-heavy-sugarbeet-harvesters-in-southe-2/) confirms displacement at 0.3 m under driest conditions and down to 0.7 m near field capacity. It measured displacement, leaving throughput effects unverified. The 50% capacity reduction, four-tick wet period and 15%/5% decision thresholds are unsupported assumptions.

**Counterexample** A measured 16% throughput loss with a 95% confidence interval of 1–31% passes the proposed retention gate despite substantial uncertainty about whether loss reaches 15%. Establishing a minimum 15% effect requires the interval’s lower bound to reach 15%.

**Engineering** Adopt this as the shared experimental baseline. Add optional moisture-dependent throughput and persistent wet-area records for completed work only. Preserve existing nitrogen, bearing, retention and residue calculations. Test completion at four, six and eight ticks. Defer automatic yield penalties pending independent calibration.

## Route interruptions

### study-fleet-1

**Evidence** [NCDOT’s 2020 report, note 22](https://connect.ncdot.gov/projects/planning/Statewide-Freight-Plan/Documents/NCDOT_TruckParkingStudy_PhaseII_FinalReport_Vol1_Technical%20Report_2020.pdf#page=54) confirms approximately 60 additional miles during typical I-40 closures. The 96 km approximation is reasonable. The 80 km/h speed, available parking and resulting 10.7-hour delay remain synthetic. Actual Helene diversion distances are unverified.

**Counterexample** The 96 km diversion adds 1.2 driving hours and replaces 0.5 hours of break with 10 hours of rest, yielding 10.7 additional hours. At 81 extra kilometres, driving exceeds the limit by 45 seconds. Rounding down to whole minutes would incorrectly permit continuation.

**Engineering** `planTrip()` fixes arrival at departure. Add closure events, carrier-controlled diversion and occupied waiting at reachable junctions. Preserve completed movement and shipment identity. All ten studies duplicate this core recommendation. Defer minute-level driver enforcement until scenario-specific limits and exemptions are configurable.

### study-fleet-2

**Evidence** [NCDOT’s incident manual](https://connect.ncdot.gov/resources/safety/Teppl/TEPPL%20All%20Documents%20Library/NCDOT%20IM%20Manual%20Version%203.0%202025.11.pdf#page=33) confirms detours for full closures. The memo double-encodes its URL, but the source exists. The 40 km diversion, one-hour wait, 30 L/100 km consumption and 25-basis-point hourly deterioration lack empirical calibration.

**Counterexample** The intervention consumes 36 L over 120 km, leaving 24 L. Four elapsed hours reduce quality by 100 basis points. With only 35 L initially, the baseline remains feasible but the diversion falls 1 L short. Reject it before leaving the junction.

**Engineering** `moveTrucks()` independently releases cargo and trucks. Make physical trip completion authoritative for delivery, eliminating premature inventory credit. Prefer this over synchronized deadlines proposed by studies 3, 5 and 10. Track quality degradation separately from mass loss. Defer general routing optimization.

### study-fleet-3

**Evidence** [Washington RCW 62A.2-401](https://app.leg.wa.gov/rcw/default.aspx?cite=62A.2-401) supports the distinction between shipment and destination contracts, subject to explicit agreement. The 140 km diversion and five-tick arrival are synthetic calculations. The alleged 110 km accounting failure remains unverified against the original implementation. Indexed internal publications are unverified.

**Counterexample** The checkpoint produces cumulative distances of 50, 80, 110 and 140 km at ticks 2–5. However, querying revised progress at tick 1 returns 20 km instead of the original 25 km. Preserve historical segments or restrict revised progress queries to ticks 2 onward.

**Engineering** Adopt the proposed distance checkpoint and remaining fuel and wear validation, preserving cumulative rounding. Its single-diversion patch cannot represent repeated closures or waiting. Returning an error leaves the original journey active through the obstruction. Add a persistent blocked state before accepting the patch.

### study-fleet-4

**Evidence** [GS1 EPCIS/CBV Table 4-3](https://ref.gs1.org/guidelines/epcis-cbv/2.0.0/#page=39) confirms separate owning and possessing parties. It establishes vocabulary without validating operational outcomes. The one-hour wait, 30 L/100 km consumption, 10-basis-point wear and 25-basis-point deterioration are unsupported assumptions. Crash recovery and replay results remain unverified.

**Counterexample** Each 45 km detour leg requires 1.5 hours. Rounding each independently to two ticks delays delivery until tick 7. Tick 6 requires carrying the unused half-hour across junction K, reaching it at tick 4.5 and travelling another 15 km before tick 5.

**Engineering** The module lacks closure ordering, amendment receipts and revision checks. Process closures before commands and movement. Persist amendment outcomes atomically and return recorded results on retries, improving study 3’s duplicate rejection. Skip `drive()` during waits to avoid fictitious mileage, fuel consumption and wear.

### study-fleet-5

**Evidence** [FMCSA ELD FAQ 48](https://www.fmcsa.dot.gov/hours-service/elds/eld-faq-48electronic-logging-devices-and-hours-service-editing-and-annotations) confirms original-record preservation and driver involvement in carrier edits. The citation is genuine. Neither this guidance nor the cited incident interface establishes 15-minute private or 60-minute public reporting delays. The predicted 13:15 arrival depends on synthetic inputs.

**Counterexample** The carrier receives the report at 10:15. Driving 180 km at 60 km/h then yields 13:15 arrival. The proposed 179-minute reversal requires an explicitly constrained starting allowance. A rested driver with an ordinary 11-hour allowance still has 540 driving minutes at the junction.

**Engineering** No incident visibility or amendment history appears in the module. Add timestamped, access-controlled reports and versioned amendments, shared with study 9. Configurable notification delays resolve conflicts with immediate carrier awareness elsewhere. Defer comprehensive waybills, evidence workflows and receiver inspections.

### study-fleet-6

**Evidence** [British Columbia’s reopening announcement](https://archive.news.gov.bc.ca/releases/news_releases_2020-2024/2021TRAN0188-002417.htm) confirms 35 days of repairs and the 11,794 kg commercial-vehicle threshold. [NCDOT](https://connect.ncdot.gov/projects/planning/Statewide-Freight-Plan/Documents/NCDOT_TruckParkingStudy_PhaseII_FinalReport_Vol1_Technical%20Report_2020.pdf#page=54) supports the separate 96.6 km diversion estimate. The assumed 60 km/h speed and six available driving hours make the 1.61-hour delay hypothetical.

**Counterexample** The diversion requires 336.6 minutes, leaving 23.4 minutes of the six-hour allowance. Rounding upward gives 337 minutes and 23 remaining. An allowance of exactly 336 minutes exposes the boundary because rounding down would authorize a journey exceeding available driving time by 36 seconds.

**Engineering** `dispatch()` validates initial capacity, while subsequent movement lacks vehicle-specific access checks. Validate each proposed leg against effective restrictions and reachable position. Support restricted reopening. Resolve fractional distances and durations through explicit precision and rounding rules. Defer gross-weight restrictions until vehicle weight data exists.

### study-fleet-7

**Evidence** [SUMO documentation](https://sumo.dlr.de/userdoc/Simulation/Rerouter.html) confirms vehicles can ignore closures without alternative routes when permission attributes are omitted. The counterexample is accurately qualified. The 150-minute delay follows fixture arithmetic. Constant speed, fuel consumption and one-basis-point-per-minute deterioration lack field evidence. Execution remains unverified.

**Counterexample** The seed contributes six exposure minutes. The detour adds 600 driving minutes and a 30-minute break, producing 636 exposure minutes and 9,364 condition points. Waiting matches diversion arrival at a 150-minute closure duration, while consuming 36 L less fuel.

**Engineering** Add bounded closure intervals and compare waiting against diversion, reusing study 1’s interruption mechanism. The standalone example hardcodes driver limits and lacks baseline wear accounting. Preserve separate driving, duty and rest histories under configurable profiles. Defer automatic route selection and food-safety release rules.

### study-fleet-8

**Evidence** [FMCSA regulations](https://www.fmcsa.dot.gov/regulations/hours-service/summary-hours-service-regulations) support the ordinary driving, break and rest constraints underlying the calculated arrival. The $6,500 margin loss and $9,500 funding shortfall are arithmetically consistent with invented commercial terms. Prices, rejection, salvage availability and the 48-hour freshness allowance have no empirical support.

**Counterexample** The stated 04:30 arrival is feasible but avoidably late. Resting ten hours immediately after eight driving hours at 14:00 permits four further hours from midnight, arriving at 04:00 with 26 freshness hours remaining. Both schedules miss the deadline and produce the same $6,500 margin loss.

**Engineering** `moveTrucks()` credits owner inventory without contractual acceptance. Separate physical arrival from commercial acceptance where contracts require it. Defer rejection, salvage receivables and funding-shortfall calculations to settlement logic outside this module. Preserve the prepaid freight charge. Financial verification claims cannot be checked against the supplied baseline.

### study-fleet-9

**Evidence** [Iowa DOT](https://iowadot.gov/travel-tools/iowa-511/website-and-apps) explicitly excludes county roads and city streets from its 511 app coverage and advertises near-real-time updates. This supports possible information gaps. The one-hour reporting delay, 120 additional kilometres and three-hour exposure increase are synthetic. Actual notification latency and spoilage remain unverified.

**Counterexample** Waiting until hour 10 yields arrival at hour 12. A diversion starting at hour 3 ties that arrival at 540 km, assuming the one-hour wait qualifies as a break and another qualifying break is unnecessary. However, nine uninterrupted driving hours require a break, moving the crossover earlier.

**Engineering** Extend study 5’s reporting model to prevent hidden closures leaking through updated ETAs or route previews. Compute participant views from delivered observations while enforcing physical closures immediately. Retain timestamped estimates until superseded. Add replay tests requiring identical dispatcher observations before notification.

### study-fleet-10

**Evidence** [Caltrans](https://dot.ca.gov/programs/public-affairs/mile-marker/summer-2020/project-spotlight) confirms the 23-mile Hemet–Idyllwild journey became a 58-mile detour, implying 35 additional miles, approximately 56 km. The fixture’s additional 40 km, 60 minutes and 12 L are independent assumptions. The 10% distance and 30-minute validation tolerances lack empirical justification.

**Counterexample** The completed 40 km consumes 12 L and 60 minutes. The replacement 100 km consumes another 30 L and 150 minutes, confirming 42 L and 210 minutes. The field gate needs an absolute distance tolerance when observed incremental distance is zero, because percentage error becomes undefined.

**Engineering** Reuse study 6’s eligibility checks and study 3’s cumulative consumption accounting. `depart()` charges operating costs once. Record incremental diversion costs separately, deduplicated by amendment, and require agreement for additional freight charges. Defer historical validation pending matched records. All ten studies provide calculated expectations without executed baseline tests.

## Insurance recovery

### study-finance-1

**Evidence** [Nunes et al.](https://www.sciencedirect.com/science/article/pii/092552149400048W) verified six-hour delayed precooling at 30°C reduced strawberry quality. [Ofgem](https://www.ofgem.gov.uk/research/storm-arwen-report) confirms outage counts. Both cited strawberry prices are genuine. Complete spoilage after 24 hours, seven-day approval and £200 excess remain unsupported assumptions.

**Counterexample** Seven days equal 28 six-hour ticks, so approval at 4 + 28 = 32 and settlement at 34 are correct. Duplicate awards produce £8,500 closing cash. A revised authorization of £4,000 after an identical prior award must permit zero additional payment.

**Engineering** Retain existing delayed settlement. The verifier aggregates receivables by seat and maturity, allowing balanced duplicate awards. Add one persistent loss record linking lot, delivery, award revisions and recoveries. Commit changes atomically and test retries across checkpoints. Reuse this foundation across all ten studies.

### study-finance-2

**Evidence** [Michigan’s manual](https://www.michigan.gov/mdard/-/media/Project/Websites/mdard/documents/food-dairy/dairy/dy360_bulk_hauler_manual.pdf#page=13) confirms the 45°F pickup threshold. [USDA](https://www.fsa.usda.gov/Internet/FSA_File/3-ld_r07_a03.pdf#page=45) confirms insurance deductions for contaminated milk. Neither establishes 10°F warming in six hours, outage coverage, $0.50/litre valuation or the proposed payment schedule.

**Counterexample** The stated opening-tick convention gives sale maturity at tick 3. Duplicate insurance produces 110,000 cents correctly. However, two policies covering the same lot and incident generate distinct proposed keys, potentially allowing two 45,000-cent awards. Enforce aggregate recovery across policies using a common physical-loss identifier.

**Engineering** Duplicates study 1. Add recovery provenance and test the 10,000-cent offset against the 45,000-cent award. Use a shared physical loss identifier across policies because policy-specific keys alone permit overlapping compensation. Preserve the fixture’s correct commercial and insurance maturity conventions.

### study-finance-3

**Evidence** **Unverified.** No independently accessible implementation or empirical insurance source establishes duplicate-award acceptance. The supplied patch illustrates the alleged vulnerability without demonstrating execution. Complete delivery failure, 100,000-cent loss, 10,000-cent deductible and two-tick adjudication are assumptions. The projected arithmetic is consistent.

**Counterexample** The patch’s `usedLosses` resets on every verification. Reauthorizing the same loss at tick 103 with an updated approval tick could admit another 90,000 cents. Persist consumption independently of the temporary set. Otherwise, both payments could produce 200,000 cents closing cash against 120,000 baseline.

**Engineering** Adds useful authorization checks missing from `postAward()`. Validate positive amounts, beneficiary, approval tick and independently derived entitlement. The proposed per-transition set cannot prevent cross-tick duplicates alone. Persist consumed authorizations. Its single-final-award restriction conflicts with supplementary compensation in study 6.

### study-finance-4

**Evidence** [Sale of Goods Act §20](https://www.legislation.gov.uk/ukpga/1979/54/section/20) confirms risk can transfer before delivery. This supports conditional commercial liability. Destruction of all 100 units within one outage interval, the 1,000-cent deductible and two-tick liquidity delay lack empirical calibration. Duplicate recovery remains unverified.

**Counterexample** Sale maturity correctly equals 99 + 3 = 102. Erroneous combined settlement yields 39,000 cents, exceeding valid outage cash by 10,000 and baseline by 9,000. The 10,000 recovery ceiling alone would permit an erroneous 10,000 sale without insurance. Independently enforce rejection and seller-risk eligibility.

**Engineering** Extends study 1 with contractual risk ownership and competing acceptance decisions. Validate shipment disposition before authorizing sale or indemnity. Resolve physical condition deterministically before acceptance and test both command orders and restart boundaries. Avoid universally cancelling sales because contractual risk may already have transferred.

### study-finance-5

**Evidence** [EIA](https://www.eia.gov/TODAYinEnergy/detail.php?id=40993) confirms approximately one-hour publication latency for balancing-authority demand. Regional demand cannot establish individual outages. The six-hour spoilage scenario, $9,500 award, settlement timing and $500/$2,500 recovery allocation are unsupported contractual or simulation assumptions.

**Counterexample** The $3,000 recovery allocation correctly restores the seller’s $500 deductible and returns $2,500 to the insurer. The seller finishes with $11,000. Under the opening-tick maturity convention, acceptance at closing tick 11 requires four settlement ticks to reach tick 14. Explicitly configure that interval.

**Engineering** Duplicates the shared loss register. Add distinct submission and loss identifiers, versioned evidence and access-controlled observation timestamps outside finance. Its deductible-first recovery allocation conflicts with study 7’s full salvage repayment. Make allocation policy-specific. Defer extensive paperwork and regional telemetry until independently required.

### study-finance-6

**Evidence** [DOE’s situation report](https://www.energy.gov/sites/default/files/2024-09/TLP%20CLEAR_Helene_ESF%2012-Sit%20Rep_092824_PDF.pdf#page=2) confirms both states’ peak outages, September 28 counts and restoration percentages exactly. These statewide observations cannot establish dairy spoilage. The 100-cwt shipment, $20/cwt valuation, 80% compensation and immediate rejection are synthetic assumptions.

**Counterexample** The $1,600 award leaves $400 supplementary capacity. However, rejection at tick 10 requires storage tolerance to have already been exceeded then. A tank tolerating one full tick cannot be rejected based on the future second outage tick. Specify elapsed exposure and the exact rejection boundary.

**Engineering** Add serialized consumption of remaining eligible exposure, permitting legitimate supplementary awards capped at $400 in this fixture. This conflicts with blanket single-award rules. Separate route availability, refrigeration and product condition outside finance. Correct sale timing by setting `settlementTicks` to three for end-tick 10 recognition and tick 12 collection.

### study-finance-7

**Evidence** **Unverified.** The embedded calculation supports the projected 105,000-cent closing balance and 30,000-cent repayment by inspection. No external policy or executed production test establishes mandatory salvage repayment, the 10,000-cent deductible, processing delays or the alleged verifier weakness. Internal citations remain inaccessible.

**Counterexample** At tick 5, entitlement falls to 60,000 cents, making the 30,000 payable correct. The invariant nevertheless accepts an excessive 40,000 payable because net compensation becomes 50,000. Require exact repayment obligations. Final cash remains 105,000 for salvage through 90,000 cents under the stated formula.

**Engineering** Adds missing post-settlement recovery obligations. Introduce explicit payable, recovery and repayment postings separate from borrowing principal. Preserve original awards and test omitted repayments, replayed recoveries and distinct losses sharing maturity. Its full salvage repayment depends on contractual allocation and conflicts with study 5’s deductible priority.

### study-finance-8

**Evidence** [Maine’s insurance regulator](https://www.maine.gov/pfr/insurance/frequently-asked-questions/storm-related-claims) confirms commercial outage coverage typically requires an insured-premises peril. Off-premises coverage remains hypothetical. Complete spoilage after 18 hours, $3.60/kg replacement price, $200 deductible and four-day approval lack empirical support. The calculated $50 liquidity shortfall is consistent.

**Counterexample** The $600 damages and $1,800 award reconcile to $1,750 final cash. The unchanged $550 balance at default assumes indivisible payment. If partial payments are allowed, $550 can settle immediately, leaving $50 overdue. Specify payment granularity and track outstanding liabilities alongside cash and receivables.

**Engineering** Reuse the shared loss register and study 7’s payable mechanism. Add separately identified buyer damages, overdue status and failed-payment handling when cash is insufficient. Keep damages independent of insurance entitlement. The baseline lacks general payable reconciliation. Defer a broader collections subsystem.

### study-finance-9

**Evidence** **Unverified.** The cited local research documents and verifier are inaccessible. Their existence and contents cannot be authenticated. The 65,000-cent award follows the assumed deductions arithmetically. Duplicate acceptance, spoilage duration, 20,000-cent salvage, 10,000-cent compensation and settlement timing lack independent validation.

**Counterexample** The award correctly equals 100,000 − 20,000 − 10,000 − 5,000 = 65,000 cents. Duplicate settlement yields 150,000 cents. The projected 85,000 closing balance requires salvage and other compensation already reflected in opening cash or excluded from subsequent collections. Otherwise, closing cash reaches 115,000 cents.

**Engineering** Duplicates loss authorization, recovery tracking and study 5’s visibility controls. Add a paired regression test requiring identical participant observations while hidden restoration times differ. Keep future awards and latent damage outside participant views. Test the 65,000-cent entitlement fixture without introducing another claims register.

### study-finance-10

**Evidence** [ISO specimen endorsement](https://coniferinsurance.com/wp-content/uploads/2024/07/Michigan-Hospitality-Property-Forms.pdf#page=55) confirms premises-specific perishable-stock coverage and expressly excludes property in vehicles. The $900 indemnity, $100 deductible, complete spoilage and two-tick payment interval are hypothetical. No matched historical transactions validate the proposed recovery formula or timing.

**Counterexample** The formula calculates total entitlement, without subtracting prior awards. Two distinct award identifiers could each authorize $900 for the same loss, producing $1,900 closing cash. Subtract cumulative outstanding and paid indemnities, adjusted for repayments, before authorizing incremental awards. Replaying one identifier alone cannot establish this invariant.

**Engineering** Duplicates studies 1 and 4. Extend commercial entitlement checks to partial acceptance, attributable proceeds and salvage. Deduct prior authorized awards to prevent repeated compensation. Correct the fixture’s commercial delay to three configured ticks for end-tick 10 recognition and tick 12 settlement. Defer historical calibration pending matched records.

## Cold storage

### study-materials-1

**Evidence** [USDA Report 851](https://ageconsearch.umn.edu/record/313250/files/mrr851.pdf) confirms 80- and 140-minute strawberry half-cooling times for plastic and fiberboard trays. Applying these to warming remains unvalidated. The assumed 1°C/hour air-temperature rise drives the calculated 38% exposure difference.

**Counterexample** Integrating the stated trajectory gives \(E(6)=18-T(6)/k\) for the outage. The reported 10.00 and 7.23°C·h are consistent with approximately 38% greater exposure for A. Mass conservation requires 200,000 g independently in each branch.

**Engineering** Adopt the shared foundation across all ten studies. `stock()` validates remaining life but ignores thermal history. Add persistent lot temperature, exposure, profile and last processed time to the authoritative transition. Preserve mass and existing spoilage accounting. Defer warming coefficients and biological loss rules pending calibration.

### study-materials-2

**Evidence** [Nunes et al. (1995)](https://www.sciencedirect.com/science/article/pii/092552149400048W) confirms reduced quality across three cultivars following six hours at 30°C. The Pelletier citation incorrectly ends at page 490 instead of 493. Both warming rates, the 4°C reference and 6°C·h inspection threshold lack empirical calibration.

**Counterexample** At 0.75°C/h, continuous integration gives 4.1667°C·h, but the specified hourly trapezoidal algorithm gives 4.25°C·h. The discrepancy arises when temperature crosses 4°C between hourly boundaries. Split the crossing interval to recover the continuous result. Both calculations avoid review.

**Engineering** Duplicates study 1. Retain its paired exposure and inspection regression fixture. Keep the 4°C reference and 6°C·h review threshold configurable. Its proposed visibility of modeled temperatures conflicts with studies 1, 5 and 9. Restrict observations to authorized evidence. Confirm tick duration independently.

### study-materials-3

**Evidence** [Pelletier et al. (2011)](https://journals.ashs.org/downloadpdf/journals/horttech/21/4/article-p482.pdf) explicitly attributes substantial pulp–air temperature differences during cooling to thermal inertia. Correct pagination is 482–493. The hourly outage profiles, 4°C reference and resulting 25 versus 3°C·h exposures are synthetic.

**Counterexample** The hourly fixture totals are correct, but clipping mean temperature can underestimate exposure. Thirty minutes at 2°C followed by thirty minutes at 6°C averages 4°C. The helper records zero exposure despite actual exposure of 1°C·h above the 4°C reference.

**Engineering** Reuse the immutable, overflow-checked accumulator concept outside the materials verifier. Clamping interval means undercounts exposure across threshold crossings. Integrate positive excess directly. Add split inheritance and prohibit merging incompatible histories. The optional exposure field alone cannot detect missing history or duplicate interval processing.

### study-materials-4

**Evidence** [Four-bin experiment](https://www.sciencedirect.com/science/article/pii/S1537511026001637) confirms approximately 0.08 m/s airflow at exposed fronts and nearly stagnant interiors. Both warming coefficients and inspection threshold lack calibration. The sensitivity calculation is incorrect. Warming at 0.8°C/hour produces 6.4°C·h under the stated algorithm.

**Counterexample** B’s sensitivity calculation is incorrect. At 0.8°C/h, hourly excesses are 0, 0, 0.4, 1.2, 2.0 and 2.8°C, totaling 6.4°C·h instead of 6. The inspection decision still reverses. The backup charge correctly reconciles 9,500 cents internally plus 500 externally.

**Engineering** Add independent lot-transition verification alongside `verifyMaterials()` to reject swapped histories, skipped intervals and duplicate updates. Reuse study 1’s thermal state. End-of-hour accumulation conflicts with continuous integration. Defer backup billing and hourly checkpoint infrastructure until finance and persistence capabilities are confirmed.

### study-materials-5

**Evidence** [FDA guidance](https://www.fda.gov/media/78982/download) confirms the 5°C cut-greens limit and whole-head receiving exception. The [July 2026 CDC document](https://www.cdc.gov/vaccines/hcp/admin/storage/downloads/temperature-excursion-508.pdf) is genuine but concerns vaccines. Warming, recovery and telemetry delays are unsupported assumptions. The 480-minute exposure is calculated.

**Counterexample** Unattended A exceeds 5°C from hour two until hour ten, giving 480 minutes including recovery. Its triangular exposure totals 16°C·h. At the hour-one standby decision, the newest deliverable temperature sample is from minute 30, assuming uninterrupted communication and the stated publication delay.

**Engineering** Reuse studies 1 and 4. Add minimal hold and release semantics that preserve inventory while blocking sale and consumption. Link authorized disposal uniquely to existing spoilage receipts. Distinguish cut from whole greens. Defer comprehensive incident paperwork and synthetic telemetry delays. Consolidate observation controls with study 9.

### study-materials-6

**Evidence** [Western Cape trials](https://jtscm.co.za/index.php/jtscm/article/view/626/1141) confirm 111/144 recovered devices, 57 apple temperature breaks, 46 high-temperature breaks and the reported pulp extremes. These measure transport deviations. The banana 16.2°C reference, both warming rates and instantaneous backup effectiveness remain unvalidated.

**Counterexample** Apple lot 0 crosses 2°C after 2.5 hours, yielding 210 minutes above threshold and \(3.5^2/2=6.125\)°C·h. The warning requires strictly more than 90 minutes. At exactly hour four, issuing it would be premature.

**Engineering** Add commodity-specific profiles and signed temperature validation. Existing `natural()` rejects negative temperatures, and generic `fruit` cannot distinguish apples from bananas. Track excursion duration separately from degree-hours where warnings require it. Reuse study 5’s duration counter. Defer universal thresholds and backup assumptions.

### study-materials-7

**Evidence** [USDA Report 851](https://ageconsearch.umn.edu/record/313250/files/mrr851.pdf) confirms four-hour precooling ranges of 41–48°F in fiberboard and 39–40.5°F in plastic. The outage trajectory, hourly response fractions of 0.50 and 0.25, and 15°C·h inspection threshold lack experimental support.

**Counterexample** The recurrence reproduces B’s 10.92138671875°C·h and its revised 15.29638671875°C·h at the lower reference. However, reversing iteration swaps array positions, causing the positional assertions to fail despite identical physical results. Compare lots by ID when testing order independence.

**Engineering** Duplicates studies 1 and 10’s first-order response. Retain iteration-order and committed-interval replay tests. Hourly endpoint accumulation conflicts with continuous integration, and floating-point tolerances conflict with fixed-point storage. Standardize arithmetic and regenerate expectations. Defer chilling-injury modeling and inspection thresholds.

### study-materials-8

**Evidence** [De Frias et al.](https://www.producefoodsafety.org/files/inline-files/de_frias-display_case.pdf) confirms spatial temperature differences in refrigerated displays. The cited USDA interview is secondary evidence. Warehouse warming coefficients, automatic contractual rejection, prices and penalties are synthetic. The $1,270 liquidity improvement depends entirely on those assumptions.

**Counterexample** Untreated settlement equals $1,200 minus $250, leaving $1,450 available against $1,600 due. Backup improves closing cash by $1,120 and eliminates $150 overdue, supporting the $1,270 net-liquidity claim when overdue payables are deducted from cash.

**Engineering** Reuse study 5’s quarantine controls. `fill()` and `loaded()` lack lot-level eligibility checks. Validate eligibility before dispatch and preserve recorded threshold breaches separately from cumulative exposure. Commercial rejection must preserve mass. Defer damages, overdue balances and backup economics because settlement implementation is absent from the baseline.

### study-materials-9

**Evidence** [LBNL-4189E](https://eta-publications.lbl.gov/sites/default/files/lbnl-4189e.pdf#page=46) confirms six-hour air warming of 8.6°F near doors and 1.2°F near far walls while product temperatures remained acceptable. This was controlled demand reduction. The 0.5 response coefficient and predicted frozen-fish excursion lack empirical validation.

**Counterexample** The door recurrence gives −17.9875°C, only 0.0125°C above threshold. Using the cited 8.6°F rise converted without rounding gives approximately −18.0061°C and zero exposure. Rounding the observed warming to 4.8°C therefore changes the excursion classification.

**Engineering** Add authorized-observation isolation tests covering hidden temperatures and future restoration, including command responses and receipts. Consolidate telemetry with study 5. Defer storage zones until calibration demonstrates value. Retain the frozen-fish regression fixture with 150,000 g conserved and signed temperatures. Avoid importing its endpoint integration convention.

### study-materials-10

**Evidence** [Nunes et al. (2005)](https://journals.ashs.org/downloadpdf/view/journals/horttech/15/1/article-p153.pdf) confirms greater decay following six versus one hour at 35°C. The [2011 shipment paper](https://journals.ashs.org/downloadpdf/journals/horttech/21/4/article-p482.pdf) is misattributed to Nunes. Pelletier was first author. The 12°C air temperature and two- and twelve-hour thermal constants are synthetic.

**Counterexample** The calculated outage exposures are approximately 49.195 and 15.340°C·h. If recovery immediately restores 0°C air with unchanged thermal constants, subsequent exposure approaches another 22.805 and 56.660°C·h respectively. Both lifetime totals approach 72°C·h, eliminating the outage-only ordering.

**Engineering** Consolidate studies 1 and 7 around one first-order thermal model with integrated positive exposure through recovery. Reuse study 4’s continuity verifier. Preserve ordinary aging and defer additional shelf-life deductions until independent quality validation prevents double counting. Harmonize conflicting calibration gates across studies before selecting model complexity.

## Market saturation

### study-pricing-1

**Evidence** [Missouri research](https://www.fapri.missouri.edu/wp-content/uploads/2023/07/USDA-AMS-Report.pdf) confirms 2,209 corn elevators and diminishing adverse yield effects. [Purdue](https://ag.purdue.edu/commercialag/home/resource/2026/11/november-2026-corn-soybean-basis-update/) confirms recovery across 38/41 districts. Iowa A2-43 is mistitled. The 5 bp impact, 200 bp recovery and 7–21-day target lack empirical calibration.

**Counterexample** At 50 bp recovery, truncation reduces pressure magnitude from 200 by exactly 1 bp per tick. After 112 ticks (28 days), 88 bp remain. Recovery is only 56%, failing the 80% acceptance threshold.

**Engineering** Existing book overrides support the entire harvest experiment. Configure 5 bp impact, 200 bp recovery, 800 bp cap and zero noise. Keep slower recovery scenario-specific given conflicting rates in studies 2, 4 and 8. Verify tick duration and idle recovery before interpreting results in days.

### study-pricing-2

**Evidence** [USDA ERS](https://ers.usda.gov/amber-waves/2014/october/seasonal-fresh-fruit-price-patterns-differ-across-commodities-the-case-of-strawberries-and-apples) confirms May–August strawberry price lows and weaker apple seasonality. The [2026 outlook](https://www.ers.usda.gov/media/20866/fts-384.pdf) confirms declining prices alongside increasing California shipments. Neither establishes 100 bp per crate, 50% recovery per tick or a 30-hour rebound.

**Counterexample** The 300-crate diagnostic exceeds the fixture’s 30-crate inventory. Initialize both diagnostic runs with at least 300 crates. Otherwise, inventory rejection or clipping could prevent the intended comparison of 10 versus 280 unfilled crates.

**Engineering** Duplicates study 1’s mechanism. Add a one-sided fruit regression test covering partial fills, unchanged execution price, subsequent discount and idle decay. Verify the matching caller invokes `updatePressure` once per book per tick. Fixed controls require zero impact alongside a fixed index.

### study-pricing-3

**Evidence** [Illinois research](https://farmdocdaily.illinois.edu/2026/09/under-pressure-the-size-and-timing-of-the-harvest-low-in-corn-basis.html) confirms median harvest basis declines of 19–29¢ versus 6–8¢ across the specified states. Geographic variation supports differentiated pricing. Capacity normalization, the 100-unit reference, 3% full-depth discount and 10% recovery remain unsupported assumptions.

**Counterexample** The candidate’s rounded bid decline is 14/460 = 304.35 bp, outside the 300 ± 1 bp acceptance interval. Apply that tolerance to pressure or unrounded prices. Integer-cent bids require a rounding allowance.

**Engineering** Capacity normalization is absent and overlaps studies 6 and 10. Prototype an opt-in, versioned rule using configured directional depth. Preserve existing per-unit semantics by default. Test proportional scaling, zero depth and fractional impact loss. Defer adoption until the reference capacity and coefficient are justified.

### study-pricing-4

**Evidence** [USDA EIB-257](https://ers.usda.gov/media/9065/eib-257.pdf) confirms approximately one to two weeks of strawberry shelf life with immediate cooling and California growers’ diversion to processing when fresh demand is insufficient. The 100 bp impact, 50% recovery and simulated −0.0526 responsiveness lack empirical calibration.

**Counterexample** The replay requires unmatched orders to expire or be cancelled. If B’s remaining five units persist at a marketable limit, they can execute at tick 1, producing −1,000 bp at tick 2 instead of −500 and creating another settlement claim.

**Engineering** Seasonal cycles and bounded pressure already exist. Add a restart integration test spanning a seasonal transition, preserving pressure and settling claims exactly once. Matching priority, persistence and settlement are outside the supplied module. Share retry coverage with studies 7 and 9.

### study-pricing-5

**Evidence** [USDA’s July 7 report](https://mymarketnews.ams.usda.gov/filerepo/sites/default/files/3130/2025-07-07/1256366/ams_3130_01340.pdf) confirms South New Jersey blueberries at $19–23, mostly $20, with fairly light supply, good demand and slightly lower prices. The counterexample is genuine. The −0.050 simulated elasticity, two-tick reporting delay and 6.58-tick half-life lack observational support.

**Counterexample** A destination offering 1,800¢ net per flat demonstrates the required decision reversal. Diversion loses 40¢ against the fixed local bid but gains 93¢ against the responsive glut bid. Require equivalent settlement timing and sufficient destination capacity.

**Engineering** Seasonal benchmarks already exist. Delayed transaction bulletins and private reconciliation records are absent from this module. Implement separate reporting projections with release timestamps, thin-market suppression and participant isolation. Coordinate disclosure rules with study 9. Defer worksheets requiring unavailable inventory, freight or spoilage data.

### study-pricing-6

**Evidence** [USDA NASS, pp. 24–25](https://esmis.nal.usda.gov/sites/default/release-files/zs25x846c/mc87rn20c/w37656321/ncit0525.pdf) confirms both states’ production and price series. Georgia’s −2.29 and Oregon’s +0.27 flexibility ratios are arithmetically correct. Annual aggregates cannot identify temporary gluts, causal elasticity, seven-tick recovery or the proposed 600 bp capacity coefficient.

**Counterexample** Raising buying depth to 500 while retaining the 150-unit offer permits 150 fills. Existing pressure then caps at −800 bp, yielding 846¢. The normalized rule gives −180 bp and 903¢. Limit the offer to 50 to isolate depth sensitivity.

**Engineering** Regional book overrides already support differentiated impact and recovery. Reuse study 3’s normalization experiment, adding the tenfold-depth sensitivity test. Its proposed 600 bp per full book conflicts with study 3’s 100-unit reference at default impact, which implies 1,200 bp before capping. Defer coefficient selection.

### study-pricing-7

**Evidence** [Illinois research](https://farmdocdaily.illinois.edu/2026/09/under-pressure-the-size-and-timing-of-the-harvest-low-in-corn-basis.html) confirms 136 facilities, 12 states, 2010–2025, an approximately 11¢ average dip, Illinois’s 19¢ median and significant recovery around 75% harvest completion. The 12 bp impact, 800 bp cap and 10% tick recovery remain uncalibrated.

**Counterexample** The saturated shock cannot independently verify retry deduplication. Applying the same −1,200 bp impact twice still leaves pressure capped at −800 bp. Add a ten-unit retry test where one update produces −120 bp and a duplicate produces −228 bp.

**Engineering** Duplicates studies 2 and 4 on recovery and replay. Add the seasonal saturation vector as a shared regression test, explicitly configuring the 800 bp cap or positive selling capacity. Verify exactly-once updates across retries. Defer inventory-dependent recovery pending evidence that persistent stocks improve predictions.

### study-pricing-8

**Evidence** USDA’s [October 17](https://mymarketnews.ams.usda.gov/filerepo/sites/default/files/2850/2025-10-17/1279636/ams_2850_01399.pdf) and [October 23](https://mymarketnews.ams.usda.gov/filerepo/sites/default/files/2850/2025-10-23/1280959/ams_2850_01403.pdf) reports confirm Iowa bids rose $3.79→$3.86 while basis strengthened −43¢→−42¢. This supports the distinction between cash and basis recovery. The 10 bp/bushel impact, six-hour half-life and 48-hour settlement are synthetic.

**Counterexample** The $2.40 settlement shortfall requires zero opening cash and receipt settlement before supplier payment. With $3 opening cash, the merchant retains $0.60 after payment. If payment precedes receipt, even the fixed-price branch can experience a temporary liquidity failure.

**Engineering** Existing pricing overrides reproduce the proposed mechanism. Extend study 4’s settlement tests with merchant liquidity, maturity timing and delivery-shortfall scenarios. Contract enforcement and remedies fall outside this module. Keep the 50% recovery rate fixture-specific because it conflicts with study 1’s persistence objective.

### study-pricing-9

**Evidence** [Iowa A2-41](https://www.extension.iastate.edu/agdm/crops/pdf/a2-41.pdf) confirms weekly Thursday basis observations for 2020/21–2024/25. The cited A2-43 title is incorrect. [Iowa’s publication catalog](https://www.extension.iastate.edu/Agdm/cdmarkets.html) identifies it as *July Corn Basis*. Neither establishes the 6.04% discount, 12 bp impact or 6.58-tick half-life.

**Counterexample** Hiding pressure does not guarantee flow confidentiality. At tick 65, a 389¢ bid is consistent with either 49 or 50 external sales, while 48 produce 390¢. Published quotes can narrow private flow to two possibilities despite withholding exact pressure.

**Engineering** `publishedIndices` accepts future ticks and `quotes` exposes exact pressure. Participant access remains unverified. Enforce release-time checks and participant-safe projections at the observation boundary, keeping seeds and pressure private. Preserve administrative replay. Share disclosure tests with study 5 and retry tests with study 7.

### study-pricing-10

**Evidence** [USDA’s August 27 report](https://mymarketnews.ams.usda.gov/filerepo/sites/default/files/2386/2025-08-27/1268063/ams_2386_01379.pdf) confirms steady Michigan blueberry prices, mostly $24–26 per flat, and substantial prior commitments for Peruvian shipments. Normal throughput of 100 flats, −0.08 inverse elasticity, four daily ticks and the predicted 3.4% remaining discount are unverified assumptions.

**Counterexample** Normal throughput of 100 executed flats already saturates the 100-flat capacity and −800 bp pressure cap. Doubling executed throughput is infeasible within one tick. Even with expanded capacity, 100 and 200 executions produce identical capped discounts, giving zero incremental price response.

**Engineering** Existing defaults already produce saturation at 67 exports. Reuse study 7’s capped recovery test. Defer normalization alongside studies 3 and 6 until normal throughput is distinguished from configured capacity. Validate against matched uncommitted spot shipments before changing defaults. One episode cannot establish agricultural calibration.
