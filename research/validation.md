---
type: study
title: "How to establish that Acreworld's mechanisms work"
status: draft
generated: {by: "process:codex"}
---
# How to establish that Acreworld's mechanisms work

A simulation can match annual sales and still deliver the wrong amount of water, move goods instantaneously or let a buyer pay twice. The useful unit of evidence is one **transition under stated conditions**. For example, how do a pump's delivered volume, electrical load and cash charge change over the next hour after a district limits supply? Which lots change grade during a 48-hour outage? How quickly does a freight disruption change bids at competing elevators?

Acreworld advances physical and financial state one tick at a time. This document specifies outside research on whether those changes are plausible. The world needs no intrinsic objective, aggregate score, final valuation, prediction service or preferred behavior. Researchers may replay decisions, vary a mechanism, and compare resulting measurements to independent evidence. The opening examples use published data. The economic stress experiments at the end use synthetic worlds. Other proposed tests remain future work. None establishes field readiness.

## 1. Two checks on what the existing data can identify

### A county can conceal opposite types of farm economy

The [2022 Fresno County profile](https://www.nass.usda.gov/sites/default/files/publications/agcensus/2022/Online_Resources/County_Profiles/California/cp06019.pdf) reports 4,427 farms. There are 329 farms of 500–999 acres and 341 of at least 1,000 acres. Separately, 2,275 farms have at least $100,000 in sales. The profile provides two marginal tables.

Let A count farms with at least 500 acres, B count farms in the highest sales bracket, and N count farms. The number J meeting both conditions is bounded by

    max(0, A + B − N) ≤ J ≤ min(A, B).

This gives **0 to 670 farms** in Fresno. Randomly joining size and sales within county gives an expected 670 × 2,275 / 4,427 ≈ 344.3. Every one of these possible joint counts respects the two published margins. A market generator assigning the 670 large farms all to the upper sales bracket and another assigning none there can both pass an exact check of those tables. Their responses to a credit offer targeted at large high-sales businesses could be completely different.

This is a bound given those two margins alone. Other constraints, land use, product mix and independent business data may sharply narrow it. Keep the extreme reconstructions as stress cases and replace the assumed association with joint observations when available. The [profile extraction](../studies/profiles.py) retains size and sales bins, reconciles financial fields and keeps suppressed product entries missing. The [sampling script](../studies/collect.py) takes a bounded number of profiles per state using a hash ordering. A simple average of accepted counties gives each of those counties one vote, irrespective of farmland or farm count. State totals and national parameters need their own sampling and weighting design.

### A country's historical price–volume relationship often changes sign

The [panel selection](../studies/panel.py) keeps positive annual producer prices and production for 2003–23, then favors breadth across products and areas. The resulting [600 area–item pairs](../data/panel.json) are suitable for checking whether a synthetic history resembles a diverse collection of complete series. Economies with gaps or years of zero output are excluded. In particular the sample cannot estimate how often production falls to zero.

A reproducible diagnostic on that panel is to compute 20 annual log changes each for price and physical output, in chronological order. Calculate their Pearson correlation separately for the first ten changes ending in 2004–13 and the last ten ending in 2014–23. Count a sign reversal when the product of those two correlations is negative. Compute the median absolute difference between the two correlations over the indicated sample. All series in this cut have variation in both halves.

| Panel cut | Series | Negative in first half | Negative in second half | Reversed sign | Median absolute change in correlation |
| --- | ---: | ---: | ---: | ---: | ---: |
| All complete selected pairs | 600 | 336 | 374 | 256 (42.7%) | 0.305 |
| Both flags A in every year | 454 | 256 | 294 | 196 (43.2%) | 0.321 |

Source snapshot SHA-256 for panel.json is 2ded632d1516b1b7092ea06f25873f6af10bc22f0ac110b2df7d3a628da61b55. The change for year t is ln(value at t / value at t−1). The flags filter uses both the 21 price flags and the 21 quantity flags.

Sampling noise is substantial with ten pairs per half. The result gives no estimate of structural breaks and no causal elasticity. It warns against hardcoding the sign of a local price response from annual co-movement. A harvest shock, a demand shock, exchange-rate movements, product composition, inventories and trade can produce different relationships. [FAO's price methodology](https://files-faostat.fao.org/production/PP/PP_e.pdf) describes the producer valuation point. Producer price multiplied by total output is an exposure proxy. Cash received also depends on how much sold, grade, contract, payment dates and other terms.

Use this diagnostic to challenge any proposed generator. Aggregate independent simulated district histories using the same reporting scope and deflators, construct the same panel cut and measure sign reversals. A failure may originate in the aggregation, reporting or selection model. Matching the proportion alone is easy with noise. Also compare marginal variation, cross-product dependence, persistent slumps and the duration of shortages before drawing a conclusion.

## 2. Make the five explanations compete

The design studies offer different explanations of the same raw observation. An invoice for fewer tonnes could reflect a physical shortfall, a harvest queue, diversion to another market, a cash constraint or failed partner discovery. Write one data requirement and one observation that could rule out each explanation.

| Candidate mechanism | Observation that could distinguish it | Controlled comparison | Evidence that would count against it |
| --- | --- | --- | --- |
| [Production process](designs/01-process.md) | Metered input, stage, measured biomass and weighbridge mass before any sales | Equal cumulative water, altered timing | Model predicts indistinguishable harvests despite a replicated stage contrast |
| [Constrained enterprise](designs/02-enterprise.md) | Job requests, crew and machine logs, queue length, idle hours, unharvested output | Add one harvest slot with sale terms fixed | Simulated throughput rises while the documented limiting input remains unavailable |
| [Spatial market clearing](designs/03-spatial.md) | Matched grades at origin and destination, freight quotes, shipments, unused routes | Remove a route while keeping production fixed | Model clears through a closed route, or unobserved alternatives erase a measured local spread |
| [Financial claims](designs/04-finance.md) | Dispatch date, due date, settled cash, credit utilization, liens, late payments | Change payment timing on otherwise identical accepted deliveries | Goods or recognized invoices change retroactively, or the buyer can finance itself twice with the same collateral |
| [Business network](designs/05-network.md) | Contacts known at the time, competing quotes, search delays and rejected offers | Introduce a verified trading contact with physical capacity unchanged | The model changes physical stocks at introduction or presumes every contact can deliver immediately |

Start with inputs everyone agrees on. Replay the same shipment orders, weather, outage times and creditor notices through the competing mechanisms. Record who first diverges, when, and on which quantity. If two models produce the same measurements within measurement uncertainty, report an unresolved set of explanations. A more elaborate model may be useful for another purpose, but these data have supplied no reason to give its extra parameters a precise value.

### Three recurring identification failures

**Withdrawal versus productivity.** A simplified harvest response proportional to pump volume × application efficiency × biomass productivity identifies only the product of the last two quantities if the meter and harvest are the only observations. Changing efficiency from 0.60 to 0.75 while scaling productivity by 0.80 leaves this expression unchanged. Add independent root-zone storage or field delivery measurements. To identify developmental response separately, change the timing of water while matching total delivered volume.

**Temperature versus commercial life.** A return-air logger cannot determine pallet-core temperature when packaging and airflow vary. Even a perfect core trace cannot establish a buyer's grade transition law. Pair core and air measurements with later blind inspections on lots of known starting condition. Hold out complete shipments. A shipment containing many probes provides detail about that shipment and few independent replications of transport conditions.

**Inventories versus missing trade.** A rise in a local market's price can be explained by reduced inbound supply or increased stockholding. If the only data are weekly price quotes, both explanations are plausible. Record physical arrivals, warehouse outturns and opening and closing inventory under a common location definition. Include diverted, rejected and unsold loads. Price observations disappear on some days precisely because the commodity is unavailable.

[Raue et al.](https://academic.oup.com/bioinformatics/article/25/15/1923/213246) distinguish structural from practical non-identifiability using profile likelihood. With a specified likelihood, fix one coefficient at successively different values and refit the others. A nearly flat profile reveals weak information. For a stochastic simulator using moment distances, the analogous profile is diagnostic. Its numerical width is not automatically a likelihood confidence interval. [Brynjarsdóttir and O'Hagan](https://doi.org/10.1088/0266-5611/30/11/114007) explain how omitted model discrepancy can produce misleading physical parameters. An implausibly efficient pump may be compensating for missing rainfall.

## 3. Define the empirical object at each tick

Give every independent study an observation equation. One useful decomposition is

    X(t+1) = F_m[X(t), accepted work(t), external events(t), θ, U(t)]
    Y(j)   = M_j[ X from start(j) through end(j), instrument state(j) ] + ε(j).

X holds physical and financial stocks, including work in progress and unresolved claims. F is the named version of a candidate mechanism. θ contains fixed or slowly varying quantities. U contains stochastic innovations, possibly correlated within a storm, power district or trading corridor. M describes how a source samples, aggregates, rounds and reports its observation. For categorical grades or missing values, use a reporting distribution in place of additive error.

Index observations by the interval they measure, when the report appeared and which revision was used. A quarterly expense return tests an aggregate of posted expenses. A daily meter total tests the integral of flow. A noon image is one spatial snapshot. An annual harvest total supplies no evidence about the minute a pump stopped. Sum flows, take end-of-period levels for stocks where appropriate, and use quantity-weighted prices only where that matches the reporting definition. Apply the same censorship and missingness mechanism to the simulated data before comparison.

Maintain a common replay fixture outside the world. Include the initial measured state with uncertainty, the admissible command history, recorded external forcings, data exclusions, intervention dates, comparison windows, unit conversions and a declared end of observation. At the end of the record, unpaid invoices remain unpaid and unfinished jobs remain open. Cutting a record short does not liquidate the businesses.

### Three independent checks

1. **Verification of implementation.** One committed work order cannot allocate the same pump-hour to two users. Delivered water must reconcile with withdrawal, losses and retained storage. An invoice has reciprocal claims where both parties are inside the district. Internal cash transfers sum to zero. Repeating a command with the same identity has one economic effect. Replaying the recorded stochastic draws reproduces state and journals. A nonzero unexplained residual fails this check even when the resulting yield happens to be plausible.
2. **Reconstruction of a measured path.** Provide observed forcings and executed decisions. Compare simulated against independently measured intermediate states and timing. First initialize each interval from observations to locate local transition errors. Then initialize only at the start and let errors accumulate to expose slow drift. A reconstruction driven by metered irrigation cannot validate actual dispatch behavior at the same time.
3. **Distribution of independent paths.** Release stochastic processes one at a time. Match the observed distribution of dry-spell lengths, coincident outages, repair durations, queue waits, grade changes and payment delays at an appropriate scale. Check joint events such as many farms requesting the same slot or a refrigeration outage overlapping a transport delay. Matching means while suppressing correlated tails understates physical contention.

For discrete events, compare waiting time and the probability of occurrence among units still at risk. A farm that stopped reporting or a truck still waiting when the record ends is censored. Counting that as an immediate completion will bias duration downward. For conditional event intensities, the [discrete-time rescaling method](https://dspace.mit.edu/entities/publication/ccd5a491-e5dc-45ad-941a-13bf77e0eaea) illustrates why applying a continuous-time diagnostic to binned data can mislead. For joint continuous measurements, [energy distance](https://www.sciencedirect.com/science/article/pii/S0378375813000633) can compare multivariate samples after scaling by predeclared physical tolerances. Preserve per-variable plots and actual units so a discrepancy remains diagnosable.

## 4. Evidence from disruptions and interventions

Treat a natural experiment as a claim about variation in exposure. The event time alone does little to establish causality. A storm may reduce local production, interrupt freight and close a reporting station at once. A credible study explains which pathway it isolates, how other pathways are measured and which observations remain valid comparisons. Published estimates below are challenges to reproduce within their settings. They are unsuitable as universal shock coefficients.

### Water allocation and water stress

The [Bureau of Reclamation's July 2024 Yakima notice](https://www.usbr.gov/newsroom/news-release/4898) and [August notice](https://www.usbr.gov/newsroom/news-release/4923) both indicated full entitlements for senior rights and 51% for junior rights over the designated May–September period. Those repeated announcements provide a useful check. A second notice of unchanged limits must never halve the remaining entitlement again. The announcements alone tell us neither metered deliveries nor the effect on each crop.

For a historical reconstruction, collect successive dated allocation notices, right classes, seasonal delivery records, crop maps, irrigation calendars, access to wells, energy tariffs and harvest quantities for several years. Align entitlement percentages with their actual base. Compare changes in metered surface deliveries, groundwater substitution, pump electricity and idle acreage within comparable geographic areas. Estimate effects by prior exposure and by timing relative to planting. The [Idaho study by Cobourn and Ji](https://doi.org/10.1111/ajae.12254) documents systematic differences in land allocation by water-right security. A senior user can differ from a junior user well before any cut. Include prior crop mix and long-run exposure, inspect pre-event differences and avoid conditioning on post-cut adaptations when estimating the total effect.

Use the [USDA Colorado maize treatments](https://pmc.ncbi.nlm.nih.gov/articles/PMC6231082/) separately to isolate crop response to altered irrigation timing. They cannot identify how a district allocates rights. The [2023 USDA irrigation survey](https://www.nass.usda.gov/Newsroom/archive/2024/10-31-2024.php) supplies coarse checks on applied water, irrigated area and pump expenditure. A successful study must explain how a change in legal availability becomes actual pump work, then applied water, then output. These are different observations at different boundaries.

### Cold transport and outage exposure

A [full-scale citrus transport experiment](https://www.sciencedirect.com/science/article/pii/S095671352400389X) documents temperature variation within and between commercial shipments. Separately, the [IFPRI Nigeria randomized cool-transport discussion paper](https://cgspace.cgiar.org/items/b4c2e0de-f716-4587-b162-f6ae621abedd) reports improved sales prices, revenues and profits for origin-state marketers in its setting. Physical thermal response and division of trading gains require different evidence. A trade can produce a better price because it reached a different destination, because quality improved, or because the intermediary changed.

Build an observational outage archive from existing facility, carrier and utility records. Link pre-outage stock positions and grades, interruption and restoration times, air and core readings, backup dispatch, observed rerouting, delayed inspections, rejected and accepted quantities and realized payments. Preserve lots with zero sales. A dataset of accepted invoices systematically excludes some of the most severe losses. Use unrelated feeders or matched facilities with similar pre-outage load and product mix as potential comparisons. A regional heatwave can simultaneously increase demand, change baseline deterioration and interrupt power. Restrict the causal claim when that common exposure cannot be separated.

To isolate transport access, compare randomized offers under the original assignment even if some recipients decline. Report take-up separately. To isolate temperature, replay measured cargo histories and blind grades under fixed destinations. To test bargaining, compare origin and destination payments conditional on the documented transaction chain. Neither study identifies a universal loss from exactly 48 hours offline. That duration remains an experimental stress condition until supported by relevant traces.

### Landslides and alternative routes

[A Colombian study of local food markets](https://doi.org/10.1016/j.foodpol.2026.103051) links roughly 230,000 weekly price records, routes and 1,200 landslides in 2013–20. The reported short-run pattern combines higher local wholesale prices, lower traded quantities and stronger effects away from major corridors. A model that changes one local price while leaving all shipments untouched misses a central part of the proposed mechanism.

Construct routes from pre-event trading patterns and road geometry. Keep the pre-event exposure measure fixed when measuring rerouting. Recompute the feasible transport network at closure, record volume passing alternative roads, distances, travel-time changes and price spreads. Test whether upstream sellers redirect to alternative destinations and whether nearby receiving markets absorb the flow. A plausible control market may itself receive diverted supply. Distinguish markets with no route exposure from those indirectly connected by common suppliers. Add sham closures on disconnected roads and placebo dates. Check local rainfall and harvest disruption before attributing a price movement solely to shipment delay.

### River levels, freight and farm-gate bids

[Research on barge shocks and local grain basis](https://doi.org/10.1002/agr.70108) uses elevator-level bids, barge rates and river levels as an instrument. It reports different heterogeneity by elevator density and port distance for corn and soybeans. Begin with public [USDA Grain Transportation Reports](https://www.ams.usda.gov/services/transportation-analysis/gtr) and [Memphis river-stage records](https://waterdata.usgs.gov/monitoring-location/USGS-07032000/). Gather route-specific tariff conversions, other gauges, contemporaneous bid series, grain grades, futures contract months and pre-existing transport options. Verify access rights for private elevator-level histories. The two public sources alone cannot reproduce the paper.

Define basis as cash bid less the comparable futures quotation, expressing both in a common unit and aligning contract rolls. Evaluate river stage to shipping capacity, capacity to freight rates, and freight to local basis separately. Drought can affect both river depth and nearby yields. An instrumental-variable interpretation needs a defensible argument that the chosen gauge variation affects local basis through the asserted freight pathway after controls. Report first-stage strength, comparison routes, crop timing, local weather controls and sensitivity to excluding drought-exposed production zones. Without that evidence, retain a joint historical stress replay.

### Liquidity, storage and price spillovers

[Burke, Bergquist and Miguel's Kenyan grain study](https://doi.org/10.1093/qje/qjy034) varied credit access and its prevalence across markets. The relevant mechanism includes the effect on neighboring firms when many farmers can wait to sell. A simulator can reproduce a household's increased storage and still miss the resulting market response if a fixed buyer absorbs every tonne at an unchanged price.

Construct two independent experiments. First fix market terms and vary the dated arrival of cash to check borrowing balances, stored quantities, sales timing and repayment. Next vary the proportion of eligible businesses with access under the same starting conditions and let quantities and prices adjust. Record outcomes for participants and unaffected-by-offer neighbors separately. [Hudgens and Halloran](https://pmc.ncbi.nlm.nih.gov/articles/PMC2600548/) distinguish direct and indirect effects under interference. In a network, define who can influence whom through shared markets, lenders or transport. If every district relies on one lender, district independence is a weak assumption.

### Estimation rules that travel across these studies

- Declare the exposure, comparison population, unit, timing, horizon and outcome before selecting the sample. Publish a causal diagram or explicit account of confounders, mediators and selection. A pre-existing well can confound comparison. A new well installed after a cut may mediate the effect being estimated.
- For staggered adoption under appropriate conditions, use [group-by-time comparisons](https://arxiv.org/abs/1803.09015) with suitable untreated groups and a declared anticipation window. Temporary, repeated and reversible outages need an event-specific design. Avoid treating a repaired facility as permanently exposed.
- Examine pre-event differences and present [sensitivity to deviations from parallel trends](https://academic.oup.com/restud/article-abstract/90/5/2555/7039335). A nonsignificant pretrend test with few events provides little reassurance. Cluster uncertainty at the level of assignment or common shock and show how conclusions change when one storm, river or district is removed.
- Distinguish measured responses to changed conditions from counterfactuals generated inside the model. A simulator's known intervention helps check whether a statistical procedure recovers that intervention. It supplies no independent evidence that the same procedure works in the field.

## 5. Sensitivity and competing mechanisms

### Start with a synthetic recovery test

Choose a small world whose parameters and event times are known. Generate observations using the real reporting intervals, rounding, missingness and delay. Ask whether the proposed estimation method recovers the quantities it claims to identify. Repeat with the wrong process family, such as an instantaneous temperature assumption applied to a slow thermal system. This second exercise reveals whether plausible parameters can conceal a missing mechanism.

If Bayesian inference is used, [simulation-based calibration](https://arxiv.org/abs/1804.06788) checks computation by drawing parameters and observations from the declared generative model and examining the ranks of generating values in the recovered distributions. This tests the inference machinery under its assumed model. Real-world measurement and structural discrepancies remain independent concerns.

For each candidate m, collect a vector of discrepancies in natural units. These might include medians and upper quantiles of queue durations, volume changes by treatment, conditional probabilities of rejection and invoice-to-payment delays. Estimate the same summaries from repeated simulated traces. A weighted moment distance may help search a parameter space offline. Preserve signed, unaggregated discrepancies and their uncertainty. A close match in sales cannot compensate for an unexplained physical balance or a reversed treatment contrast.

### A practical experiment budget

The following counts are proposed starting sizes for planning compute. Increase them until the uncertainty of the reported effects is small relative to the measurement resolution or the predeclared tolerance. Repeated random seeds estimate numerical sampling uncertainty under the model. They cannot turn a single observed outage into independent field replications.

| Step | Proposed calculation | What remains uncertain |
| --- | --- | --- |
| Screen | 20 parameters, 16 elementary-effect trajectories and 8 paired stochastic replications per point give 16 × 21 × 8 = 2,688 trajectories through the district | Effects depend on ranges and starting states. Check normal and stressed seasons separately. |
| Resolve interactions | For six independent input groups, two base samples and six one-group replacements at 512 rows each, with 8 replications, give 32,768 district runs | Estimate first and total effects with uncertainty. Unstable rankings require more draws or narrower claims. |
| Challenge structure | Repeat key contrasts across process, capacity, market, finance and contact variants, first changing one mechanism and then plausible combinations | Different structures may be observationally equivalent on normal days and sharply different in disruptions. |
| Hold out | Freeze parameters and measure complete excluded site-years, facilities, shipments and corridors | Few independent extreme events can leave a mechanism weakly identified despite long logs. |

Use [elementary-effect screening](https://www.sciencedirect.com/science/article/pii/S1364815206002805) to identify large, nonlinear or interacting effects. For independent inputs, [variance-based total effects](https://www.sciencedirect.com/science/article/pii/S0010465509003087) quantify variation involving each factor, including interactions. Sample coherent weather paths rather than independently permuting rain, temperature and solar radiation. For dependent inputs, use a joint generator and conditional sampling, with [Shapley effects](https://epubs.siam.org/doi/10.1137/15M1048070) as one attribution option. These allocations of variation are distribution-dependent. Treating them as causal intervention effects would be a mistake.

Separate intrinsic randomness from parameter uncertainty. For a measured quantity Z, the law of total variance gives

    Var(Z) = Eθ[Var(Z | θ)] + Varθ[E(Z | θ)].

Estimate both terms with replicated draws at each fixed parameter set, accounting for finite replication error in estimated conditional means. A pump breakdown is a random realization. A poorly known failure rate is parameter uncertainty. A missing link between grid outages and pump failure is structural uncertainty. Sample district-wide shock paths consistently across matched comparisons. Keep the shocks caused by changed physical loading endogenous. Reusing a recorded queue delay after adding capacity would suppress the effect under study.

## 6. Evidence requirements before claiming realism

Borrow the [ODD protocol](https://www.jasss.org/23/2/7/7.pdf) for the description of the world and [TRACE](https://www.sciencedirect.com/science/article/pii/S0304380014000611) for the history of model development, checks, failures and revisions. The principle of [pattern-oriented modeling](https://pubs.usgs.gov/publication/70161783) is especially useful here. A mechanism should explain several independent regularities across scales. A rationale for one attractive graph is insufficient.

For each mechanism maintain a versioned research record containing the following.

- **Scope.** Identify commodity, geography, asset class, operating range, temporal resolution and whether the evidence supports an observed association or an intervention response.
- **State and sequencing.** List controlling entities, stocks, conserved units, decisions, random draws and dependencies, conflict resolution, scheduled events and visibility rules. Record which physical boundaries exchange matter or cash with an external sector.
- **Measurement.** Name source, permissions, original units, release times, coverage, corrections, missingness, transformations and known dependencies across derived observations. Preserve the exact raw-source hash and study cut.
- **Calibration.** List estimated and assumed parameters, physical bounds, covariance assumptions, independent evidence, arithmetic checks and unresolved combinations of parameters. Keep held-out events out of parameter selection.
- **Falsification.** State the timing, direction, quantity and plausible tolerance for a held-out contrast in advance. Explain how the tolerance follows from instrument precision, economic granularity or sampling uncertainty. Use an equivalence interval where warranted. A wide interval spanning material disagreement means insufficient evidence.
- **Revision.** Record every failed comparison, alternative explanation, change made and remaining disagreement. Once a held-out event guides a revision, classify it as development evidence and obtain a new independent check.

The first three studies worth undertaking are a metered field-water replay against a controlled stage contrast, a paired air/core/inspection reconstruction around an existing cold-chain interruption, and a freight disruption linked to actual shipment volumes and local bids. Each adds a new type of evidence that county margins and annual national series cannot supply. Publish the raw discrepancies, including where the mechanism fails. Those results set the boundary for what a simulated tick can credibly represent.

## Adversarial economic experiments in 0.7.3

Run `npm run stress:economy`. Board research tasks 576–594 (even IDs) proposed challenges. The five linked local programs execute the engine. These are synthetic counterexamples and controls. Prices, quantities, terms and weather are inputs to the experiments. The thresholds are consequences of those inputs, not estimates for real businesses.

### Liquidity can fail before settlement fails

[Credit](../scripts/stress-credit.ts) runs a 12-firm chain and a ring. Each chain seller attempts a one-cent repayment and passes the rest forward to buy another seller's grain. At a 47-tick delay, seed 7347, the first buyer needs 1,000 cents. Starting with 999 stalls all 11 trades. Allowing one cent of bridge credit restores all 11. At 48 ticks even the funded chain loses its last trade when grain expires at tick 480. The delay sweep also changes the seed. These scenarios use one buyer and one seller per active book, with no competing priority. Compare the three financing conditions within each seed.

All twelve ring participants fail to repay while their proceeds are restricted. All recover after release. A buyer prefunds a sale, so the seller has no direct exposure to subsequent buyer failure. These experiments measure liquidity and failed repayment attempts. The engine does not model legal insolvency, creditor recoveries or default contagion through unsecured obligations. A separate audit mutation on Commons seed 42 showed that an impossible repayment could be hidden by a later draw. Reconciliation now checks cash after each posting.

### A trade print can be misleading

[Markets](../scripts/stress-market.ts) pairs 100 coordinated-trading runs with controls under seeds 0–99. Eight inflated grain trades per run at 5,000 cents changed reported trading activity. The regional reference with a 200-cent anchor, futures payouts, final cash and remaining unit lives matched controls. Gross sales are a poor proxy for value creation. Repeated splits can increase lot counts. In 25 fixed-reference outside round trips, the loss ranged from 2 to 600 cents. Other strategies and parameter combinations remain untested. Spot reconciliation checks the public tape against private fills, opening depth, pressure and published indices.

### Physical bottlenecks

[Scarcity](../scripts/stress-scarcity.ts) fixes orders and weather for a farm, mill and flour buyer. With 30 units of planting water, 74 grain units grew and eight flour units reached the buyer. With zero water and no rain, none arrived. Nine reserve units at the mill still yielded nothing. Ten restored delivery because the recipe consumes a whole batch. Reserve acquisition costs are excluded.

[Freight](../scripts/stress-supply.ts) compares two milk suppliers sharing one carrier. A two-tick closure permits ten units to sell. A third tick delays arrival until spoilage. With a 1,460-tick closure, increasing fuel from 35 to 36 litres permits a detour and recovers 2,530 cents of sales. Receipts now reconcile against the opening tariff and route cost even when both parties report the same incorrect amount.

### Loss already in progress

[Inventory cover](../scripts/stress-cover.ts) uses seed 98309 and a deliberately high insured value. Under [0.7.2](https://github.com/Melbourneandrew/agriculture-training/tree/60074d3), buying 40 units of milk for 11,880 cents after a visible outage earned 20,000 cents of compensation. Net cash exceeded the no-purchase control by 8,120 cents. Under 0.7.3 the same purchase earns zero compensation. When 15 of 40 units are sold and bought back during the outage, only the 25 continuously held units qualify.

The simulation now binds stock at the opening of the interruption. This preserves delayed temperature damage while excluding newly acquired stock. A claim-time inventory count would allow known losses to be purchased. Restricting compensation to the first tick would exclude legitimate cumulative exposure. An operator who predicts the outage before it begins can still benefit from an overvalued agreed amount. No universal cap on insured value is assumed.

## Industry check on the 0.7.3 economic changes

The [reviewed change](https://github.com/Melbourneandrew/agriculture-training/commit/f3e521a) strengthens three internal consistency checks. A corrupted test record passing an old check does not establish that a participant could generate that record through accepted orders. Keep the checks for the contracts they describe. The following US examples identify where other contracts would produce different legitimate outcomes.

### Cash and credit

[Sauk Valley Bank lists automatic advances by sweep](https://www.saukvalleybank.com/agricultural/lines-of-credit/) alongside manual draws on its agricultural operating line. Preserve the possibility of a payment exceeding opening cash when the bank has committed to cover the difference. Simulate that service with an authorized draw linked to the debit, a limit and an interest record. The current [posting check](../src/domain/finance.ts) correctly rejects an unfunded debit justified by a later unrelated loan. Rerun the one-cent shock with identical opening cash and either an unused line, a disabled sweep or an enabled sweep. Only an actual advance should change the cash ledger.

A delay in receiving already reserved cash is one kind of exposure. The [North Dakota agriculture department's grain presentation, slide 15](https://www.ndda.nd.gov/sites/www/files/documents/files/Town%20Hall%20Presentation_Grain.pdf#page=15) describes partial, capped recovery on valid unpaid credit-sale claims and proration when funds run short. Model that as an optional credit sale with a buyer payable, seller receivable and separate claim on a finite fund. Hold the delivery fixed and fail the buyer before maturity. A prefunded seller should still receive its payment. A credit seller may have a shortfall. Cap combined recoveries at the outstanding claim and distinguish a late payment from a declared insolvency.

### Market integrity and useful price signals

[CME's grain basis example](https://www.cmegroup.com/education/courses/introduction-to-agriculture/grains-oilseeds/learn-about-basis-grains) connects local cash prices to freight, storage, quality and local demand. [CME's wash-trade guidance](https://www.cmegroup.com/education/courses/market-regulation/wash-trades/definition-of-a-wash-trade) addresses intent and genuine exposure to competition or market risk on its exchanges. The synthetic physical resale scenario does not establish those legal facts. Keep unusually priced trades, repeated counterparties, inventory risk and profitable arbitrage possible. The [audit](../src/domain/spot-audit.ts) checks that printed volume has matching fills. It cannot establish an arm's-length price.

Independent fixing is a scenario choice. [USDA dairy reporting](https://www.ams.usda.gov/rules-regulations/mmr/dmr) uses selected manufacturers' sales data in federal milk price calculations. A separate experiment could publish a delayed benchmark drawn from eligible transactions, showing which submissions contributed. Hold local deliveries fixed and vary eligibility. Test that an excluded transfer can still affect its participants' balances without moving the published reference.

### Freight and scarcity

At the [October 2023 USDA milk pricing hearing, transcript PDF page 159](https://www.ams.usda.gov/sites/default/files/media/FMMOtranscript100523.pdf#page=159), testimony about DFA Mideast described per-load and pickup charges for thin routes alongside weight-based pricing. [USDA specialty crop truck rates](https://mymarketnews.ams.usda.gov/viewReport/2375) typically quote a single-destination load including brokerage and exclude extra multi-stop charges. Neither source calibrates the simulated milk route. Preserve the [opening tariff check](../src/domain/fleet-audit.ts) for a posted unit rate. For a negotiated load, verify the accepted quote plus separately evidenced stop fees or amendments. A detour may raise carrier cost while leaving the customer's bill unchanged.

The exact 35/36-litre and nine/ten-unit thresholds follow from specific route and batch rules. Before generalizing, replay identical orders with a relief vehicle or a partial milling batch and account for its added cost. A discrete loss disappearing under one alternative would identify a dependence on the assumed technology.
