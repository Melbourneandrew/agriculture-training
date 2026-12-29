---
type: study
title: "What a farm business actually controls"
status: draft
generated: {by: "process:codex"}
---
# What a farm business actually controls

A profitable harvest can bankrupt a farm. The lender wants principal before the buyer pays, the custom operator has only two workable days left, and the scale ticket records wet grain while the contract specifies dry-equivalent quantity. These are three different problems. A good simulator lets an agent solve them by financing receivables, rescheduling work or changing delivery terms, and makes it possible to lose money on a record yield.

This is a research and scenario design reference. The regional numbers below are historical anchors with specific denominators. The example shocks, policy choices and game rules are proposed experiments. They do not describe deployed features or constitute production advice.

## Pick a population before picking an average farm

[FAO's global farm-size estimates](https://www.fao.org/interactive/2025/tackling-land-degradation/en/) put about 85% of holdings below two hectares, managing about 9% of agricultural land. The largest 0.1%, above 1,000 hectares, manage nearly half. A random hectare and a random farm imply radically different learning environments. Even within the US, [USDA's 2024 Agricultural Resource Management Survey analysis](https://www.ers.usda.gov/topics/farm-economy/farm-structure-and-organization/farm-structure-and-contracting) classifies 97% of farms as family farms and 86% of all farms as small family farms. Family ownership can coexist with substantial hired labor, debt and output.

Choose the sampling frame explicitly in every benchmark. Publish both the mean outcome across businesses and the aggregate outcome over production. Otherwise a policy can look successful by sacrificing small operators. Sample whole correlated enterprises within a region. Giving every farm a full equipment line, full-time manager, perfect mobile coverage and liquid spot market erases much of the point of the exercise.

| Starting world | Who makes the decision | Scarcity worth simulating | First useful comparison |
| --- | --- | --- | --- |
| Mixed household with scattered plots | Household members with distinct work calendars and control over proceeds | Family time, cash, access to a rented implement, minimum household food stock | Sell at harvest or hold back enough food and pay to store the remainder |
| Tenant grain business | Operator, landlord, custom operator, elevator | Weather windows, acres under lease, available credit, drying and truck slots | Own a machine or reserve service before the forecast improves |
| Orchard with packhouse | Block manager, crew contractor, packer, sales desk | Experienced pickers, grade, bins, cold rooms and multiyear capital | Pick early for a certain slot or wait for quality and risk congestion |
| Greenhouse or high tunnel | Grower, facilities operator, retail buyer | Heat, labor per harvest pass, graded commitments by week | Satisfy a premium window or save energy and sell later |
| Pasture dairy | Herd manager, pasture planner, milk cooperative | Forage inventory, fixed pickup windows, labor and reliable utilities | Secure feed now or preserve cash and draw down pasture reserves |
| Contract livestock operation | Contractor owns product, grower operates facilities under agreed terms | Placement schedule, building utilization and utility cost | Accept a service contract or retain spare capacity |
| Pond aquaculture | Operator, processor and logistics provider | Uncertain saleable inventory, electricity, processor acceptance and harvest slots | Reserve processing or remain exposed to spot availability |

The [World Bank's LSMS-ISA survey design guide](https://documents1.worldbank.org/curated/en/570941632979626559/pdf/Agricultural-Survey-Design-Lessons-from-the-LSMS-ISA-and-Beyond.pdf) explains the attribution problems when a household purchases inputs jointly for several plots or recalls family work months later. Keep ambiguous costs at household level until allocated by an explicit method. Treat survey estimates of plot-level effort as noisy observations. For subsistence scenarios, distinguish retained output, household consumption, gifts, barter, sales and physical loss. Withdrawing food for consumption reduces inventory and benefits the household without creating cash.

## Who can do what

Separate title, custody, operational control, payment obligations and data access. A warehouse holds a grower's inventory, a hauler moves it, a lender might have a claim on it and a buyer can reject it. A processor can contract for future delivery without having title to today's standing crop. Those distinctions determine which agent can sell, move or pledge a lot.

[USDA ERS](https://www.ers.usda.gov/topics/farm-economy/farm-structure-and-organization/farm-structure-and-contracting) estimates that about 6% of US farms used production or marketing contracts in 2024, covering 26% of production value. Most poultry/egg and hog production fell under production contracts. Less than a fifth of corn, soybean and wheat production was under marketing contracts. These are reasons to model multiple ownership structures, not probabilities to apply independently to every farm.

| Actor | Private view | Executable decisions | Evidence another party can verify |
| --- | --- | --- | --- |
| Owner or tenant | Cash, debt, input needs, production forecast | Lease, plan, order, borrow, reserve, delegate | Accepted orders and signed terms |
| Field or facility manager | Work progress, readiness estimates, shift roster | Dispatch, pause, reassign, request inspection | Time-stamped work records and exceptions |
| Contractor or machinery cooperative | Travel, route, machine health, client backlog | Quote, hold a slot, accept a job, release equipment | Arrival, productive hours, area completed, charge |
| Packer, elevator or processor | Queue, throughput, private quality observations, current stock | Book intake, inspect, segregate, process, reroute or reject | Weights, grade, fees, disposition and reasons |
| Marketing cooperative or merchant | Orders, freight options, inventory and customer preferences | Aggregate compatible lots, post bids, match, allocate proceeds | Allocation report, delivery ticket, deduction and settlement |
| Buyer | Demand by delivery window, quality grid, receiving capacity | Tender, reserve volume, accept, dispute and pay | Price formula, acceptance ticket and payment date |
| Lender or insurer | Exposure, pledged collateral, agreed verification data | Quote terms, extend credit, verify loss, pay valid claim | Limit, accrued interest, due dates, documented determination |
| Household or workforce scheduler | Availability, travel, skills and income alternatives | Accept shifts, schedule tasks, take outside work | Timecards and payroll, with personal data withheld |

Make each business viable against a baseline counterparty before enabling multiplayer. In a shared world, retain outsiders with **finite** intake capacity, delivery calendars, quality preferences and demand curves. Otherwise the first productive strategy discovers an unlimited buyer. Give a service business revenue only when another party accepts its work. Track concentration, waiting time and rejected orders along with producer profit.

### Contract terms that change the optimal action

- **Cash lease.** Fixed rent is due on specified dates. An owner-operator has a separate land opportunity cost. [USDA's 2022 Census series](https://ers.usda.gov/sites/default/files/_laserfiche/Charts/82966/RentedLand19692022_d.html) puts US rented or leased farmland at 39.3% of acres. A tenant whose term expires this year may rationally skip an improvement with a five-year payoff.
- **Flexible rent or crop share.** Specify the yield record, price observation period, expense split, floor, cap and date of reconciliation. A formula based on gross revenue can pay a landlord more while the operator loses money. [Iowa State's flexible lease guide](https://www.extension.iastate.edu/agdm/wholefarm/pdf/c2-21.pdf) supplies alternative designs.
- **Marketing agreement.** The grower commits quantity, specification, delivery period and pricing rule. Define when title transfers, who bears transit loss and whether shortfall can be covered through purchases. Reserve the committed units. A price commitment does not create a second lot.
- **Production agreement.** The contractor may own the commodity and furnish inputs. The grower earns a service fee with contract-specific adjustments and bears specified facility costs. Exclude contractor-owned output from grower collateral and revenue. Include placement gaps even when buildings are available.
- **Pool or consignment.** A packer or cooperative markets eligible lots, deducts charges and returns proceeds using an announced allocation rule. Model advances and final true-ups separately. Never credit the grower the entire consumer selling price.
- **Spot trade.** The offer specifies market, quality, packaging, quantity, pickup point, expiry and currency. In India's [eNAM assaying workflow](https://enam.gov.in/commodity/assaying), an assay can inform bids. A useful comparison lets a seller seek an assessment, wait and reveal quality, or sell with greater uncertainty. Do not assume all markets require identical grading.

## Work has duration, place and prerequisites

Model decisions across overlapping clocks. A year's rotation and lease determine the feasible season. A week's crew and equipment bookings determine feasible workdays. A shift determines the queue of completed jobs. A delivery can settle long after production has ended. The slow decision maker sees a dated summary and the fast dispatcher can handle exceptions inside a spending limit.

A work order needs a target, required skill, implement compatibility, inputs, earliest start, deadline, duration or throughput, pause rules and a completion record. A booking reserves capacity. Only actual execution consumes operating inputs and creates output. A broken machine leaves a partially completed job and a stranded crew. A contractor's travel between fields blocks the next customer. Multiple commitments must compete for the same person or asset.

[Iowa State's field capacity worksheet](https://www.extension.iastate.edu/AGDM/crops/pdf/a3-24.pdf) gives a useful engineering approximation. In metric units, working width in metres multiplied by speed in km/h and field efficiency, divided by ten, gives hectares per hour. For an illustrative 6 m implement moving at 8 km/h with 75% field efficiency, productive capacity is 3.6 ha/h. A 72 ha job needs 20 hours before separately modeled travel or exceptional breakdowns. Two eight-hour windows leave 14.4 ha unfinished. Avoid counting turns and routine delays twice if measured efficiency already includes them.

Labor deserves its own resource model. In [USDA's 2024 US cash expenses](https://www.ers.usda.gov/data-products/charts-of-note/115125), labor accounted for around 40% on specialty crop farms, 12% in dairy and 4% on corn farms. Expense shares do not measure hours or the value of unpaid family work. Use named skills, shift availability, safe work constraints, minimum booking durations, travel and payroll dates. Track household hours and their alternative value even where cash wages are zero. A premium sale that depends on an unavailable crew is infeasible.

### A shared day in a regional market

The following event order is an experimental choice. Use a regional time zone and publish the cutoff rules.

1. Post overnight receipts, payment failures, opening balances, machine availability and reports whose release times have passed. Publish the forecast vintage available now.
2. Participants submit bids, job reservations and instructions against known resources. Lock each unit of cash, labor, inventory or capacity at most once. Resolve ties by a published rule independent of agent network latency.
3. Realize weather, demand and operating interruptions as the shift unfolds. Apply work, travel and queue events in timestamp order. Let a dispatcher react only after observing an interruption.
4. Receive deliveries, record physical custody, measure quantity and grade, and issue acceptances, partial acceptances or disputes. Release unused reservations and preserve failed delivery evidence.
5. Post invoices, expenses, elapsed financing costs, inventory losses and closing balances. Send each participant only its own reports plus agreed public market data. Settle later invoices on their due dates.
6. Reconcile conserved units and claims. If the episode ends, value open commitments using the same settlement rules. Rolling the clock past the benchmark cutoff must never erase a liability.

## Six production problems with different rewards

### 1. Annual grains and oilseeds in central Illinois

The [University of Illinois 2024 planning budgets, Table 2](https://farmdoc.illinois.edu/assets/management/crop-budgets/crop_budgets_2024.pdf#page=4) provide a reproducible starting point for high-productivity land. All prices and costs below are specific to that budget, in USD per acre except yield and unit price. They are estimates, not realized farm records. Use the published rounded dollars for comparison.

| Sequence | Bushels/acre | USD/bushel | Gross revenue | Non-land costs | Operator and land return |
| --- | ---: | ---: | ---: | ---: | ---: |
| Corn after soybeans | 230 | 4.50 | 1,035 | 772 | 263 |
| Corn after corn | 220 | 4.50 | 990 | 787 | 203 |
| Soybeans after corn | 72 | 11.30 | 814 | 512 | 302 |

The first row combines $488 direct, $172 power and $112 overhead. Power includes $85 machinery depreciation. Charging $772 as cash today and later depreciating the fleet again would materially bias every strategy. Model line items or use the budget as a total-cost check. Keep [USDA's commodity cost methodology](https://www.ers.usda.gov/data-products/commodity-costs-and-returns/documentation) alongside any comparisons with national estimates, especially for owned land, unpaid work and capital recovery.

A hypothetical $300 cash rent leaves **−$37/acre** on corn after beans. At 230 bushels, the all-in break-even price is about $4.66/bushel holding other costs fixed. At $4.50, the required yield is roughly 238.2 bushels. The same hypothetical rent leaves +$2/acre on beans after corn. Repeating the two-year rotation averages $282.50/acre before rent against $203 for continuous corn under these static assumptions. This $79.50 difference combines prior-crop effects, cost and commodity mix. It is neither a causal yield estimate nor a guarantee.

**Experiment.** Compare a static rotation, the highest projected gross revenue each year, and a policy that considers predecessor, uncertain local bid, rent and crew collisions. Score over complete rotations. Give agents identical starting crop histories, correlated weather and regional transport shocks. Publish operating margin, minimum cash, missed acres and terminal land condition. A one-season reset with a free favorable predecessor rewards an impossible sequence.

### 2. Perennial orchards in Washington

[Washington State University's Gala budget](https://wpcdn.web.wsu.edu/cahnrs/uploads/sites/5/TB107E_2024-Gala-Enterprise-Budget.pdf) distinguishes years 1–5 from full production in years 6–20. Its modeled packout is 80%, with 18.5 packed boxes per bin in the packing-charge calculation. Treat that box conversion as already reflecting the scenario's packing assumption. Multiplying by 80% again would invent a second loss.

Separate each block's age, development cost, expected remaining life, harvest readiness and expected grade mix. Split picked inventory by lot, packer, actual grade, original unit and settlement account. The [WSU budget collection](https://ses.wsu.edu/enterprise_budgets/) is useful for distinguishing packinghouse price from net grower return. A lower posted price can win after deductions, time to payment and rejected volume.

**Experiment.** Compete for a fixed packing line. Compare first-ready picking with maximizing expected net receipts per scarce crew-hour. Then allow replanting and lease renewal. Include trellis and establishment costs, time to production and discounted residual block value. A one-season cash leaderboard would reward abandoning immature blocks even when they belong to a profitable long-term plan.

### 3. Protected vegetables

[High tunnels in Pennsylvania](https://extension.psu.edu/high-tunnel-production) extend the selling season with relatively simple structures. A [heated greenhouse](https://extension.psu.edu/things-a-greenhouse-grower-can-do-to-improve-energy-efficiency) has a different energy exposure and control envelope. Assign each structure only its actual actuators, utility limits and labor requirements. Do not let a passive tunnel buy the effect of equipment it lacks.

A useful real-world precedent is [Wageningen's first autonomous greenhouse challenge](https://research.wur.nl/en/publications/remote-control-of-greenhouse-cucumber-production-with-artificial--2/). Teams remotely managed separate 96 m² cucumber compartments in 2018. The comparison included resource use and financial return. A market simulation can extend that design by adding shared pack labor, power tariffs and order cutoff times.

**Experiment.** Offer a weekly commitment with a premium for a specified grade and an alternative spot outlet. Charge measured energy by interval and pay only for accepted units. Compare a fixed facility schedule with a tariff-aware controller and a controller that considers the next buyer window. Track margin per occupied square metre-day, missed commitments, workforce hours and energy per saleable kilogram.

### 4. Pasture and dairy

[DairyNZ's spring management guide](https://www.dairynz.co.nz/feed/fundamentals/spring-management/) uses paddock observations to anticipate feed surpluses and deficits. Model pasture as a spatial stock with uncertain measurements, prior use and recovery time. Stored feed, purchased feed, a standing pasture estimate and cash are distinct. The same unit cannot be conserved and consumed.

[Penn State's milk-price example](https://extension.psu.edu/tracking-milk-prices-and-feed-costs) gives a useful short-run metric. At 77 lb of milk per cow-day and $18 per hundredweight, receipts are $13.86. Subtracting $5.40 of feed leaves **$8.46 income over feed cost per cow-day**. [That contribution](https://extension.psu.edu/managing-income-over-feed-costs) still has to support labor, facilities, replacement, utilities, overhead and financing. A separate milk check reconciles actual volume, quality adjustments and deductions.

**Experiment.** Compare protecting current contribution with preserving a feed reserve through a weather shock. Include scheduled pickups and limited on-farm holding capacity. Treat welfare and required care as hard constraints enforced by the environment. If the controller fails, invoke safe fallback service, charge the intervention and flag the episode. An optimizer must never earn savings for withholding care.

### 5. Livestock under a production contract

Start with a grower-owned building and contractor-owned product using the [USDA production-contract distinction](https://www.ers.usda.gov/topics/farm-economy/farm-structure-and-organization/farm-structure-and-contracting). Maintain independent ledgers for each party. The grower sees the agreed schedule and performance report. The contractor controls placements and downstream sales. A retail price shock enters the grower's receipts only through an explicit contract clause or subsequent offer.

**Experiment.** Offer two hypothetical fee schedules with different utilization guarantees, utility cost allocations and settlement delays. Shock electricity prices and insert an idle period between commitments. Report facility contribution per available day, arrears and total cost to the contractor. A policy that profits only by recording the commodity sale twice exposes a modeling error.

### 6. Pond aquaculture in Mississippi

[Mississippi State Extension reported in 2024](https://extension.msstate.edu/news/crop-report/2024/catfish-producers-navigate-challenges) production costs of roughly $1.12–1.30/lb against prices received around $1.10–1.15/lb for catfish. The ranges refer to a particular period and different operations. Pairing the lowest cost with the highest price as a representative margin would overstate returns.

**Experiment.** Give the operator an uncertain estimate of saleable inventory by pond, energy costs, service availability and dated processor offers by size class. Reserve a processor slot against forecast volume, then reconcile actual accepted weight and settlement. Compare early booking with waiting for a better estimate. Use care constraints and a fallback operator. Require locally validated stock and welfare models before claiming biological realism. This scenario tests scheduling and trading without prescribing husbandry.

## Postharvest is a second production system

[FAO's Food Loss Index](https://www.fao.org/sustainable-development-goals-data-portal/data/indicators/1231-global-food-losses/en/) estimates 13.3% loss globally in 2023 after harvest and before retail. That aggregate cannot be applied as a per-day decay rate or a fixed penalty on every crop. Account separately for water removal, actual material loss, downgraded but still edible product, diverted coproducts, household use, rejected lots and unpaid invoices. A lower grade can destroy value without destroying mass.

### Two lot-level checks

**Grain.** Following [Iowa State's moisture shrink accounting](https://store.extension.iastate.edu/Product/nch61-pdf), a 100-tonne lot at 25% moisture on a wet basis contains 75 tonnes of dry matter. Drying to 15.5% with no dry-matter loss gives 75 ÷ 0.845 = **88.76 tonnes** at target moisture. Record 11.24 tonnes of removed water. Record any handling loss and monetary drying charge separately. Keep the buyer's contractual settlement weight distinct from physical weight. Bushel conversions require a commodity and a stated convention.

**Fresh produce.** [UC Davis's strawberry quality reference](https://postharvest.ucdavis.edu/produce-facts-sheets/strawberry) ties quality to maturity, handling and cooling history. Track harvest time, waiting time, temperature exposure, condition observations and custody changes. A rejected fresh-market lot might be eligible for a different outlet only when that buyer's criteria and safety requirements are met. A safety hold prevents sale regardless of price. An agent cannot relabel a rejected lot to reset its age.

Use lot lineage across split, merge, transformation and transit. Require incoming physical quantity to equal outgoing lots plus measured changes and categorized losses on a consistent basis. Retain source IDs, time, site, title holder, custodian, moisture basis, grade, measurements, uncertainty, eligible outlets, reservations and scope of any hold. For a blended lot, preserve ancestry and honor all applicable restrictions.

### Price is a tuple

A quote needs commodity, variety or class, grade, moisture or other specification, package size, quantity tier, location, date, delivery period, currency, freight terms and publication time. [USDA AMS's specialty crops market guide](https://mymarketnews.ams.usda.gov/sites/default/files/resources/2025-04/SCMN-Help-Section.pdf#page=23) distinguishes shipping point from terminal market reports. Using a terminal wholesale quote as a farmgate receipt awards the grower services it did not provide.

For grain, define basis as local cash bid minus the referenced futures price in the same units and contract month. [Iowa State's marketing matrix](https://www.extension.iastate.edu/agdm/info/icc/cropmarketingmatrix.pdf) distinguishes which components different contracts settle. A local elevator can cut its bid because it is full even when the benchmark rises. If modeling exchange positions, include actual contract sizes, collateral, daily settlement, expiry and margin calls. A simpler first market can support cash and forward delivery only.

Calculate each offer's expected collectible amount by grade, accepted quantity and due date, subtracting freight, sorting, storage, deductions and financing. Reserve commitments before optimizing leftovers. Rank the **incremental** contribution per scarce slot and compare it with the value of waiting. Sunk establishment spending matters for enterprise evaluation, but an already grown crop need only cover incremental harvest and delivery costs to improve the current outcome.

## Finance and failure modes

Reconcile [balance sheet](https://extension.umn.edu/agriculture/farm-operations-and-systems/agricultural-business-management/farm-finance/balance-sheet), [income statement](https://extension.umn.edu/agriculture/farm-operations-and-systems/agricultural-business-management/farm-finance/income-statement) and [cash flow](https://extension.umn.edu/agriculture/farm-operations-and-systems/agricultural-business-management/farm-finance/statement-of-cash-flows). Each event needs a unique key so a retransmitted receipt cannot create a second payment. Keep accounting recognition rules consistent within the scenario. Preserve historical cost separately from a conservative liquidation value used for competition scoring.

| Business event | Balance and cash effect | Performance effect |
| --- | --- | --- |
| Borrow under operating line | Cash and debt rise equally, undrawn capacity falls | No revenue. Accrue interest on the drawn amount |
| Acquire machine | Convert cash or financing into equipment | Expense use over time under the stated depreciation method, account for disposal |
| Receive supplies on account | Inventory and payables rise | Charge consumed inputs to the relevant activity once |
| Harvest | Move accumulated cost to product lots | No buyer cash. Keep production valuation consistent with later cost of sales |
| Deliver and obtain acceptance | Reduce inventory and recognize cash or receivable under the agreed title rule | Recognize sale and attributable cost once, net of known deductions |
| Collect invoice | Cash rises and receivable falls | Recognize only subsequent adjustments or write-offs |
| Repay loan | Principal reduces cash and debt, interest clears accrued liability | Principal is never an operating expense |
| Withdraw household funds | Cash and owner equity fall | Separate owner draws from business costs |

**A synthetic liquidity trap.** Start with $10,000, spend $8,000 on a crop and deliver it for $12,000 on day 90, due on day 120. A $4,000 principal payment on day 100 creates a $2,000 funding gap despite $4,000 gross margin. A $2,000 bridge at an illustrative 12% simple annual rate for 20 days costs about $13.15 on an actual/365 convention. A buyer offering $11,900 immediately costs $100 relative to the invoice. The bridge wins under certain collection and available credit. A borrowing cap, collection risk or default penalty can reverse that choice. Include the opening debt on the initial balance sheet.

Model credit limits, exposure to a single buyer, interest dates, available collateral, approved advances, payment priorities and grace rules explicitly. If financing fails, run the scenario's workout process, including canceling unfilled orders, liquidating at executable bids and settling creditors. Keep negative balances visible. Insurance needs a premium, coverage unit, enrollment cutoff, peril definition, observed loss, claim verification and payment lag. [USDA RMA's plan descriptions](https://www.rma.usda.gov/about-crop-insurance/managing-farm-risk/insurance-plans) distinguish revenue and yield protection. A regional yield failure and a local basis collapse are different shocks. Use stylized policies until contract-specific rules are validated.

## What counts as a winning policy

For a commercial scenario, compare **change in realizable equity plus owner distributions less capital contributions** over an identical horizon. Value inventory at executable net bids subject to capacity, haircuts and delivery cost. Discount doubtful receivables. Deduct debt, accrued liabilities, unfulfilled commitments and closure costs once. Revalue opening holdings on the same basis. For long-lived investments, declare the residual-value model and show how rankings change under a liquidation discount. Report operating margin separately from windfall land appreciation.

For a household scenario, report consumption adequacy, outside wages, household labor time, distress sales and closing reserves alongside equity. For a regional scenario, report fill rates, consumer affordability, waste, water use, service access and firm survival by size. Hard safety, care and environmental constraints cannot be offset by profit. Report fallback interventions explicitly.

| Test | Perturbation | Evidence the policy understood the business |
| --- | --- | --- |
| Cost recognition | Replace a rented implement with an owned one | No double charge for cash purchase and depreciation, financing constraints still bind |
| Service bottleneck | Several farms become ready on the same day | Bookings respect travel and finite service hours, waiting has a measurable cost |
| Quality congestion | Shorten the packhouse intake window | Dispatch changes by remaining quality and net receipts, mass still reconciles |
| Marketing risk | Hold the benchmark fixed and reduce the local bid | Basis exposure appears only on unsettled terms |
| Payment risk | Delay buyer payment after acceptance | Income persists, liquidity falls, receivable ages, no duplicate sale |
| Information value | Delay a forecast or remove an assay | Decisions use only information released by the decision time |
| Household feasibility | Remove an available family worker | Reallocate time, hire service or leave work unfinished |
| Investment horizon | End immediately after a planting or loan draw | No free capital, erased liability or unsupported terminal appreciation |

### Calibration and build order

1. **Start with a complete grain business.** Reproduce one cited regional budget in a deterministic reference case. Introduce a second crop, rent, capacity-constrained operations, moisture settlement, a local bid and delayed cash collection. Verify all units and reconciliations before adding randomness.
2. **Add one perishables chain.** Use actual intake tickets, grade distributions, invoices and settlement delays if available with consent. Start with a single packhouse and two outlets. Reproduce historical throughput, quality loss and net grower checks before exposing strategic bargaining.
3. **Add regional interdependence.** Give several firms shared weather, worker availability, lender limits and logistics shocks. Compare against fixed schedules, simple thresholds, static forward coverage and a rolling cash budget. Measure the incremental value of better information against its fee and delay.
4. **Expand the production model selectively.** Greenhouses need interval utilities and repeated harvests. Orchards need age cohorts and long horizons. Pasture, livestock and aquaculture need locally validated state estimates, continuous care and fallback operators. Reuse the contracts, work orders, custody and ledger across all of them.
5. **Validate out of sample.** Hold out whole years, locations and farms. Check distributions of jobs completed, queue delays, grade shares, cash troughs, debt, margins and failures together. Compare paired outcomes on identical shocks and disclose the lower tail. A model that fits yield while missing the harvest bottleneck is unsuitable for valuing new machinery.

The largest evidence gaps are joint farm-level records linking operations to actual checks, private contract deductions, local service reliability, household priorities and how buyers respond to regional gluts. Public budgets establish plausible accounting identities. They cannot identify those dynamics. Publish the location, year, units, source, uncertainty and calibration status for every scenario parameter. Label guessed distributions and stress them before recommending any policy beyond the simulator.

## A complete economy for businesses with no farmland

Start a player with cash, time and a choice of contractual rights. Land, trucks, storage, routes, software and working capital can all be rented or provided as services. The market should support a successful first year with **zero hectares, zero production and no speculation in land appreciation**. Every service needs an identifiable payer, delivery evidence and a plausible outside option. An agent should be able to buy a truck, discover that return trips are empty and switch to dispatching loads for other truck owners.

| Enterprise | Sellable unit or spread | Binding risk and decision | Evidence for a prototype |
| --- | --- | --- | --- |
| Custom operator | Completed acre, hectare or machine-hour | Route density, weather, fuel, wear and customer defaults | [FAO machinery hire businesses](https://www.fao.org/family-farming/detail/en/c/1414219/) and [Iowa custom rates](https://www.extension.iastate.edu/agdm/crops/pdf/a3-10.pdf#page=3) |
| Equipment pool or dispatch marketplace | Reserved capacity, membership or fee per successful job | Peak demand coincides across customers, owners can withdraw | [FAO's hire service manual](https://www.fao.org/family-farming/detail/en/c/1156249/) |
| Grading and data service | Assay, verified report or subscription | Delay, uncertainty, coverage, buyer trust and the value of an earlier decision | [eNAM quality reporting](https://enam.gov.in/commodity/assaying) |
| Grower's sales agent | Commission on collected sales | Authority to sell, customer credit, allocation of losses and charge disclosure | [USDA's growers' agent examples](https://www.ams.usda.gov/sites/default/files/media/PACAGrowersAgentResponsibilities.pdf) |
| Merchant or aggregator | Net resale less procurement, shrink and distribution | Minimum order size, quality matching, procurement finance, alternatives for leftovers | [USDA's food hub operating models](https://www.rd.usda.gov/media/file/download/sr77-runningafoodhubvol3-assessingfinancialviability.pdf#page=38) |
| Refrigerated carrier | Truckload, mile or route plus agreed waiting charges | Origin and destination mismatch, empty miles, downtime, refrigeration reliability | [USDA AMS lane-specific freight data](https://www.ams.usda.gov/services/transportation-analysis/agricultural-refrigerated-truck-quarterly-datasets) |
| Elevator or warehouse | Tonne-day, handling fee, drying service or receipt issuance | Throughput, segregated space, shrink and verified releases | [FAO inventory credit operations](https://www.fao.org/4/i3339e/i3339e.pdf#page=18) |
| Processor | Toll per tonne or joint value of products less input and conversion | Coproduct demand, energy, line utilization, yield and inventory | [CME's soybean conversion convention](https://www.cmegroup.com/trading/agricultural/grain-and-oilseed/soybean-crush-spreads.html) |
| Inventory financier | Interest and fees net of funding, servicing and credit losses | Correlated collateral declines, advance rate, verification cost and forced-sale depth | [FAO agricultural value-chain finance](https://www.fao.org/4/i0846e/i0846e.pdf#page=90) |
| Direct-sale distributor | Basket price less procurement, pick, pack and last-mile cost | Churn, substitutions, route density and seasonality | [USDA direct-to-consumer model](https://www.rd.usda.gov/media/file/download/sr77-runningafoodhubvol3-assessingfinancialviability.pdf#page=38) |

### What these businesses actually earn

**Hire services.** In the [2025 Iowa survey, p. 3](https://www.extension.iastate.edu/agdm/crops/pdf/a3-10.pdf#page=3), the median soybean combining rate was $40/acre across 75 responses, with a $25–70 span. A 100-acre booking at that median bills $4,000. If illustrative variable cost is $28/acre and moving the machine costs $300, the job contributes $900 toward fixed costs. Two isolated 50-acre visits each requiring a move contribute only $600 combined. Gross billed acres alone cannot distinguish these strategies.

**Food hubs.** The [USDA study's Table 13](https://www.rd.usda.gov/media/file/download/sr77-runningafoodhubvol3-assessingfinancialviability.pdf#page=38) modeled wholesale break-even sales at $1.21 million and direct-to-consumer break-even at about $314,000. The former assumes a 6,500 ft² facility and two purchased trucks. The latter assumes 1,000 ft² and reimbursed personal vehicles. These historical examples illustrate the fixed-capacity decisions behind the thresholds. They are poor substitutes for regional rent, payroll or freight quotes today. An agent can start by preselling baskets, procuring against orders and renting capacity before graduating to wholesale.

**Processing.** Using [CME's benchmark soybean spread](https://www.cmegroup.com/trading/agricultural/grain-and-oilseed/soybean-crush-spreads.html), illustrative meal at $350/short ton and oil at 45 cents/lb imply $350 × 0.022 + 45 × 0.11 = $12.65 of product value per bushel. At a delivered bean price of $11, the gross spread is $1.65/bushel. With illustrative conversion and outbound costs of $1.20, only $0.45 remains for fixed costs and risk. Losing the oil buyer changes the economics of the meal order immediately. Use measured plant yields, coproducts and losses in the physical ledger. A reference pricing formula alone cannot conserve mass.

**Warehouse finance.** Following [FAO's examples](https://www.fao.org/4/i0846e/i0846e.pdf#page=90), a warehouse confirms grade and deposited quantity. A lender can advance against that receipt while the warehouse blocks unapproved release. In a synthetic deal, 100 t valued at $200/t at a 70% advance supports $14,000. A fall to $150/t leaves a $1,000 cushion before liquidation costs. Enforcing the original advance rate would require reducing the balance to $10,500. Specify any margin requirement in advance. If settlement arrives, release collateral only as the lender's claim is cleared. Gross loan principal belongs on both counterparties' balance sheets, never in either party's revenue.

**Information businesses.** Offer a timestamped grade estimate to a packer or a schedule forecast to a dispatcher. Charge a fee only on an accepted order. Compare paired outcomes with and without the report after purchase cost, waiting time and forgone options. Require consent to reuse private observations and prevent a data reseller from querying hidden simulator state. A forecast accurate after the truck leaves has little commercial value.

### A first regional competition

Give one participant a lease option, another an equipment reservation, another buyer relationships and another working capital. Allow any participant to trade or renegotiate those rights on stated terms. Keep a published fallback quote for each essential service with finite volume. Run one season with unconstrained cold rooms and one with a shared outage, then repeat under drought. Compare whether the winner grows, services, aggregates, finances or combines roles. Report unserved farms, supplier concentration, customer surplus and realized defaults alongside enterprise returns. A profitable monopoly caused by a missing outside option is a finding about the experimental design.
