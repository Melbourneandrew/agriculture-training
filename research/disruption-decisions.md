---
type: design
title: "Disruption implementation map for ruleset 0.7"
status: draft
generated: {by: "process:codex"}
---
# Disruption implementation map

The [review register](disruption-audit.md) retains the 100 original study IDs. This map groups them by the state each decision changes. Study 7 in the freight table, for example, refers to study-fleet-7. The same publication can inform several decisions. The source register groups repeated URLs. Related papers may still use the same underlying observations.

The [combined world](../worlds/disruption.yaml) exercises the ten mechanisms. All are optional. Effect sizes, physical units where normalized, deadlines and cost schedules are illustrative. The scenario tests whether a decision can be represented and accounted for. Independent validation requires field or operating records.


The 30 proposals describe three related mechanisms. Repeated descriptions of the same event or publication count as one precedent. All numbers in the executable fixtures are synthetic, with no estimate of local economic accuracy.

## Moving hail

The [NWS Aberdeen event account](https://www.weather.gov/abr/Aug28_2021_LargeHail) motivates spatial progression. [Kopp et al.](https://amt.copernicus.org/articles/16/3487/2023/) studied local hail duration using Swiss sensors. Neither sets a universal damage function. A short impact can begin and end inside one economic tick.

- study-weather-1, study-weather-6, study-weather-10. Use absolute simulated minutes in setup.climate.hailFronts. Each front has an id and at most one passage per site. Each passage requires arrivalMinute strictly less than clearMinute. Capture physical ordering without adding decisions inside the six-hour tick. An observation at a boundary sees only prior arrivals and clearances through the boundary. A last impact needs a positive interval. Speed, swath geometry and calibration remain external to the schedule.
- study-weather-2, study-weather-3, study-weather-7. One lossBps shock per exposed outdoor job on the arrival tick. Store cumulative loss on the job, with multiple fronts applied to the surviving fraction. Keep the ordinary climate stream unchanged. No additional episode randomness or injury on clearance. Integer timing and canonical replay avoid reapplication across ticks. This is separate from transport-level deduplication. Crop-specific sensitivity and biological recovery remain open.
- study-weather-4, study-weather-5, study-weather-9. Warnings have issuedMinute, expiresMinute and an independent set of sites. Empty warning sets, late warnings, missed sites and false alarms are possible. Each revision supersedes the earlier one. Events retain the history in replay. A visible cropHail receipt identifies a job to its owner. Loss, future path and other owners’ jobs are hidden. No delayed adjuster report, separate publication lag, shelter or claim eligibility is implied.
- study-weather-8. Crop loss can lower actual harvest. The quoted merchant contract, replacement pricing and a settlement shortfall are outside this change.

## Flood routing

[HEC-HMS loss methods](https://www.hec.usace.army.mil/confluence/hmsdocs/hmsum/4.11/subbasin-elements/selecting-a-loss-method) motivate separate infiltration and surface excess. The implementation uses synthetic units only.

- study-hydrology-1, study-hydrology-2, study-hydrology-7, study-hydrology-10. setup.water.infiltrationLimit caps rain intake per plot per tick, subject also to available root storage. routeRainRunoff optionally credits rain excess to the basin at interval close after dispatch. Integer units enter the available supply, fractional units remain in transit, and excess spills. Direct catchment inflow is independent. Set catchment to zero if the contributing plots represent the full watershed. The budget checks rain partition, both storage boundaries and transfer balance. No area conversion, calibrated soil hydraulics or river routing delay.
- study-hydrology-3, study-hydrology-4. pulses entries add basinUnits before capacity clipping and physical water cuts. plotUnits add to rain over each plot. Entries at the same tick are additive. Verification independently reconstructs inputs using the opening calendar, realized rain and prescribed pulses. Physical withdrawals occur sequentially.
- study-hydrology-5, study-hydrology-6, study-hydrology-9. Root water remains in either plot or job custody. Private waterBudget records retained rain and excess. No publication of future pulses, exact root stores or routing carry. Existing public total water and realized weather remain observable, so aggregate changes can reveal demand. No asynchronous telemetry, individual calibrated catchments, or independent active-plot flow audit is claimed.
- study-hydrology-8. Route washout scenarios can be authored separately. Automatic spill-triggered closures and secondary settlement effects remain open.

## Drought sharing

[FAO’s irrigation efficiency annex](https://www.fao.org/4/t7202e/t7202e08.htm) distinguishes conveyance from field application. [California’s Delta curtailment records](https://www.waterboards.ca.gov/waterrights/water_issues/programs/drought/delta/curtailment-compliance-and-responses.html) illustrate dated restrictions. The formulas below are scenario choices.

- study-water-1, study-water-6, study-water-10. setup.water.rights defines one gross grant per firm and a seasonTicks interval anchored at tick zero. A grant-based cut caps the remaining authorization at the revised grant minus prior use, floored at zero. Previous pumping remains recorded. A later smaller cut cannot restore already removed authorization. At renewal the original grant is restored without refilling storage.
- study-water-2, study-water-3, study-water-7. An alternative remaining-based cut acts proportionally on unused water rights. Both rules floor available rights to whole units. Charge gross withdrawals for planting, irrigation and indoor process use. deliveryBps affects only outdoor delivery. Preserve indivisible request rejection and existing irrigation fees. No clipping or split-request rounding benefit.
- study-water-4, study-water-5, study-water-9. A public waterNotice appears on announcedTick. Cuts apply before dispatch at effectiveTick. Private waterCurtailment and waterDebit receipts and waterRights show only the seat’s own account. Gross withdrawals reconcile with the basin independently of storage reductions. No pooled authorization, reserved water, historical meter telemetry or priority districts.
- study-water-8. The account governs the withdrawing firm only. A separately billed delivery contractor, rebates and downstream penalties require additional contractual modeling.

## Executed checks

test/catchment.test.ts exercises a privately scheduled passage at minutes 718–724, a missed warning, zero-loss second site, clearance, replay and equal observations before issuance. A separate two-firm pulse and drought fixture gives 10 direct spill units, 16 units of field rain and 10 routed units. With initial withdrawals of 20 per firm and a 50% cut, firm A’s next 10-unit request succeeds only under the unused-balance policy. A second identical request fails without another fee. The checks cover private debit visibility and renewal without a physical refill. These regression scenarios do not reproduce all proposed numeric fixtures or establish empirical validity.

Additional local engine sweeps (ad hoc, outside CI). With seed 8161, no ambient rain or heat, catchment 0, one idle field of capacity 30, infiltration cap 12, and basin capacity 100, crossed soil openings 0/15/30 with basin openings 0/50/100 and plot pulses 0–100 inclusive. All 909 transitions matched the independent minimum of pulse, cap and root space, then routing, basin clipping and 0.03 idle evaporation. All 402 positive-spill transitions failed verification when the spill entry was removed. Values are normalized model units, not the study’s watershed volumes. For the same seed, swept first hail arrival from minute 0 through 359 with a second arrival 37 minutes later and five-minute durations, deliberately listing the later passage first. All 360 observed event sequences were chronologically correct. Only 37 cases offered separate decision ticks, a limitation of this clock.

## Bloom, nutrient export and field access

Thirty memos cover three related decisions. The same trials recur across them. They represent three mechanism families, not thirty independent studies. Their numerical fixtures are proposals. None establishes calibrated yield, mass loss or financial effects for a farm. The tests described here run on the synthetic terrace world, independently of the suggested fixtures.

### Bloom and hail

[Djordjevic and colleagues](https://journals.ukim.mk/index.php/jafes/en/article/view/1025) found that flower injury varied across cultivars and development stages during a Serbian apple frost. Their endpoint was flower injury. The scenario supplies an effective loss of fruit potential directly. We do not infer kilograms from dead blossoms. [Crop-load research](https://www.mdpi.com/2073-4395/9/2/107) motivates testing successive seasons before changing reserve debits.

When setup.agronomy.frostLossBps is positive, an orchard at bearing age exposed to a frost episode during bloom loses a fraction of otherwise deliverable fruit. The opening day defaults to 100 and duration to seven days. The window wraps across New Year. The loss is applied once per bloom, clears at harvest or next bloom, and leaves maturity and reserve rules intact. A private bloomFrost receipt reports exposure. Hail arrival separately damages each active crop at the passage site, once per front, compounding against remaining yield. A private cropHail receipt signals the job. Neither receipt reveals a future schedule. A controlled comparison with hail already present yielded 20 units outside bloom versus 10 within bloom with matching post-pick orchard state.

| Memo | Decision and remaining question |
|---|---|
| orchard-1 | Retain seasonal damage. Wind machines and crop-load recovery need inversion and return-bloom data. |
| orchard-2 | Retain fixed reserve spending and annual recovery until measured crop-load effects resolve direction and size. |
| orchard-3 | Preserve age and pre-existing stress. No direct mortality-to-yield conversion. |
| orchard-4 | Support a single effective 50% shock. Held-out multi-season error comparison remains open. |
| orchard-5 | Signal private exposure. Delayed assessor reports and apple claims remain outside this rule. |
| orchard-6 | Separate bearing potential from equipment condition. Geography-specific recovery remains unsupported. |
| orchard-7 | Avoid duplicate charges across consecutive frost ticks. No universal rebound coefficient. |
| orchard-8 | Reduced output flows to lots. No forward-delivery guarantees or replacement purchases are synthesized. |
| orchard-9 | Retain carried reserves and one-season injury. No automatic increase in next year's flowering. |
| orchard-10 | Full fruit loss is possible. A failed pick still costs reserves. Compare lighter reserve debits before adding them. |

### Nitrogen export

[Ochsner et al., 2017](https://www.ars.usda.gov/ARSUserFiles/31831/Updates/2017_Ochsner_SoilWater.pdf) observed drainage and nitrate concentration separately in Minnesota lysimeters. Their findings support measuring transport separately from rain. The game has synthetic water units and a single mineral pool. Pooling excess irrigation and precipitation as mobile water is an explicit approximation. It conflates hydrological pathways and cannot estimate groundwater concentrations.

With setup.agronomy.leachingBps, each plot exports floor(available mineral grams × mobility fraction × excess water / (store capacity + excess water)) once after mineralization and before uptake. Opening N, purchases and mineralization equal closing mineral N plus absorption and leached grams. Organic and crop balances remain separate. Subgram losses round down each interval. Privileged plot flow records the export. Participants retain their own paid, noisy samples. The saturated test exports 1,500 of 3,000 g while another plot absorbs all incident rain and exports none. A forged extra gram that still balances is rejected.

| Memo | Decision and remaining question |
|---|---|
| nutrients-1 | Add explicit external loss. Application-specific surface runoff attribution requires tracking source age. |
| nutrients-2 | Gate export by excess water and carry residual N. Litres and concentration require calibrated areas and depth. |
| nutrients-3 | Preserve zero-loss default, configurable mobility and plot-level reconciliation. |
| nutrients-4 | Separate water movement from nutrient export. No layered soil profile or model equivalence claim. |
| nutrients-5 | Keep private sampling. Laboratory delays and treatment-specific concentration remain open. |
| nutrients-6 | Keep uptake, carryover and external loss separate. Texture comparisons still needed. |
| nutrients-7 | Adopt a mixed-store approximation. No fertilizer speciation or interlayer dynamics. |
| nutrients-8 | Bound loss before uptake. Existing conversion reflects lower output. No delivery contract reconciliation added here. |
| nutrients-9 | Unsaturated zero-excess case carries N forward. Gaseous losses are outside scope. |
| nutrients-10 | Combine all excess once per interval. Tillage-specific runoff remains uncalibrated. |

### Harvest traffic

[Voorhees et al., 1989](https://acsess.onlinelibrary.wiley.com/doi/abs/10.2134/agronj1989.00021962008100020031x) observed lower subsequent grain yields following high axle loads on Webster soil. Effects differed on Ves soil. This motivates a configurable zero-damage counterfactual and cautions against an unconditional persistent loss.

Defining setup.agronomy.compactionBps enables field traffic. At start, the grower can select harvestPolicy wait or proceed (default). Above 90% of synthetic root-store capacity after growth, wait holds the slot for up to twelve additional six-hour ticks. Each delay emits a private harvestDelay and extends the promised output date one tick. Water demand continues at the final growth stage, which can modestly alter current yield. No extra active machine hours or nitrogen uptake occur on the postponed intervals. A wet pass emits wetHarvest and reduces only the next crop on that field. If still wet after twelve ticks, the operator proceeds. A zero coefficient allows timing-only comparisons. A paired test with a pulse on tick 447 yielded 79 units on each field at different boundaries, 448 and 452. The faster field produced less in the following season.

| Memo | Decision and remaining question |
|---|---|
| plots-1 | Use voluntary delay with one subsequent harvest affected. No independently measured hard-stop threshold. |
| plots-2 | Use a two-way policy. Three access bands and wheel-load effects await evidence. |
| plots-3 | Preserve noisy samples, signal postponement and retain moisture as private state. |
| plots-4 | Delay changes availability for delivery. No separate percentage of acreage harvested per day. |
| plots-5 | Allow zero compaction cost and test machine-specific capacity separately. |
| plots-6 | Reevaluate moisture while waiting. Contractor scheduling and multiple equipment classes are unresolved. |
| plots-7 | Keep persistent risk optional. No inference from physical compaction to guaranteed economic harm. |
| plots-8 | Record wet passage before the next planting. Replacement cost under delivery contracts is a separate rule. |
| plots-9 | Retire exposure after the next harvest. Rainfall alone cannot establish unsafe travel. |
| plots-10 | Use compactionBps zero for scheduling alone. Validate completion dates and subsequent yields independently. |

All timing, exposure thresholds and effect sizes are experimental. Compare matched plots across a range of soils, including zero effects, before treating any coefficient as predictive. Revisions must retain slot identity, private observations and replayable inputs.

### Additional replay check

In a local three-season run (rotation, seed 8104, forced rain, zero heat, bloom days 1–7, frost on ticks 1–5), frost loss settings of 0%, 50% and 100% yielded [38, 39, 40], [19, 39, 40] and [0, 39, 40] fruit units respectively. Picking started on ticks 0, 1460 and 2920. A concurrent wet field with the wait policy harvested at boundary 460 after the full twelve-tick delay. In each branch, importing a JSON action log to tick 454 and continuing matched the original complete world state at tick 2956. This checks recovery mechanics and replay fidelity, not agronomic validity.

## Freight, storage, recoveries and local prices

Forty candidate studies reduce to four decisions. The memo numbers below identify
alternatives in each series, not independent replications. Inputs and outcomes in
the examples are synthetic. The studies propose mechanisms, not measurements of
rejection rates, weather effects, eligibility for insurance, or price elasticity.

### Freight

A washout on a directed route prevents new departures for a half-open interval.
For a trip already underway, the current tick boundary is the abstract junction.
A configured bypass applies only if faster than waiting and feasible on remaining
fuel and wear. Otherwise the truck stays occupied until reopening. Waiting ages
the goods without adding driving wear, distance or fuel. Cumulative integer
kilometres and fuel persist through the change. The same vehicle and shipment
keep the same shipper, carrier, destination and prepaid fee. A public washout
receipt and separate party receipts appear on the incident tick. Each directed
route supports one washout. This abstracts away network geometry and presumes a
usable bypass when configured. A truck is not a driver. The [FMCSA hours of
service summary](https://www.fmcsa.dot.gov/regulations/hours-service/summary-hours-service-regulations)
illustrates why elapsed ticks alone cannot establish legal eligibility.

| Fleet study | Disposition |
| --- | --- |
| 1 | Adopt closure and diversion. The scenario chooses a bypass, without a live carrier amendment command or individual driver clock. |
| 2 | Keep vehicle, title and custody linked. No unloading at a junction or true intersection topology. |
| 3 | Preserve completed distance and cumulative rounding. The shipper retains any surviving units. No carrier transfer. |
| 4 | One amendment at onset advances both ETAs. No revision negotiation or arbitrary subsequent route edits. |
| 5 | Private amendment receipts and a public closure are immediate. No communications latency or duty-minute model. |
| 6 | Check remaining fuel and condition. No bypass-specific vehicle restrictions or independent bridge capacities. |
| 7 | Waiting and diversion are both exercised. No driver exemptions, rest history or certification. |
| 8 | Arrival changes physical location. Buyer rejection, salvage and delivery penalties require a commercial contract. |
| 9 | Future closures stay outside the participant projection. The weather event becomes public at onset, with no delayed reporting experiment. |
| 10 | No second booking or freight charge. Incremental fuel and wear are physical costs. Additional toll consent and field calibration remain open. |

### Lot quality

The optional profile names one commodity. Lots start at the specified cold
temperature. Each six-hour tick moves temperature a configured fraction of the
way to the cold or ambient target, rounded to tenths of a degree Celsius.
Excess temperature is integrated as a trapezoid above the cold reference.
Splitting and transporting a lot retain its cumulative exposure. A crossing
of a configured commercial rejection threshold removes the affected units via a
spoilage receipt. Shelf life still expires independently. The [UC Davis postharvest
example](https://postharvest.ucdavis.edu/ask-produce-docs/can-you-give-some-guidelines-about-refrigeration-care-handling-strawberries)
motivates attention to product-specific cooling. It does not supply the synthetic
milk coefficients or any food-safety decision rule.

| Materials study | Disposition |
| --- | --- |
| 1 | Add persistent thermal state to each affected lot. An outage alone never orders disposal. |
| 2 | Apply a separately configured threshold. No inspection queue or independently calibrated room model. |
| 3 | Accumulate dose through handling and custody changes. The assumed cold target is a lower bound, so within-tick crossings below that reference are outside scope. |
| 4 | Verify mass and trace dose through restoration. No independent reconstruction of every prior lot lineage. |
| 5 | Chiller capacity and availability affect outcomes. No standby generator, telemetry delay or explicit hold/release action. |
| 6 | A scenario can select a commodity and signed temperatures. Multiple simultaneous profiles and commodity-specific alarms remain open. |
| 7 | Replay and a paired controlled run cover single-interval cooling loss. No hourly temperature samples or fitted time constants. |
| 8 | Disposal is irreversible and distinct from ownership transfer. No quarantine status, resale of held lots, or distributor appeal. |
| 9 | Owner inventory includes the simulated thermal record. No sensor permission or delayed measurement layer. |
| 10 | Recovery can continue accumulating dose while warm. A six-hour linear segment is an approximation, not the continuous heat equation. |

### Coverage

Coverage is a pre-bound, single-use stock policy at one named depot, not
general cargo insurance. On a grid outage, replay chiller availability against
copied equipment with the actual cash budget. Allocate that hypothetical
capacity to the same first-expiring stock. Count only temperature-rejected
units which would have survived the interval under refrigeration. Apply one
deductible and limit on the first positive claim. A durable loss identifier ties
the posting to a receivable and a later settlement. Cash is unavailable until
maturity. The synthetic insurer pays from outside the modeled firms.
[49 CFR § 370.3](https://www.law.cornell.edu/cfr/text/49/370.3) illustrates
commercial evidence requirements for carrier claims, a different process from
this automatic stock policy. No jurisdictional compliance is implied.

| Finance study | Disposition |
| --- | --- |
| 1 | Separate rejection, award and cash. Test rejection of a duplicated, financially balanced award. No separate adjudicator delay. |
| 2 | Retain a unique loss after settlement. Offsets for other insurance and recovered stock require new sources of evidence. |
| 3 | Check beneficiary, time, positive net loss and receivable identity for the new award. No general redesign of crop claims. |
| 4 | Insured stock belongs to a named depot owner. No payment for road losses, missed delivery deadlines or disputed risk transfer. |
| 5 | Event and receipt retain evidence. No filing identifiers, attachments, correction workflow or third-party access. |
| 6 | A single covered loss consumes this policy. Supplementary awards and multi-loss annual limits remain open. |
| 7 | Existing receivable settlement carries the loss ID. No post-settlement clawbacks, payables or salvage. |
| 8 | Delayed liquidity and finite capital apply. No buyer damage invoices, arrears or insolvency procedure. |
| 9 | Compare matched outage and no-outage runs. A loss during later cooldown does not qualify for this narrow contemporaneous cover. |
| 10 | Only lost units within hypothetical cooling capacity qualify. No partial commercial acceptance, sale proceeds or salvage adjustment. |

### Does the outage cutoff match practice?

**Decision.** Preserve the 0.7.3 opening-stock clause as a named synthetic option. Do not promote it to a general insurance rule. The [old example](validation.md#loss-already-in-progress) demonstrates an incentive in one overvalued contract. The buyer already held a policy. Buying inventory and buying coverage are different actions. A public outage is evidence of an interruption. It does not establish that every new unit was already damaged, that its loss was certain or that the participant intended a loss.

#### Contract evidence

These are examples of specific wordings. Their jurisdictions, schedules, endorsements and insured interests differ. None of the reviewed passages establishes continuous possession from grid failure as a universal eligibility test.

| Source and scope | What determines the outcome | Design implication |
|---|---|---|
| [Zurich Ireland Farm Protection §1(c), pp. 23–24](https://www.zurich.ie/-/media/project/zurichie/zurichmainsite/files/farm-insurance-policy-doc.pdf#page=23), historical specimen | Checks responsibility or ownership and presence in a specified tank at damage. Includes certain utility and equipment failures. Uses the preceding five milking days' average paid value per litre. Includes a maintenance contract requirement, service intervals up to six months and an underinsurance provision. | Track responsible custodian, equipment schedule, dated service records and processor statements. Avoid using a participant's last self-selected sale as a price oracle. |
| [FMG New Zealand Farm Contents, July 2024, §§3.1–3.2 and 10.3](https://www.fmg.co.nz/__data/assets/pdf_file/0015/110184/farm-contents-policy-wording-July-2024.pdf#page=11) | Optional milk spoilage includes accidental failure to switch refrigeration on. The milk loss amount is constrained by lost income, diminished value, present value and the certificate. Certain penalties have separate treatment. Section 3.1 allows up to two claims per insurance period. Reasonable care matters. Non-collection has a different trigger. | A disabled chiller is ambiguous. Preserve failure and operating history. Separate an uncollected load from ruined goods. |
| [QBE Australia Farm Pack §11, p. 81](https://qmdocumentlibrary.qbe.com/getfile?revision=CEDA4C5A-7E9F-4E00-BD3E-F9C95BC3E112#page=81) | Distinguishes the machinery milk benefit from optional cold-storage cover. The latter can use the higher of indemnity value and the usual customer's contracted price, subject to terms, sum insured and excess. | A payment above purchase cost alone is weak evidence of a flaw. A real lost sale can include margin. Verify the contract and prevent recovery twice for the same economic loss. |
| [USDA Dairy Revenue Protection FAQ](https://www.rma.usda.gov/about-crop-insurance/frequently-asked-questions/dairy-revenue-protection) | Quarterly revenue cover depends on regional production and market outcomes. | Keep a regional revenue policy separate. A damaged vat need not trigger revenue protection, and regional losses can occur with a sound vat. |

#### Matched local probes

Reproduction against [f3e521a](https://github.com/Melbourneandrew/agriculture-training/commit/f3e521a) uses the [cover study](../scripts/stress-cover.ts) setup, seed 98309. Give the dairy a barn, three water units, basin capacity three and zero catchment. Run eight transitions with no other actions. Figures are synthetic cents and model units. A command at tick zero executes before the first resulting frame.

1. Give the dairy six feed units. Start milking at tick zero. Change only the start of a four-interval outage. At start 1, ten units finish at frame 2, spoil at frame 3 and earn zero. At start 2, production and spoilage frames and quantities are identical, but the award is 5,000 cents at frame 3 and paid at frame 5. Without an outage all ten remain at frame 8. The opening-stock test excludes output from an existing production commitment. Whether a policy covers it requires separate wording. The physical result alone cannot settle the question.
2. Instead buy 40 milk units at tick zero for 297 cents each. With outage start 1 and a 20,000-cent limit, unit values of 500, 297 and 275 pay 20,000, 11,880 and 11,000 respectively. Less purchase cost those are +8,120, zero and −880 cents before other charges. In the no-outage control the farm retains all 40 units. Comparing cash alone would omit that inventory. A 500-cent term was deliberately chosen for the original test. It was not calibrated to observed rates.
3. In the original threshold case the first public outage frame already includes spoilage. Faster notifications at that same boundary cannot prevent it. A scenario testing mitigation needs earlier information, an already configured fallback, or slower damage. Keep the six-hour authoritative tick and allow equipment to execute precommitted responses within it.

#### What the participant could do through MCP

1. Compare a stock schedule against a producer-output policy. Select premises, vats, covered interests, valuation rule, excess, per-event and annual limits. Record quote expiry, premium paid and effective boundary separately. Freeze policy revisions against retrospective changes. Record intake, production commitment, acquisition, custody, damage and notification separately.
2. Buy monitoring or rely on inspection. [Levno for Milk](https://www.levno.com/pricing) lists vat temperature, volume, agitation, milking time and power alerts, with escalation on higher tiers. A simulated feed should identify the source, coverage window, last successful transmission and who can read it. A subscription alone must never reduce damage. A generator needs fuel and an alternative cold room needs accessible capacity.
3. Open an incident, reserve a repair visit, obtain consent where required and reconcile intake, disposal or rejected loads. [myDFA](https://play.google.com/store/apps/details?id=com.dfa.mydfaapp) exposes lab results and financial statements. [FMG's flood guide, milk section](https://www.fmg.co.nz/globalassets/what-we-cover/claim-guides/Flood-claim-guide.pdf#page=11) requests dairy confirmation, statements and a timeline and describes interim and final payments. This is a flood workflow precedent. The two providers are independent.
4. Submit issuer-linked records through the [business software interface](business-software.md#what-a-farm-can-buy-and-what-that-changes). The case should be able to request missing evidence, accept corrections, explain reductions and post a partial payment. Use simulated payment references only. Correlate affected lots across ticks by incident. The existing first-positive-payment rule can miss later damage from one outage. Apply excess and limits at the contractual level and reconcile advances, salvage and other recoveries before closing.
5. Replay one interruption with pre-existing inventory, a standing intake contract, ongoing production, a post-alert speculative purchase and a transfer to emergency storage. Vary only one fact per pair. Keep all physically possible trades available. A later claim can depend on evidence, timing and terms. Never infer intent from profitability alone. The engine should reject duplicate cash credits and impossible inventory irrespective of policy.

These are design proposals. The current [stock rule](../src/domain/cold-cover.ts) is automatic. It does not execute the crop insurance filing workflow or model these commercial services.

### Market depth

Existing fixed, scheduled or seeded regional prices remain independent of local
trades. Optionally set the signed impact of consuming a full tick's realized
outside bid or ask depth. Truncate proportional impact toward zero after
aggregate matching, apply the existing cap and recover each tick even when idle.
Per-unit and capacity-normalized settings are mutually exclusive. This is
a scenario assumption about local basis, not an estimated demand curve.
[Iowa State's grain basis material](https://www.extension.iastate.edu/AGDM/crops/html/a2-43.html)
offers context for the distinction between local and reference prices.

| Pricing study | Disposition |
| --- | --- |
| 1 | Reuse finite outside depth and book-specific recovery. The proposed slow recovery target is not established. |
| 2 | A one-sided grain book exercises partial fills and inventory carryover. A fruit-specific calibration remains open. |
| 3 | Add opt-in directional capacity normalization using realized outside depth. No impact from unfilled orders. |
| 4 | Keep scheduled benchmark and replay facilities. The combined example isolates pressure with a fixed anchor. |
| 5 | Existing receipts describe actual fills. No delayed public bulletin or private worksheet feature. |
| 6 | Preserve per-book caps and recovery. Full-depth coefficient is shared by all books in this first option. |
| 7 | Assert recovery when outside volume is zero. No empirical choice of decay rate. |
| 8 | Reuse deferred sale settlement with separate claim maturity. No commodity-specific merchant financing policy. |
| 9 | Existing participant projections publish current indices. No delayed or noisy release protocol. |
| 10 | Compare two market depths against the same fixed index. Inventory-mediated recovery and regional fitting remain open. |

### Reproduction

Run `node --test test/commerce.test.ts`. Seed 8106 yields 33 km completed at
washout. A 36 L initial fuel load completes 120 km at boundary 4. With 35 L the
same cargo waits and reaches its original destination at boundary 6 after
100 km. On the insured path, 10 units × 100 cents minus 150 cents produces
an 850-cent receivable at boundary 2 and payment at boundary 4. Raising the
dose threshold in the paired run preserves the lot and shows dose rising
from 180 to 450 tenths of a degree-hour through the first recovery tick.
An offer of 16 units against depth 10 fills 10 and leaves 6. The next bid
is 165 cents against a 200-cent index. Pressure recovers from −1,000 to
−500 basis points on the next idle tick. With depth 32 the same offer
produces −500 basis points on impact.

## Architecture audit against 8e748ff

[Bevy](https://bevy.org/learn/quick-start/getting-started/plugins/) groups related behavior at application construction. [SimPy](https://simpy.readthedocs.io/en/latest/topical_guides/time_and_scheduling.html) makes processing order explicit when simulated event times coincide. The practical lesson for this fixed-step engine is to compose ordinary modules at build time and define tie breaks where order changes the result. The [Cloudflare alarm lifecycle](https://developers.cloudflare.com/durable-objects/api/alarms/) also requires considering a constructor invoked before a pending alarm. A retired ruleset must stop scheduling work without mutating the saved timeline.

Two synthetic counterexamples informed the boundary. Three same-site impacts of 3, 5,000 and 5,000 basis points could produce a combined 7,500 or 7,501 basis points of damage depending on YAML order. Sorting by actual arrival and stable identifiers now yields the same 35 units from 140 potential units in the paired fixture. A two-site business with 65 cents can afford only one chiller. Modeling the second depot independently gave an erroneous 850-cent award. Reusing the same firm-wide capacity schedule removes that award. With 130 cents both units can run and the covered loss qualifies.

For the local differential check, advance each of the ten example worlds for 460 intervals with empty plans except for the published opening actions in [the disruption example](../worlds/README.md). Compare all state at each boundary excluding the version and original manifest, allowing only the new asset identifiers on frost and wet harvest receipts. All 4,600 comparisons matched. The affected counterexamples require separate adversarial inputs. This checks reproducibility within those paths and says nothing about calibration.

## Long-run audit for 0.7.2

Board tasks 536 through 554 (even IDs) produced ten candidate checks. The measurements below come from separate local synthetic simulations. They establish internal consistency under the specified inputs. They do not establish physical calibration or hosted uptime.

- Run `node scripts/endurance.ts` with Riverbend seed 73. After the opening plans, request a soil sample every 149 ticks. Round-trip the snapshot through JSON every 2,000 ticks. Full replay matched at 4,095, 4,096, 4,097 and 150,000. The observer held at most 96 trend points and 300 events. This exercises the headless engine. The MCP history check used a separate local Worker with retention shortened to eight transitions.
- Seeds 8160 and 8161 each ran 146,000 ticks with 799 harvests. A harvest reset allowed frost to be reported twice for the same bloom, first seen at frame 37. Each rerun recorded 47 eligible exposures instead of 94 receipts. With two fields and forced runoff of 0.6 units per field per tick, five ticks now return six units. At 5,000 ticks the return was 6,000. A separate audit rejects edits to the nitrogen release remainder and accumulated fixation.
- Freight seed 98187 completed 46,195 trips in 100,000 ticks. A separate 101 km case exposed a balanced receipt leaving insufficient fuel for arrival. Slow warming from 4 toward 16 degrees Celsius at one basis point per tick previously stalled. Preserving fractional exposure makes the synthetic dose limit of 180 tenths of a degree-hour bind at tick 71, before expiry at 480.
- Seed 73 ran a million finance ticks with two million fills and 250,000 daily fixings. Debt reached the numerical ceiling at tick 23,541. The independent checks compare interest carry and collateral. Altering reported open interest at tick eight or netting an excessive draw against immediate repayment now fails reconciliation. This does not imply that participants could previously submit an over-limit draw.
- Isolated weather transitions over 146,000 ticks used 64 potential four-tick episodes with eight ticks of onset jitter and 50% occurrence. Climate seed 98210 gave 31 episodes. Changing only the world seed preserved the complete weather sequence. Climate seed 98212 changed 50,093 rain outcomes. Overlapping possible intervals failed setup validation.
