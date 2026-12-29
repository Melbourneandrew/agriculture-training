---
type: design
title: "Design 1 · A process model for the agricultural economy"
status: draft
generated: {by: "process:codex"}
---
# Design 1 · A process model for the agricultural economy

A grower promises 460 tonnes of grain to a mill. A drought cuts the water left on the grower's permit. The grower can still meet the contract by protecting the right field at the right developmental stage. Whether it pays to do that depends on pump hours, the price of electricity, a second crop's response to stress, and what it costs to disappoint the mill. A trader with no land can earn a return by securing a backup delivery. A sensor company can earn one by revealing which field has enough water left to wait.

The central hypothesis of this design is that **the timing, location and condition of physical stocks explain enough business outcomes to justify simulating them explicitly**. Agriculture offers a particularly interesting test. Two firms with the same balance sheet, weather observations and input inventory can have very different prospects because one has water in the right soil layer, fruit at the wrong temperature or a herd at a different point in its production cycle.

Build a world whose businesses can make claims on future output, then let physical processes determine which claims can be honored. Every saleable lot has a history. Every delay has a location. Every intervention consumes capacity. The most important scientific test is whether the model predicts the direction and approximate magnitude of the response to a *changed decision*.

This is a proposed architecture. All case-study prices, coefficients, initial conditions and outcomes calculated below are synthetic. The cited field studies supply tests and model choices. Calling an instance a digital twin would require an identified facility, recurring observations, documented reconciliation and demonstrated predictive skill for its intended use. A synthetic district can be a worthwhile research environment long before it earns that designation.

## 1. The unit of simulation

Begin with a district whose farms share water delivery, power, processing and logistics. The solver tracks conserved quantities on a directed network. Fields transform water, light and inputs into biomass. Equipment turns fuel or electricity and labor time into completed operations. A grading line separates incoming produce into saleable and rejected lots. A truck occupies a route and holds cargo. A warehouse changes the temperature and condition of what it contains. A buyer accepts a specified quantity and grade at a particular time. Agents own, rent, finance or operate these assets.

A single farm can be simulated with one instance of each asset class. A district adds contention and consequences for third parties. An irrigation provider who sells more service than it can deliver creates delayed field operations. A processor that rejects a shipment frees a slot but may leave a truck occupied. A refrigeration company that powers several customers from the same feeder creates common exposure to failure. These links make the returns to spare capacity and diversification depend on actual bottlenecks.

### Keep state in native quantities

| Entity | Latent state | Observable evidence | Decisions with delayed effects |
| --- | --- | --- | --- |
| Field zone | Layer water, rooting depth, stage, canopy, biomass, nutrient pools, trafficability | Local probe, field walk, imagery, rainfall, harvest mass | Enter a field, irrigate, rent a pump, commit output, postpone harvest |
| Pump and source | Available volume, drawdown, flow curve, efficiency, queue, remaining authorization | Meter readings, tariff, discharge, alarm history, district notice | Bid for a slot, repair, shift load, release reserved capacity |
| Production cohort | Count, age distribution, productive condition, input stocks | Weighing, milk collection, feed deliveries, service reports | Order supply, book collection, lease cooling, alter sales commitments |
| Cooling room and product lot | Air and core temperatures, cumulative exposure, mass, class, occupancy | Air logger, intermittent core reading, power meter, inspection | Move, split, prioritize, lease backup, redirect a sale |
| Firm | Ownership, custody, obligations, receivables, cash, credit and collateral | Its own books, signed receipts, public quotes and counterparty disclosures | Contract, hedge, finance, settle, refuse, default |

The distinction between state and evidence is economically consequential. An air thermometer is cheap. Learning how warm a pallet's center has become may require a separate instrument or a model. A farmer can estimate remaining soil moisture from irrigation and weather without buying a probe. An agent should be able to earn the value of that estimate and bear the cost of getting it wrong.

Associate every scalar with units, spatial support, observation time, release time, origin and revision. A soil moisture fraction at 20 cm is a point measurement. A field mean over a metre of soil requires additional assumptions. A 100-tonne lot at one moisture basis has a different sale mass after drying. Store dry matter and water separately when that distinction affects a payout. Retain the contractual conversion basis at signing so a later catalog change cannot alter past settlements.

### A single owner for each physical balance

For conserved quantity k in asset i over interval h, use the accounting identity

    stock_i,k(t+h) = stock_i,k(t)
                     + received_i,k − sent_i,k
                     + generated_i,k − consumed_i,k.

Conversions have named sources and sinks. When water leaves a pump, the field may receive only part of it. The rest goes to explicitly modeled loss or return flows. The model cannot charge the grower for every litre and quietly credit every litre to the root zone. If it represents return water available downstream, that water reappears after travel and storage delay. Dissipation and export leave the modeled boundary. A balance residual is a defect, separate from an explicitly modeled loss.

Energy and mass require different books. Photosynthesis adds dry matter from atmospheric carbon and other inputs. A reduced model can represent this through an external assimilation flux and report that carbon exchange is approximate. It must not claim to close an elemental carbon balance from grain yield alone. Nitrogen removal through product sale needs composition, moisture and residue assumptions. When a coupling is unmeasured, publish its uncertainty or leave the corresponding performance metric unavailable.

A process receives scheduled work and environmental forcing. It returns proposed changes to its own stocks, resource requests, product lots and observable effects. The district grants constrained resources once. The process integrates again if the grant differs from the request. This prevents a common error in loose coupling where a crop model records a full watering, the pump bills half the requested volume and a third module reports the full shortage to the district.

## 2. Progressing the world

A uniform one-minute step across a decade of crop rotations would waste most of its work. Give each process a numerical resolution based on the shortest change that materially affects decisions. An outage can occur between two crop updates. A daily crop integrator can still receive the actual irrigation volume delivered before the failure.

Each authoritative tick advances the state conditional on the starting stocks, accepted actions and newly sampled disturbances. Draw correlated regional shocks once, then local residuals. Persist their realizations for replay. Conditional scenarios may fix selected shocks. The numerical step may subdivide a tick, but it may never move the public clock past the next decision boundary. Cash movements, physical stocks and measurements are the output. All illustrative comparisons below are analyst calculations outside the engine.

Use ordered event times for notices, contract boundaries, machinery movements, bids and receipts. Use short physical substeps for fast climate or temperature dynamics and a daily or stage-based model for field growth. Cache piecewise-constant forcing only when its aggregation preserves the modeled response. Averaging a hot afternoon and a cold night can erase a threshold-crossing event. Reprice the affected interval at a finer resolution when a fault, demand charge or binding temperature limit occurs.

At each common decision boundary take the following steps.

1. Close the preceding interval. Post measured deliveries and previously due payments, and release only information whose publication time has arrived.
2. Publish an immutable view to each authorized principal. Collect simultaneous choices using the same prior world revision. A late choice falls under a disclosed fallback such as continuing a previously accepted plan.
3. Validate title, credit and reservations. Clear shared capacity under the scenario rule. Commit allocations, deposits and accepted work together. Preserve the distinction between acceptance and physical completion.
4. Integrate forward to the next event. If a pump fails partway through an interval, stop there, record actual throughput, recompute feasible remaining work and continue. A contract signed hours earlier can now be at risk.
5. Derive measurement packets, quality inspections and settlement events. Schedule them at their reporting times. Persist inputs, model version, decisions, grants, numerical residuals and changes to ownership in the same revision history.

Break exact ties by explicit priority followed by a reproducible lottery where the market requires one. Network arrival order should confer an advantage only in a scenario that deliberately prices latency. Independent random streams keyed by scenario, asset, event type and physical time keep an extra sensor read from changing tomorrow's rain. A route delay caused by the agent's own congestion should still change delivery.

### Feedback between processes

Some quantities can be calculated in a single pass. Scheduled irrigation changes soil water and influences tomorrow's crop state. Other effects require a coupled solve within the same interval. A cold room's compressor demand depends on its heat load. Available grid power can reduce cooling, which changes temperatures and shifts subsequent demand. A deeply drawn well increases lift, so pumping one farm's order can change what a neighbor can afford.

Begin with resource allocation, recompute affected demands, and iterate until both resource residuals and changes in physical outputs meet published tolerances. Bound iteration count. On failure, reduce the time interval and repeat from the last consistent snapshot. If a solver still fails, mark that rollout technically invalid and preserve a diagnostic. Penalizing the agent's profit for a solver defect would teach it to avoid numerical problems and could hide a systematic failure precisely during severe weather. Publish invalid-run rates by shock type and policy.

## 3. An open-field model with a falsifiable response

### Measure the water before valuing it

The first kernel should answer a narrow question. Given a particular soil profile, season, crop stage and irrigation schedule, how much water is withdrawn, consumed by the crop, lost, retained and converted into harvestable output?

Use [FAO Irrigation and Drainage Paper 56, chapter 2](https://www.fao.org/4/x0490e/x0490e06.htm) for the reference evapotranspiration convention. Weather forcing includes radiation, humidity, temperature and wind. Store whether reference evapotranspiration was observed as a station product, calculated from complete meteorology or estimated with a reduced input method. Keep weather observations separate from any expectations participants form externally. A daily total calculated at midnight is unavailable to a morning decision.

In a simple root-zone model, available water capacity and the readily available part follow [FAO 56, chapter 8](https://www.fao.org/4/x0490e/x0490e0e.htm).

    TAW = 1,000 × (θFC − θWP) × Zr
    RAW = p × TAW

Here volumetric field capacity and wilting-point water content are fractions, effective root depth Zr is in metres, and the resulting capacities are in millimetres. If θFC is 0.30, θWP is 0.14 and Zr is 1 m, available capacity is 160 mm. With an illustrative depletion fraction p of 0.5 the readily available part is 80 mm. These are scenario parameters. They vary with soil, crop, demand and developmental stage.

Let D be depletion from field capacity. A reduced stress factor is one while D ≤ RAW and otherwise falls as (TAW − D)/(TAW − RAW), bounded to [0,1]. Handle a missing or zero rooted layer as a separate state. For D = 120 mm the example stress factor is 0.5. In a dual-coefficient formulation apply stress to the transpiring crop fraction, keeping evaporation from exposed soil separate. Estimate evaporation and transpiration jointly subject to available water. Never let a negative store disappear through silent clipping.

For each layer, update water by infiltrated precipitation and irrigation, incoming drainage and capillary flux, less evaporation, root uptake and outgoing drainage. Preserve runoff and interception before infiltration. If the root zone expands, the newly accessible water previously existed in deeper layers. Expanding the root zone by resetting the added layer to field capacity creates a profitable source of imaginary water. Where infiltration during storms determines runoff, resolve the storm or label runoff as an uncertain daily approximation.

### Convert transpiration to output

[FAO's AquaCrop calculation scheme](https://www.fao.org/aquacrop/overview/calculation-scheme/) supplies the useful causal sequence from canopy to transpiration to aboveground biomass to harvest index. A reduced version can advance canopy and stage with thermal time, estimate potential transpiration as a function of canopy and reference demand, apply the water constraint and accumulate dry matter. With biomass in dry kg/ha, an illustrative discretization is

    ΔB = WP* × Tr / ET₀
    Ydry = B × HI

WP* is a locally calibrated normalized productivity parameter in matching mass-per-area units. Tr and ET₀ use the same time interval and depth unit. Handle intervals with negligible demand explicitly. HI is the harvestable fraction of biomass. Adjustments to HI during sensitive stages warrant their own experimental evidence. If cumulative stress already reduces biomass, imposing a second arbitrary yield multiplier for the same stress can count the loss twice.

A cheap approximation can replace these equations with a stage-specific yield response curve for a single exercise. Label which solver produced the outcome. Never apply both the curve and the full growth model to the same harvested crop. For external comparisons, [AquaCrop-OSPy](https://github.com/aquacropos/aquacrop) is a useful independent implementation with published gaps, including fertility and salinity stress. Use [PCSE](https://pcse.readthedocs.io/en/latest/) or the [DSSAT Cropping System Model](https://github.com/DSSAT/dssat-csm-os) as alternative formulations where appropriate. Agreement with a second codebase primarily tests implementation and structural sensitivity.

The next investment should be guided by observed ranking errors. If policies systematically overvalue late irrigation, inspect stage development and harvest-index response. If a model fits yield but understates metered withdrawal, inspect application efficiency and root-zone storage. If field rankings switch only when heat coincides with flowering, improve within-day weather resolution before adding more crop species.

### Price pumping as physical work

For delivered pump volume V in m³, total dynamic head H in metres and wire-to-water efficiency η, a constant-head approximation gives

    electricity in kWh = ρ × g × V × H / (3,600,000 × η).

Use water density ρ in kg/m³ and gravitational acceleration g in m/s². [North Dakota State University's pump guide](https://www.ndsu.edu/agriculture/extension/publications/irrigation-water-pumps) describes static, friction, pressure and velocity contributions to head. At 40 m head and 70% efficiency, 1,000 m³ requires roughly 156 kWh using ρ = 1,000 and g = 9.81. At a fictional $0.15/kWh this costs about $23.36 before service fees, maintenance or demand charges. Application efficiency after pumping is a separate coefficient.

At district scale, add pump curves, operating hours, delivery calendars, minimum run times and shared electric limits. A right to 90,000 m³ has little value if the canal can supply it only after the crop's sensitive window. A scenario about groundwater depletion needs recharge, boundary conditions, transmissivity and well response. [USGS MODFLOW 6](https://pubs.usgs.gov/tm/06/a55/tm6a55.pdf) offers an independent reference for that work. Until those data exist, let a district agency publish an exogenous allocation. Its decisions test rationing without making claims about a specific aquifer.

## 4. Worked drought case · a 30% midseason cut

A grower has two 50 ha blocks and an initial 300,000 m³ authorization. The meter already shows 120,000 m³. The district reduces the **remaining** 180,000 m³ by 30%, leaving 126,000 m³ for the rest of the season. Reducing the original annual authorization by 30% would instead leave 90,000 m³. The effective date, volume basis and treatment of prior use belong in the notice. A natural-language announcement alone should never change the water ledger.

Assume the remaining window allows all authorized water to be pumped, each field can absorb up to 90,000 m³, and application efficiency is 80%. One millimetre on one hectare is 10 m³. Each field already has 56 mm of usable water from starting storage and later rain after other losses. Potential remaining crop demand is 200 mm. Rain is fixed in this calculation to make the accounting auditable. In the stochastic version, rain is revealed only as each tick unfolds.

For this worked example alone, replace the crop solver with an explicit remaining-stage approximation. For v cubic metres allocated to a block, calculate

    useful depth = min(200, 56 + 0.8 × v / 500)
    deficit fraction d = 1 − useful depth / 200
    A production = 500 × (1 − 0.95 × d_A) tonnes
    B production = 400 × (1 − 0.35 × d_B) tonnes.

These coefficients encode different stage sensitivities. A sells for $240/t and B for $210/t. The grower owes $60 per tonne of A below a delivery minimum of 460 t. Every tonne produced still earns its specified sale price. The pump operator charges an all-in variable rate of $0.04/m³. Prior expenditures, fixed costs and unchanged operating costs are omitted from every row. The result measures remaining contribution, so a business can show a positive value here and still lose money for the year.

| Remaining allocation in thousands of m³, A / B | A tonnes | B tonnes | Sale proceeds | Shortfall fee | Water cost | Contribution |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original 90 / 90 | 500.00 | 400.00 | $204,000.00 | $0 | $7,200 | $196,800.00 |
| Equal cut 63 / 63 | 397.40 | 369.76 | $173,025.60 | $3,756 | $5,040 | $164,229.60 |
| Protect A 90 / 36 | 500.00 | 339.52 | $191,299.20 | $0 | $5,040 | $186,259.20 |
| Protect B 36 / 90 | 294.80 | 400.00 | $154,752.00 | $9,912 | $5,040 | $139,800.00 |

Water conservation can be checked independently. In all cut cases 126,000 m³ leave the pump, 100,800 m³ reach the crop and 25,200 m³ follow the loss pathway. The two fields contribute a combined 56,000 m³ of other available water. Relative to 200,000 m³ of potential demand, the residual deficit is 43,200 m³. Changing its location raises the contribution of the A-first plan by **$22,029.60 over equal rationing**, although both spend the same cash for water.

The linear case has an analytic check for bidding agents. A cubic metre at the pump changes the deficit fraction by 0.000008 before saturation. A's incremental grain is worth $0.912/m³, plus $0.228 while a delivery fee is being avoided. B's increment is worth $0.2352/m³. After protecting A, the next additional cubic metre goes to B. The most the grower could pay for an extra transferable authorization is $0.1952/m³ after the separate pumping charge, assuming no other costs. At a higher ask, an optimal agent declines the purchase despite a visible water shortage.

The interesting research problem begins once these figures are uncertain. A's stage may be misclassified, rain may eliminate part of its deficit or a power constraint may prevent delivery. Give agents local observations, a chance to buy a field observation and a choice between firm and interruptible pumping. Compare the realized value of information against the value of *having time to act on it*. A probe reading delivered after the last canal slot can improve prediction yet add no business value.

A final variant divides the blocks between separate firms under nontransferable allocations. The physical upper bound remains informative, but the A-first plan is now infeasible. Permit transfers in another run, including transaction fees and a deadline. Then the difference from equal rationing measures potential joint surplus and the signed price determines who captures it. Counting the payment as an additional district benefit would double count an internal transfer.

## 5. From field to perishables

Harvest is a conversion event. It creates a traceable lot with a quantity, moisture basis, harvest time, latent quality distribution and custody. A seller can retain title while a carrier takes possession. Splitting a lot divides its mass and preserves its prior temperature and age history. Combining lots preserves the contributing histories when grade depends on the weakest component. Averaging a damaged pallet into a cool lot should never erase its history.

[GS1 EPCIS 2.0](https://ref.gs1.org/standards/epcis/2.0.1/) provides useful vocabulary for events involving aggregation, transformation, quantities and sensor observations. Use stable internal identities and units first. An export adapter can later expose the event subset a trading partner is entitled to see. A missing logger interval should remain missing. It may reduce the buyer's confidence or activate a contractual inspection clause.

### Track temperature and commercial condition separately

A thermostat target is a command. Room air is an environmental state. Product temperature is a slower state that can vary across a load. [A full-scale citrus transport study](https://www.sciencedirect.com/science/article/pii/S095671352400389X) placed 108 sensors in a shipment to map that variation. Its measurements support separating the processes. The parameters for a different product and packaging still require measurement.

A first-order model for a pallet during a period of constant surrounding air is

    T(t+h) = Tair + (T(t) − Tair) × 2^(−h/H).

H is the number of hours for the temperature difference to halve. Estimate it by product, packaging, stacking, airflow and position in the load. Heating and cooling may need different coefficients. Treat highly heterogeneous rooms as several zones. A later thermal model can balance heat ingress, compressor capacity, door openings, product loading and thermal mass. In a capacity-constrained room, replacing the air temperature with the thermostat target would make cooling any quantity instantaneous and nearly free.

A separate empirical index converts product temperature to accumulated commercial age. Following the general temperature-sensitivity concept illustrated in [FAO's cold-chain report, Table 1](https://www.fao.org/4/i2519e/i2519e.pdf#page=11), define equivalent hours at reference temperature Tref as

    elapsed equivalent hours = integral Q10^((T(s) − Tref)/10) ds.

A constant Q10 is a local approximation. The FAO example varies the factor across temperature ranges. Some commodities are chilling-sensitive. Others change physiological state after harvest. A fitted temperature curve can miss moisture loss, bruising and prior condition. Evaluate grade against actual inspections. No commercial age calculation here determines food safety, permits sale of a restricted product or replaces applicable handling requirements. If a scenario includes independently specified restrictions, enforce them before any price optimization.

## 6. Worked cold-chain case · 48 hours without cooling

A warehouse contains 7,000 kg of older fruit with 100 equivalent hours of remaining commercial life and 5,000 kg of newer fruit with 200 hours. Both start at 2°C. During a 48-hour outage the surrounding air is approximated as a constant 22°C. Product temperature changes with a six-hour half-time. A single alternative refrigerated trailer can take up to 7,000 kg at hour 12 for $2,400. Its air is 2°C, and transferred cargo cools from its actual temperature at loading. The original room remains down for the full 48 hours.

The fictional buyer settles at hour 48 based solely on the remaining commercial index. At least 24 equivalent hours earns $1.80/kg. Positive remaining life below 24 earns $0.45/kg from a secondary outlet. A nonpositive index incurs disposal cost of $0.12/kg. Assume suitable buyers are available and all independent restrictions are satisfied for any accepted product. The simplified settlement deliberately isolates the quality mechanism. A fuller scenario must also enforce delivery temperature, inspection, custody, eligibility and route time.

Use Tref = 2°C and approximate the exposure integral by evaluating the exact temperature at the midpoint of each of 48 one-hour intervals. For cargo transferred at hour 12, start the second temperature curve from 17°C. The product finishes near 2.23°C with rescue or 21.92°C without. Cooling it back down does not reverse the earlier quality loss.

| Assumed Q10 | Equivalent hours, uninterrupted | Outage, no transfer | Outage, transfer at hour 12 |
| ---: | ---: | ---: | ---: |
| 2.0 | 48.00 | 156.79 | 71.48 |
| 2.5 | 48.00 | 233.05 | 83.30 |

Now calculate unit prices from residual life and deduct the transfer fee where applicable.

| Choice | Contribution if Q10 = 2.0 | Contribution if Q10 = 2.5 |
| --- | ---: | ---: |
| Counterfactual uninterrupted cooling | $21,600 | $21,600 |
| Outage, no transfer | $8,160 | −$1,440 |
| Transfer all 7,000 older kg | $19,200 | $150 |
| Transfer 5,000 newer and 2,000 older kg | $9,600 | $6,900 |

At Q10 = 2.0 the newer lot survives the outage with roughly 43 hours remaining. Salvaging the older lot earns the full grade on both lots and improves contribution by **$11,040** versus inaction. At Q10 = 2.5 both unrescued lots expire. The rescued older lot has only 16.70 hours left. Moving the newer lot plus 2,000 older kg returns $9,000 + $900 − $600 − $2,400 = **$6,900**. An oldest-first rule sacrifices $6,750 relative to this choice.

This reversal gives a precise sensor benchmark. Let p be the probability assigned to the less temperature-sensitive regime. An expected-value manager prefers the all-older rescue when 9,600p exceeds 6,750(1 − p), or p exceeds about 41.3%. With equal prior probabilities, the better fixed action earns $9,675 in expectation. Perfect advance identification of the regime earns $13,050. The value of learning the regime before loading is at most $3,375 under these assumptions. An air thermometer alone observes the same trajectory in both regimes. A claim that it identifies the quality-response coefficient would be evidence of a leak in the simulator.

Vary the half-time, loading time, grade threshold, size of the replacement trailer and uncertainty in the repair estimate. Recompute with shorter time steps near grade boundaries. A few minutes of discrepancy can change a payout abruptly. Preserve the discrete contract. Check that a sale price changes only when actual inspection results cross the specified grade boundary.

## 7. How other businesses fit

An extensible economy can reuse the ownership, work, observation, conversion and settlement machinery across many industries. Each industry must furnish its own response functions and observations. Give each added sector one experiment that can disqualify it from the claimed level of realism.

| Sector | Minimum process to model | Decisions the process makes meaningful | First reason to reject the model |
| --- | --- | --- | --- |
| Orchard or vineyard | Persistent age, productive capacity, seasonal stage, alternate-year effects and establishment costs | Lease a mature block, replant, reserve harvest labor, choose a buyer by grade | A newly established block instantly earns the same yield as a mature one, or the model cannot recover measured multi-year production patterns |
| Greenhouse | Coupled air, heat, humidity, light, energy and crop response | Shift loads around a tariff, hedge energy, schedule harvest, rent backup supply | Simulated indoor conditions follow requested settings even when delivered equipment power saturates |
| Dairy or mixed farm | Cohort counts, aggregate production curves, feed stocks, seasonal forage supply, collection and cooling | Contract feed, reserve transport, decide how much forage to grow, diversify collection routes | Production remains unchanged after a persistent input shortage, or annual input and output balances fail |
| Aquaculture | Cohort biomass, aggregate growth and resource use, site capacity, harvest size distribution | Secure supply, finance working inventory, stage harvests, coordinate chilled transport | Estimated grade distribution bears little relationship to independent weighings or output exceeds site capacity |
| Grain handling | Moisture, dry tonnes, dryer throughput, energy, storage occupancy and grade | Buy wet grain, reserve drying slots, price storage and choose settlement basis | A drying cycle creates dry matter or an overbooked dryer processes every delivery on time |

For a greenhouse, calibrate requested versus realized controls using the [second Wageningen Autonomous Greenhouse Challenge data](https://research.wur.nl/en/datasets/autonomous-greenhouse-challenge-second-edition-2019/). Compare a dedicated model such as [GreenLight-Gym](https://arxiv.org/abs/2410.05336) on climate and economics separately. For mixed operations, the [USDA Integrated Farm System Model](https://www.ars.usda.gov/research/software/download/?softwareid=5) provides a whole-farm check over multiple weather years. For aquaculture the [FEEDNETICS evaluation](https://www.mdpi.com/2077-1312/11/3/472) illustrates the importance of species-specific validation. These references supply distinct checks. None justifies transferring a field-crop coefficient to another sector.

A practical expansion rule is to add one new source of value and one shared bottleneck at a time. A dairy introduces frequent output and collection deadlines, while sharing the district's electricity and freight. A greenhouse adds electricity flexibility and weather-protected production, while competing for the same backup generator. An orchard adds long-lived capital and delayed maturity. Test whether the incumbent agent still understands inventory and credit before measuring its expertise in the new production system.

## 8. Turning physical outcomes into an economy

Each successful conversion creates physical entries and an associated financial event where relevant. Delivery against a forward contract removes the accepted lot from inventory and creates a receivable. Payment later converts the receivable to cash. A deposit is a balance-sheet movement until earned or forfeited. Borrowing raises cash and liabilities together. A farmer may produce a profitable crop and default before collection. Working capital, product quality and counterparty timing should interact through enforceable records.

Give assets distinct ownership, custody, operating authority, liens and reservation calendars. Reject double pledges and duplicate shipments. When a field owner instructs a custom operator to irrigate, reserve only the permitted volume and service slot. Settle from actual delivery plus agreed reservation terms. A breakdown can lead to a refund, partial payment or damages, depending on the contract. Record counterparties to every internal transfer. District-wide economic output excludes those transfers while firm-level returns retain them.

Use external demand schedules and input suppliers with explicit capacity, timing and price assumptions as boundary conditions. A price-taking district is adequate for testing irrigation. A large district producing most of a regional perishable crop may depress local prices during a glut. In that case clear demand by grade and destination and charge for real transport. Calibrate outside quotes independently of the physical yield equations. Otherwise an artificial price response can conceal a bad production model.

Report operating cash flow, change in net worth and full economic cost separately. Family labor, owned land and machinery still have opportunity costs even when no invoice is issued. [USDA ERS commodity costs and returns](https://www.ers.usda.gov/data-products/commodity-costs-and-returns) offer useful regional accounting categories. Matching a regional gross margin leaves many possible combinations of yield, price, logistics and debt. Use invoices, meters and independent physical outcomes wherever those components drive the decisions being tested.

There is no terminal appraisal. A snapshot carries standing crops, unpaid forward sales, stored products, liens, debt maturities, deferred maintenance and pending receipts across the next tick. Resuming after a pause must produce the same subsequent balances as continuous operation. Publish raw depletion, energy use, waste and completed service events with their units and provenance. A researcher can derive a particular valuation offline. It never changes title, cash, grade or the passage of time.

## 9. How to falsify this design

Apply the [Agricultural Model Intercomparison and Improvement Project protocols](https://agmip.org/protocols-2/) as a model for common inputs, documented calibration and blind comparisons. Freeze a version of the weather, soil, prices, intervention log, units and evaluation rules before fitting. Separate development experiments from held-out field trials. Time-stamp every observation as it became available.

**First, challenge the process.** Use the [USDA Colorado maize dataset](https://doi.org/10.15482/USDA.ADC/1439968) and [experimental methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC6231082/). Twelve irrigation regimes across four blocks and two years permit treatment contrasts by stage. Fit development timing and water storage on selected 2012 treatments, then freeze parameters before predicting 2013. Check independent observations of canopy, soil water, biomass and dry yield by block. Derived evapotranspiration shares measurement errors with its water balance. Treat those residuals jointly.

The [reported late-vegetative treatment response](https://www.ars.usda.gov/research/publications/publication/?seqNo115=347791) is decisive. Some treatment patterns conserved about 15–17% of crop water use with similar yield, while stress in grain filling was more damaging. If the model gets that ordering backwards, withhold any claim about timing optimization. Two seasons cannot validate a continental drought response. [A 23-model maize comparison across four sites](https://www.giss.nasa.gov/pubs/abs/ba05400t.html) illustrates why model disagreement belongs in the result.

**Then challenge the sensor and actuator models.** For cold storage, estimate thermal response from separate air and core traces, keep entire shipments out of training and infer grade decay from independently inspected lots. An excellent temperature fit cannot identify the quality curve. Estimate joint uncertainty and count policy reversals across plausible parameter sets. The rescue example supplies an explicit reversal that the evaluation should detect.

**Finally, challenge the economic mechanism.** Hold operating instructions fixed across matched shocks and compare metered dispatch, issued invoices, payment delays, capacity queues and actual deliveries with historical records. Withhold whole site-years and trading corridors. Check whether a second implementation produces the same clearing prices and balances for identical offers. Isolate the change in observed cash and quantity caused by an allocation cut or a refrigeration failure. The [benchmark review](../models.md) lists existing research environments for comparison. Any task an outside researcher constructs remains independent of these transitions.

## 10. A feasible implementation boundary

Keep numerical transitions deterministic and expressed in strict TypeScript where speed and fidelity permit. Use [Effect's typed success, error and requirement channels](https://effect.website/docs/v4/getting-started/the-effect-type) and [services](https://effect.website/docs/v4/requirements-management/services) at boundaries for clocks, forcing data, authorization, persistence and diagnostics. A rejected business order is a normal recorded outcome. A violated conservation identity is a simulator fault. A transient storage problem requires idempotent recovery. Treating those outcomes alike would corrupt experiments.

Use one SQLite-backed Durable Object per small district as the authoritative writer. Inside a [storage transaction](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) commit validated commands, grants, stock changes, journal entries, future events and a revision hash. Cache prior results by actor and request ID. Reject reuse of a key with a different payload. [Alarms can execute more than once](https://developers.cloudflare.com/durable-objects/api/alarms/), so check the expected revision and due boundary before advancing. A replay uses the recorded command order and forcing versions. A counterfactual creates a new branch from a checkpoint with explicitly changed inputs.

Use [MCP tools with input and output schemas](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) to expose observations, quotes, orders, cancellation and receipts to language agents. Give training clients a compact batch interface to the same authorized transitions. Neither path can read hidden state, future forcing or evaluator labels. Simulation time belongs to the world. A thousand requests for quotes cannot advance the season. Participants may model the future externally from authorized histories.

Capacity planning matters early. At 1,000 zones, 365 days and 96 quarter-hour intervals, blindly recording 256 bytes per interval consumes about 8.97 GB annually before indexes or logs. [Cloudflare's Durable Object limits](https://developers.cloudflare.com/durable-objects/platform/limits/) list 10 GB per SQLite-backed object on the paid plan and a default 30 seconds of CPU per invocation. [Worker isolates have a 128 MB memory limit](https://developers.cloudflare.com/workers/platform/limits/). Keep hot state and short event windows locally, compact committed historical segments into immutable storage and verify checksums before pruning. Run long ensembles and external scientific solvers offline, then compare traces against the hosted model. Measure computation and storage per simulated hectare-year, per cold-room hour and per agent decision before scaling.

The chief liability is false precision. A full process model can combine dozens of weakly identified coefficients into a confident price for an extra litre of water. Each added process must justify itself by improving a held-out decision, explaining a measured failure or changing a material risk estimate. Retire expensive detail that does none of these. Keep the physical balances, actuator delays and lot histories even in an accelerated version. Those are the parts that make a business promise testable.
