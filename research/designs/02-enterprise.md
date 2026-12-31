---
type: design
title: "Design 2 · The constrained enterprise"
status: draft
generated: {by: "process:codex"}
---
# Design 2 · The constrained enterprise

**Acreworld as a business planning and execution problem**

A tenant owns no land. A refrigerated hauler grows no crops. A processor might make more by renting its line to a rival than by selling its own branded goods. A household can prefer a lower-revenue crop because the village shop runs out of food before harvest. One economic model can accommodate all four. Give each actor rights to resources, a calendar, a balance sheet, incomplete information and a menu of activities that convert scarce resources into future claims. Let agents design enterprises by combining those activities.

The central question is **which constraint would it actually pay to relax?** A lender can create more value than a better irrigation controller when the missing input is $200 in working capital. A logistics company can win the season with six tonnes of spare cold storage. Two worked problems below put dollar amounts on both claims. Their inputs are invented to make mechanisms testable. References to observed budgets, survey results and modeling precedents are labeled separately.

This is an alternative design specification. It does not claim an implemented solver, calibrated production functions or real underwriting capability.

## 1. Why mathematical programming belongs at the center

Represent each enterprise as a set of feasible choices. A row limits a resource or enforces an accounting identity. A column represents an activity per unit, with dated requirements and outputs. Multiplying a column by the chosen level gives its contribution to every row. An optimizer can search combinations, a human can inspect a proposed plan and an RL policy can learn which plans to propose. The same constraints evaluate them all.

[FAO's whole-farm planning manual](https://www.fao.org/4/W7365E/w7365e0c.htm) shows why sorting enterprises by gross margin per hectare can fail when several resources bind. The [European Commission's Individual Farm Model for CAP](https://publications.jrc.ec.europa.eu/repository/handle/JRC92574) demonstrates how heterogeneous farm accounts and livestock activities enter mathematical programming. [California's Department of Water Resources](https://water.ca.gov/Library/Modeling-and-Analysis/Statewide-models-and-tools/Economic-Modeling-and-Analysis-Tools) uses positive mathematical programming in its Statewide Agricultural Production model to study agricultural production and water use. The [JRC application to small-scale irrigation in Niger](https://publications.jrc.ec.europa.eu/repository/handle/JRC121218) shows why producer-consumer households deserve their own representation.

Those precedents support the economics. A multiplayer environment adds a harder requirement. Yesterday's plan may be infeasible today because a neighboring agent booked the last truck. Each firm can propose its own optimum, yet the world commits only jointly feasible transactions. A hypothetical planner with all private values may supply an evaluation bound, never the default mechanism that chooses everyone's work.

### What the design buys

- **Explainable tradeoffs.** A policy can ask why the next hectare is unprofitable, which invoice causes a cash shortage, or what one additional cooling slot would be worth.
- **Strategic diversity.** Land, storage, household time, finance, delivery slots and buyer relationships can each be the limiting resource. Players choose their business by securing and combining rights.
- **Credible baselines.** Small deterministic cases have exact solutions. Stochastic cases have implementable policies and information-relaxed upper bounds. Weak strategies can lose for identifiable reasons.
- **Policy experiments.** Change one constraint, quote, eligibility rule or transfer and identify who gains, who finances the change and which new bottleneck appears.

The cost is substantial input discipline. A beautifully solved budget with the wrong yield response, unpriced family labor or unlimited buyers gives a precise answer to the wrong question. This design is strongest for allocating resources across businesses. It needs specialized external models or measurements for crop physiology, animal welfare, minute-level refrigeration and machine reliability.

## 2. The economic unit

An **enterprise** is one activity with its attributable revenues and costs. A **firm** can run several enterprises, pool cash and share capacity. A **household** can own firms, supply labor, consume goods, hold reserves and receive outside income. A **market** connects offers for a named good, service, claim or right at a stated place and time. Keep the four separate. A profitable crop enterprise can be carried by a firm that cannot pay its trucker. The household can be food insecure while the firm has outstanding receivables.

| State | Minimum fields | Decision it supports |
| --- | --- | --- |
| Title and access | Holder, custodian, permitted uses, location, effective dates, quantity, liens, transfer rights | May I use, sell, pledge or sublet this resource? |
| Production unit | Field, facility, pond, cohort or line, status, age, prior activity, next admissible operation | Can I perform the proposed transition now? |
| Inventory lot | Product, amount, measurement basis, grade, release status, age, ancestry, storage location | Which contract can this lot satisfy? |
| Capacity calendar | Asset or skill, availability by interval, travel, setup, outage, reservations | Can work finish before the buyer closes? |
| Contract | Parties, obligation, quantity tolerance, pricing rule, evidence, transfer event, due date, default remedy | What future choices have I already constrained? |
| Books | Cash, undrawn limit, debt, interest, receivables, payables, deposits, cost basis | Can I pay before my next collection? |
| Household | Time by member, permitted work, staples, outside opportunities, consumption requirements, withdrawal rights | Whose time and food are at risk? |
| Knowledge | Measurement time, release time, observed value, error, source, permitted audience | What could the decision maker reasonably know? |

The holder, operator and beneficiary may be different. A warehouse storing pledged beans has custody. A merchant may own them. A lender has a contractual claim. None of those facts grants the warehouse permission to sell. [FAO's warehouse finance examples](https://www.fao.org/4/i3339e/i3339e.pdf#page=18) provide a concrete model for release against payment. [USDA's production and marketing contract distinctions](https://www.ers.usda.gov/topics/farm-economy/farm-structure-and-organization/farm-structure-and-contracting) explain another frequent split. A contract livestock grower may supply facilities and labor while the contractor owns the commodity. Reward the grower's service fee and the contractor's product margin separately.

Time resolution follows the obligation. Track lease renewal and block age by year, rotations and debt by season, labor and irrigation by day, cold rooms and trucks in shift or hourly slots when necessary. A monthly budget cannot prove that an expired delivery window was met. Compile finer time rows around commitments and outages while leaving distant periods coarse. Require an explicit feasible dispatch plan before any coarse reservation becomes executed work.

## 3. From an enterprise budget to a feasible plan

### 3.1 Activities and transitions

Index decision times and observed histories by nodes n in a scenario tree. Let p(n) be the parent node. For each actor i and activity a, choose a nonnegative level x(i,a,n). Levels can represent hectares harvested, hours of service, tonnes processed, dollars drawn or baskets sold. Use integers for indivisible loads, shift hires and assets. Denote a yes/no setup decision by y. Each column declares quantities in native units with a controlled conversion to the relevant row.

For a 1-tonne toll-processing activity, the processor consumes one tonne of customer-authorized intake capacity, line hours, energy and packaging. It returns specified product lots to the customer's account and earns a fee after acknowledgment. A purchase-and-process column for the same machine instead requires an input purchase, gives the processor title to the outputs and exposes it to resale prices. These choices share the same line constraint. Treating them as two independent plants would double throughput.

A workable deterministic planning model has these row families. Here A, B and D are coefficient arrays, q is physical stock, b is available capacity and f represents previously committed arrivals. Each expression applies at the appropriate actor, location and time.

- **Capacity.** Σ A(r,a,n) x(a,n) ≤ b(r,n) for resource r. Hours reserved for travel and setup consume the same calendar as productive hours.
- **Stock.** q(g,n) = q(g,p(n)) + f(g,n) + Σ B(g,a,n) x(a,n) − loss(g,n). The signed B entries describe transfers, consumption and production of good g. Every physical stock stays nonnegative.
- **Location.** Departure reduces origin inventory and creates an in-transit lot. Only an arrival event releases destination stock. A movement needs a compatible vehicle, route and custody record.
- **Coupling.** x(a,n) ≤ U(a,n) y(a,n), where U is a physical bound derived from capacity. A minimum order adds x ≥ L y. Charge the setup once per declared occurrence. Avoid arbitrary enormous bounds that weaken integer optimization.
- **Obligations.** Eligible deliveries plus permitted cover purchases and declared shortfall equal due quantity. Shortfall invokes the agreed remedy and affects future access. A hard commitment without a legal exit cannot be canceled by setting a free slack variable.
- **Land and age.** Area entering each predecessor, condition and age class must equal area assigned to compatible next states, including fallow or exit. Retirements and new plantings take effect on their actual dates.
- **Rights.** Total allocated, pledged, delegated or sold quantity cannot exceed the compatible rights held. A lien can coexist with custody, while two conflicting reservations for the same unit cannot.

Positive outputs with lead time enter a dated arrival schedule. An order placed now cannot consume a return that arrives next month. When jobs finish within a single interval, specify substeps so that a cyclic chain cannot repeatedly use the same cash and inventory before settlement. For transformations, balance dry matter, water and other relevant components separately. A price conversion between bushels and pounds does not close a material balance.

### 3.2 Cash and solvency

Use double-entry postings in the world and projected cash rows in the planner. For every interval, project closing cash from opening cash plus collections, advances, new borrowing and owner contributions, less cash purchases, payroll, taxes in scope, capital spending, interest paid, principal repaid and withdrawals. Reserve required deposits and test available funds **when a commitment becomes irrevocable**. Inflows count only when settled or when a contract permits a verified advance.

Debt closes at opening principal plus draws and capitalized charges less principal repayments and formally recognized write-offs. A draw increases liabilities by the amount received. A deposit is a claim until applied or forfeited. Selling a lot on credit recognizes a receivable under the chosen title rule. Collecting it replaces the receivable with cash. The [University of Minnesota's cash-flow guide](https://extension.umn.edu/agriculture/farm-operations-and-systems/agricultural-business-management/farm-finance/statement-of-cash-flows) and [income statement guide](https://extension.umn.edu/agriculture/farm-operations-and-systems/agricultural-business-management/farm-finance/income-statement) explain why these schedules differ.

A real budget illustrates the accounting trap. The [2024 Illinois crop budget for high-productivity central land](https://farmdoc.illinois.edu/assets/management/crop-budgets/crop_budgets_2024.pdf#page=4) estimates 230 bu/acre of corn after beans at $4.50/bu. The resulting $1,035 revenue less $772 non-land costs leaves $263 for operator and land. The $772 includes $85 machinery depreciation. A hypothetical $300 rent produces a $37 accounting loss per acre. Subtracting depreciation alone from that budget's expenses raises the partial margin to +$48, before reconciling other noncash items, financing and timing. Neither number gives the lowest bank balance during the year. Derive that from dated postings and keep a separate full-cost comparison against [USDA's cost-and-return definitions](https://www.ers.usda.gov/data-products/commodity-costs-and-returns/documentation).

### 3.3 Objective, risk and time

For a commercial firm define scenario gain G as closing realizable equity minus opening realizable equity plus distributions less contributed equity, all converted to one valuation date. Realizable equity includes executable sale value of available stock, recoverable receivables and residual assets, less principal, unpaid charges, expected disposal expenses and remaining obligations. Apply the same rule at both ends. Price multiple simultaneous liquidations against finite market depth. Otherwise ten traders can each claim they sold to the same final buyer.

Evaluate long-lived investments using continuation values estimated on independent seasons or an explicit disposal schedule. Report sensitivity to resale assumptions. An orchard with immature blocks and a truck with three years of service remaining need different residuals. Avoid adding an enterprise margin to equity change when the margin is already in retained earnings.

For scenario s with probability π(s), maximize expected G less λ times conditional value at risk of losses. A transparent loss is L(s) = max(0, target − G(s)). With confidence α between zero and one, introduce η and u(s) ≥ 0 with u(s) ≥ L(s) − η. Penalize η + Σ π(s) u(s) / (1 − α). This follows [Rockafellar and Uryasev's scenario formulation](https://sites.math.washington.edu/~rtr/papers/rtr179-CVaR1.pdf). Specify target, λ and α before the comparison. With few scenarios, the tail estimate can be dominated by a single event. Publish the underlying losses, default incidence and policy ranking under different plausible weights.

All choices before a shock must agree across scenarios indistinguishable at that time. Indexing actions by observed history enforces this if the tree really represents information. Two hidden weather histories with identical published forecasts belong to the same information set. Provide a forecast vintage, model error and delayed measurements. The optimizer may know the announced scenario distribution. It cannot see which path the simulator drew. For a rolling plan, execute only the next authorized decisions and re-solve after new reports. Recomputing a tail-risk objective each week can reverse prior preferences. Record that behavior or impose a committed risk budget.

### 3.4 Read the value of a constraint carefully

In a continuous linear program, the dual value of one additional unit of capacity gives a local marginal value over the applicable range. It can be zero when the resource is abundant, unstable when several constraints tie and misleading for a whole truck. For indivisible investments, compare two complete solves with and without the option, including financing, complementary capacity, salvage and altered exposure. Publish the feasible plans and difference in objective. A shadow value is a private willingness-to-pay estimate. A counterparty still has to accept a price.

## 4. The household can change the production plan

In a complete labor and goods market a family can sometimes maximize production profit first and allocate consumption afterward. That separation can fail when the hired worker cannot replace the family operator, food costs more to buy than the farm earns by selling, local availability is limited, transport is expensive or borrowing is rationed. [LaFave and Thomas's empirical study](https://web.colby.edu/drlafave/files/2016/10/lafavethomas2016.pdf) tests market completeness using farm and family decisions. The [World Bank's cross-country analysis of agricultural factor markets](https://documents1.worldbank.org/curated/en/294231468193490027/pdf/Agricultural-factor-markets-in-Sub-Saharan-Africa-an-updated-view-with-formal-tests-for-market-failure.pdf) gives a second empirical basis for testing the assumption by location.

Give each household member a dated time budget. Family work, outside work, travel, care commitments and rest share that budget. Hired labor uses a separate supply schedule by skill. For each staple, opening stock plus production, purchases and receipts must fund consumption, sales, storage losses and closing reserves. Purchased staples have an ask price and a quantity cap. Farm sales have a bid price. Track control of proceeds where relevant. Household members need not be interchangeable or share access to every account.

Offer two benchmark objectives. The first enforces declared consumption and rest minima, then maximizes economic gain. The second uses a published, concave, piecewise-linear utility for consumption, leisure and residual wealth. Do not add both the cash value of consumed goods and the full utility of that consumption to one reward. For a failed minimum, invoke a specified emergency response, report its real cost and classify the outcome as a household shortfall. Never conceal it by allowing a negative food stock.

### A hand-checkable household decision

Assume one fixed plot, six available workdays, a household requirement of 60 kg of staples, and outside employment paying $8 per day for up to two days. All production receipts and outside wages are available before the consumption cutoff. These are illustrative currency units and quantities. The plot must take one of two plans.

| Plan | Work and output | Cash contribution after inputs | Surplus after meeting the food requirement |
| --- | --- | --- | --- |
| Staple | Four days, 100 kg, sell surplus at $1/kg | 40 kg sold for $40, less $20 inputs, plus $16 outside wages | $36 with 60 kg retained |
| Cash crop | Six days, no staples | $140 sale less $30 inputs | $20 after buying 60 kg at $1.50/kg |

The cash crop has a $110 operating contribution before household purchases. The family still prefers the staple by $16 under the stated objective. If the purchase price falls to $1/kg with enough supply, the cash crop leaves $50 and becomes preferable. The indifference price is ($110 − $36)/60 ≈ $1.233/kg. If the shop supplies at most 40 kg and there is no opening stock, the cash-crop-only plan fails the requirement at any price. If wages become available only after the cutoff, recompute the dated budget. The missing mechanism is access to a market at the right time.

These results suggest an experiment with off-farm employment, market transport and liquidity varying independently. Test whether the model reproduces shifts in household labor and retained production. [LSMS-ISA survey design guidance](https://documents1.worldbank.org/curated/en/570941632979626559/pdf/Agricultural-Survey-Design-Lessons-from-the-LSMS-ISA-and-Beyond.pdf) documents why retrospective plot labor and jointly purchased inputs can be misallocated. Keep uncertainty around those estimates in the benchmark.

## 5. A market where a player can win without farmland

Allow entrants to lease an asset, operate on commission, sell information, reserve capacity or finance another firm's inventory. Give each the same opening equity within a competition class and charge the actual cost of rights. An entrant choosing intermediation should never be forced to buy a field first.

Place finite, dated outside bids and asks for essentials. Make them less attractive when regional demand overwhelms local alternatives. Publish executed aggregate volumes and quality ranges at a known delay. Hide private orders unless released by their owners. At each cutoff, match compatible orders under an announced rule. For homogeneous spot goods, sort bids descending and asks ascending, trade compatible quantities while bid covers ask, and use an agreed pricing rule such as midpoint per matched pair. Use deterministic seeded tie-breaking. This simple design is strategically manipulable through order splitting and shading. Test it against a uniform-price batch auction. Neither rule guarantees truthful bids in thin markets.

For indivisible or linked services, let an offer name prerequisites and a maximum all-in price. A packer might need a truck and four hours of cold space together. A bundled acceptance reserves all required resources atomically or none. Report unmatched packages and the constraint that failed. Start with a small number of allowed package shapes. Unrestricted combinatorial clearing is expensive and can create brittle dependence on solver timeouts.

| Landless business | What the agent chooses | How the model can prove or disprove its edge |
| --- | --- | --- |
| Custom machine operator | Lease term, area rate, minimum visit and route | [Iowa's custom rate survey](https://www.extension.iastate.edu/agdm/crops/pdf/a3-10.pdf#page=3) gives a historical $40/acre median for soybean combining in 2025. At that rate, illustrative $28/acre variable cost and $300 per move, 100 acres contribute $900 in one visit or $600 over two. |
| Machinery booking cooperative | Membership fee, peak allocation and maintenance reserve | Compare completed hectares and waiting time across neighbors with coincident weather. [FAO's hire service material](https://www.fao.org/family-farming/detail/en/c/1414219/) motivates a third-party equipment provider for small farms. |
| Sales agent | Clients, commission, order priorities and collection terms | Charge commission on agreed proceeds, disclose deductions and respect authority to sell. [USDA's growers' agent examples](https://www.ams.usda.gov/sites/default/files/media/PACAGrowersAgentResponsibilities.pdf) distinguish agency from title-taking trade. |
| Merchant and distributor | Procurement bids, quality mix, inventory horizon and delivery routes | Compare presold baskets with wholesale aggregation. [USDA's food hub scenarios](https://www.rd.usda.gov/media/file/download/sr77-runningafoodhubvol3-assessingfinancialviability.pdf#page=38) show how facility and truck commitments change break-even volume. |
| Refrigerated carrier | Destination, backhaul, waiting charge and reserve vehicle | Use [USDA AMS origin-destination rate data](https://www.ams.usda.gov/services/transportation-analysis/agricultural-refrigerated-truck-quarterly-datasets) as a freight benchmark. Charge empty repositioning, driver time and failed pickups. |
| Warehouse and inspection service | Storage tariff, segregated slots, verification and release standards | Sell tonne-days and verified receipts. An assay has commercial value if it changes bidding or routing before a deadline. [India's eNAM](https://enam.gov.in/commodity/assaying) illustrates that information channel. |
| Processor | Tolling versus buying inventory, production mix, energy schedule and coproduct sales | Compare contribution per line-hour under volatile input prices and separate output markets. Include uncontracted leftovers. |
| Inventory lender | Advance rate, tenor, verification, fee and exposure concentration | Profit is collected interest and fees less funding, administration and loss. [FAO's value-chain finance cases](https://www.fao.org/4/i0846e/i0846e.pdf#page=90) motivate independent collateral verification. |
| Forecast or dispatch company | Coverage, latency, price and service guarantee | Sell a dated estimate derived from permitted data. Compare the customer's outcome net of fee against the same case with the report withheld. |
| Repair and rescue contractor | Spare stock, response radius, standby retainers and call priority | Count successful restorations, travel and missed guarantees. A high-value repair business should lose its premium when backup capacity becomes common. |

### Three settlement checks

**Principal trade.** A synthetic merchant buys 10 tonnes for $200/t, pays $120 transport and sells 9.5 tonnes at $240/t. The remainder is documented loss with zero salvage. Gross customer invoice is $2,280. Contribution is $160 before financing and overhead. If payment takes 30 days and the full $2,120 outlay is borrowed at 12% simple actual/365, interest is $20.91 and contribution falls to $139.09. Inventory must reconcile to zero. Profit cannot be spent until collected or separately financed.

**Agency.** The same sale at a hypothetical 4% commission earns $91.20 for the agent. With transport charged to the owner, the owner's net remittance is $2,068.80 before production and other costs. Owner proceeds, freight and commission sum to $2,280. The agent cannot treat the entire invoice as its free cash, and it does not incur a fictitious $2,000 purchase.

**Joint products.** The [CME soybean crush convention](https://www.cmegroup.com/trading/agricultural/grain-and-oilseed/soybean-crush-spreads.html) uses meal in dollars per short ton and oil in cents per pound. At hypothetical prices of $350 and 45 cents, benchmark product value per bushel is 350 × 0.022 + 45 × 0.11 = $12.65. Deduct $11 delivered beans and $1.20 variable processing and outbound charges for $0.45 remaining. A fall in oil from 45 to 40 cents cuts $0.55 and turns contribution negative. The plant may prefer tolling even with an unchanged meal order. Use plant-specific recovery fractions and account for other material flows in the physical model. The spread is a valuation shortcut.

## 6. Different production systems, different feasible sets

Most production detail enters as a state transition, an output distribution and a resource calendar. The same market can then price the consequences. Keep enterprise-specific rules explicit so a machine contractor cannot apply a grain-harvest conversion to an orchard.

| System | Crucial choice and constraint | Test against an easier policy |
| --- | --- | --- |
| Annual field crops | Allocate land by predecessor and working window, including leased service. [Iowa State's field capacity equations](https://www.extension.iastate.edu/AGDM/crops/pdf/a3-24.pdf) translate implement width, speed and efficiency into workable area. | Compare maximizing gross sales with rotation-aware margin per scarce machine-hour over complete rotations. |
| Perennial orchard | Choose block renewal and harvest passes under constrained packing. [WSU's Washington Gala budget](https://wpcdn.web.wsu.edu/cahnrs/uploads/sites/5/TB107E_2024-Gala-Enterprise-Budget.pdf) models full production in years 6–20 and an 80% packout assumption. | Compare annual contribution with discounted block value. Avoid multiplying a packed-box conversion by its embedded packout again. |
| Protected vegetables | Schedule repeated grades and delivery windows against heat, power and crew availability. [Wageningen's remote greenhouse challenge](https://research.wur.nl/en/publications/remote-control-of-greenhouse-cucumber-production-with-artificial--2/) is a precedent for economic comparison under measured controls. | Compare a fixed operating schedule with a tariff-aware one and a third policy optimizing accepted sales by week. |
| Grazing and dairy | Allocate measured pasture, reserves, purchased feed, staff and limited pickup capacity. [DairyNZ's pasture planning](https://www.dairynz.co.nz/feed/fundamentals/spring-management/) and [Penn State's income over feed cost](https://extension.psu.edu/managing-income-over-feed-costs) anchor different parts of the budget. | Compare immediate contribution with preserving reserves through a seasonal deficit. Require uninterrupted care and charge any fallback service. |
| Contract livestock | Select facility commitments under uncertain placements and utilities. Capacity earns a grower fee when the contract conditions hold. | Compare a high nominal fee with a utilization guarantee. Check who actually owns downstream revenue. |
| Aquaculture | Commit estimated saleable inventory to a processor with a size grid and uncertain appointment availability. [Mississippi State's 2024 catfish report](https://extension.msstate.edu/news/crop-report/2024/catfish-producers-navigate-challenges) illustrates narrow price-cost spreads. | Compare selling early with waiting for better inventory information. Enforce welfare and operating constraints independently of margin. |
| Mixed household system | Allocate time across plots, household needs, external work and a shared equipment hire. | Compare individual profit maximization with the household plan under constrained purchases and transport. Report consumption adequacy separately. |

Use independent hard rules for food safety, welfare, permitted water use and safe work capacity. If a plan lacks the resources for mandatory care, invoke the predefined fallback, charge its real cost and record the violation. No objective weight should make an unsafe action profitable.

## 7. Common stress test A · A 30% midseason irrigation cut

A water district cuts the **original seasonal allocation** from 100,000 to 70,000 m³ after the farm has used 40,000 m³. The remaining budget drops from 60,000 to 30,000 m³. The crops are planted, prior costs are sunk and no additional source is available. Cutting the remaining balance by 30% would instead leave 42,000 m³. Store the policy denominator and amendment time as data.

The synthetic response schedule below gives incremental contribution over a common no-further-irrigation baseline. One block is 1,000 m³. The margins already deduct incremental operating charges. The cash column describes when that charge must be funded. Subtract it only once. Within each crop the higher-value block comes first. Assume divisible delivery, no cross-crop interference and certain collection after 60 days.

| Existing crop and tranche | Maximum blocks | Incremental margin per block | Cash required now per block |
| --- | ---: | ---: | ---: |
| Vegetables, first | 20 | $400 | $60 |
| Vegetables, next | 10 | $250 | $60 |
| Grain, first | 10 | $320 | $20 |
| Grain, next | 20 | $100 | $20 |

With 60 blocks and ample funds the combined contribution is $15,700. After the cut, a proportional split of 15 blocks each earns $6,000 from vegetables and $3,700 from grain, or **$9,700**. A flexible farm chooses 20 vegetable and 10 grain blocks for **$11,200**. The alternative policy recovers $1,500 without another cubic metre. It cannot change the planted areas or recover the remaining $4,500 lost relative to the fully funded uncut case.

Now impose $1,200 of available cash. Writing v and g for blocks, v + g ≤ 30 and 60v + 20g ≤ 1,200. At full allocation these imply v ≤ 15. Moving from 15 vegetable and 15 grain blocks to 16 vegetable and 12 grain blocks would cost the same and earn $400 − 3 × $100 = **+$100**. This is why enforcing full water use would give the wrong answer. Continue until g reaches ten. The optimum with divisible blocks is v = 16⅔, g = 10, yielding **$9,866.67** and leaving 3⅓ blocks unused. Beyond that point another vegetable block displaces three grain blocks worth $320 each. If only whole blocks are deliverable, v = 16 and g = 12 yield $9,800. The physical granularity changes the value of finance.

A lender can offer $200 today, enabling v = 20 and g = 10. At 12% simple annual interest for 60 days on an actual/365 basis the charge is $3.95. The farm gains **$1,329.39** over the constrained continuous optimum after interest, calculated before rounding. The lender earns $3.95 before funding and risk. The economic surplus is much larger than the financing charge. A lender operating in a thin market might charge a fixed arrangement fee, which makes the distribution of gains an empirical question.

**Interpretation.** At the cash-constrained optimum extra water alone is worthless. With cash available, the next water block after 30 earns $250 before any additional water-right price. At 42 blocks with ample cash, the plan uses 30 vegetable and 12 grain blocks for $13,900. Test these values as regression cases. Replacing irrigation entitlements with crop evapotranspiration directly would be an invalid physical assumption. [FAO's yield response work](https://www.fao.org/4/i2800e/i2800e.pdf) and [California's agricultural water models](https://water.ca.gov/Programs/Water-Use-And-Efficiency/Land-And-Water-Use/Agricultural-Water-Use-Models) motivate a separate balance for precipitation, soil storage, conveyance, evapotranspiration and stage sensitivity. Estimate the marginal schedule locally from independent physical runs or observed trials.

## 8. Common stress test B · A 48-hour cooling outage

A facility loses cooling with 8 t of grade A and 8 t of grade B perishable inventory. The incident starts after harvest. All lots are eligible for emergency routing at detection. A validated safety decision is required for every release. Under this illustrative scenario any product left without a verified route by the cutoff is held and disposed of at $50/t. The 48 hours describe equipment downtime, never a universal shelf-life rule. [UC Davis's strawberry reference](https://postharvest.ucdavis.edu/produce-facts-sheets/strawberry) illustrates why sensitivity to delay and condition must be commodity-specific.

Assume ordinary delayed orders may be canceled without penalty for this exercise. If operations were normal, net receipts per tonne would be $1,200 for A and $900 for B, totaling **$16,800**. Emergency quotes below are net of incremental handling and transport, excluding one fixed activation fee. No partial tonne is needed for the optimum.

| Route | Capacity across both grades | A net per tonne | B net per tonne |
| --- | ---: | ---: | ---: |
| Backup cold room, preserving ordinary sale | 6 t, $600 fixed activation | $1,080 | $780 |
| Immediate nearby buyer | 4 t | $950 | $800 |
| Approved processor | 4 t | $400 | $450 |
| Disposal | Sufficient | −$50 | −$50 |

Without backup, sell 4 t A immediately and divert 4 t B to processing. Dispose of the other 8 t. Net is 4 × $950 + 4 × $450 − 8 × $50 = **$5,200**. With backup, route 6 t A into cooling, 2 t A and 2 t B to the immediate buyer, 4 t B to processing and 2 t B to disposal. Net is $6,480 + $1,900 + $1,600 + $1,800 − $100 − $600 = **$11,080**. That recovers $5,880 relative to the damaged baseline and leaves a $5,720 gap to normal operation.

The allocation follows relative advantage. A earns $300 more than B in the cold room, only $150 more at the local buyer and $50 less at the processor. If another two backup tonnes become available without a new activation fee, each moves one A from the immediate sale to cooling and frees a sale slot for B that otherwise goes to disposal. The marginal value is $1,080 − $950 + $800 + $50 = **$980/t** for those two tonnes. At eight backup tonnes all inventory has a buyer. A ninth slot has no comparable value.

Suppose only subscribers can call the six-tonne backup service. A $350 nonrefundable standby premium is due before the season. Activation and per-tonne costs are already in the outage case. If the service always works and no other incidents occur, risk-neutral break-even outage probability is $350/$5,880 ≈ **5.95%**. At 10% probability expected improvement is $238. At 4% it is −$114.80. If regional failures also disable the backup half the time conditional on an outage, the 10% case falls to −$56. Buying two subscriptions to facilities on the same failed grid can have little diversification value.

Include the provider's books. If the $120/t reduction from ordinary sale is entirely a service charge, six tonnes generate $720 plus the $600 activation and $350 retainer. The provider owes the capacity even if a competing client offers more. Deduct facility availability costs every season and delivery costs only when used. Do not count a fee paid between participants as new regional wealth. Run a correlated outage affecting multiple clients and test whether reserved capacities clear without double selling.

## 9. Experiments, evaluation and policy

Use the two shocks separately, together and under one common cause. In the joint case, drought changes how many tonnes arrive, their grade distribution and the cash available for standby. A policy cannot earn the benefit of protecting 16 tonnes if the actual harvest delivered eight. Estimate the value of adaptation by paired runs on identical external innovations. Keep each firm's responses endogenous. Identical shocks need not create identical market prices when agents change their orders.

Compare six decision makers. A fixed enterprise budget spends by historical shares. A greedy dispatcher ranks margin per currently scarce unit. A deterministic rolling optimizer uses the current point forecast. A stochastic optimizer buys recourse under the published scenario distribution. A learned agent sees the same reports and runtime budget as the deployable planners. A final diagnostic planner sees future shocks and all private valuations. Its advantage measures the combined value of information and coordination under the specified objective. It is an upper bound only when it solves a genuine relaxation of that same objective to proven optimality.

For RL, expose an actor-specific observation, legal action descriptors, elapsed time, settlement receipts and terminal condition. Let policies propose quantities and contingent orders or select among independently generated candidate plans. Record which mode was used. A policy choosing among solver plans should be compared with the solver alone. Reject infeasible actions with reasons and elapsed time. Do not silently repair them using hidden state. Provide an optional public projection onto observable constraints and report its intervention rate.

Use terminal economic gain as the audit metric. A dense training signal can use changes in conservatively marked equity, adjusted for external capital flows and reconciled to the terminal score. If discounting across irregular steps, use elapsed time and disclose the change in objective. Track the worst decile, cash trough, unmet household needs, service failure, physical losses, labor use and safety interventions. Report producer, intermediary, household and regional outcomes separately.

| Intervention | Mechanism to isolate | What would undermine the apparent gain |
| --- | --- | --- |
| Emergency credit line | Relax dated liquidity while retaining the same water cap | Benefit disappears after default, administration or funding costs, or unused capacity shifts to another farm |
| Tradable water right | Move permissible delivery rights across farms with explicit location and timing restrictions | Claimed savings depend on ignoring return flows, conveyance constraints or third-party effects |
| Public backup facility | Reserve alternate cold capacity with an explicit financing source | Shared grid exposure or low utilization defeats the standalone business case |
| Grade transparency | Release verified assays earlier to eligible buyers | Waiting cost and selection into testing outweigh better prices |
| Household transport subsidy | Narrow the staple purchase spread or raise available quantity | Gains accrue primarily to one local reseller or vanish after subsidy financing |

### Calibration and falsification

1. **Rebuild ledgers before fitting choices.** Reconcile cost definitions, material balances, cash dates and price locations against published budgets and consented tickets. Mark observed, derived and assumed inputs separately. Match a reference case without optimization.
2. **Estimate response surfaces independently.** Fit physical yield and grade responses on plot or facility data, throughput on shift records and counterparty delay on invoice histories. Preserve correlations among heat, electricity demand, spoilage and widespread capacity failure. Sparse data justify scenario ranges and sensitivity tests.
3. **Validate decisions out of sample.** Positive mathematical programming can introduce increasing marginal costs that reproduce observed activity levels. The [IFM-CAP prototype](https://publications.jrc.ec.europa.eu/repository/handle/JRC92574) provides a methodological precedent. A calibrated penalty may hide missing credit, rotation or preference constraints. Compare it with an explicit-constraint model on held-out input price changes, drought years and new firms. Reproducing the calibration year establishes no predictive skill.
4. **Try to break the design.** Disable credit when liquidity is slack. The optimum should stay unchanged if fees and options are unchanged. Remove a redundant backup slot. The result should remain feasible. Double a crop's posted price with zero eligible buyers. Realized revenue must stay zero. Route an invoice through related parties. Consolidated equity cannot rise from internal transfers.
5. **Reject weak claims.** Report whether confidence intervals across independent farm-years include zero, whether rankings survive alternative residual values and whether one counterparty drives the result. Hold out entire geographic clusters when weather and logistics are shared. Do not count neighboring plots in one drought as independent disasters.

## 10. Execution on Effect, TypeScript, Workers and MCP

Keep a deterministic TypeScript transition kernel independent of any solver. Decode commands, dated units, money and rights with [Effect Schema](https://effect.website/docs/v4/schema/getting-started). Give the kernel an immutable snapshot, explicit innovations and a command, and return events or typed rejection reasons. Keep time, storage, identity, optimizer and market-data adapters outside the economic rules. Use integer minor currency units and declared physical quanta at settlement. Document rounding and residual assignment so splitting a transaction cannot create money.

A Cloudflare Worker can authenticate and route requests. A single SQLite-backed Durable Object per small market can own its clock, executable quotes, openings, reservations, accepted events and idempotency records. [Cloudflare's storage guidance](https://developers.cloudflare.com/workers/platform/storage-options/) warns that requests can interleave around external awaits. Commit a matched bundle, both sides of the journal and the resulting receipt in one local transaction. Perform slow planning outside that transaction, then check the snapshot revision and authority before accepting the result. A stale plan is a proposal to refresh.

[HiGHS](https://highs.dev/) supports linear, mixed-integer and quadratic optimization. Treat it as a candidate for offline reference solves or a separate compute service. A native solver does not automatically run inside Workers. Benchmark a compatible small solver separately against [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [Durable Object limits](https://developers.cloudflare.com/durable-objects/platform/limits/). Keep strict budgets for nodes, scenarios and calendar resolution. Return feasible incumbents with their bounds, timeouts or infeasibility evidence. A timeout with no incumbent is not proof of infeasibility. Recheck every candidate in exact settlement units. Retain deterministic fallback dispatch for essential commitments.

Expose dated private observations, public offers, enterprise templates and receipts as [MCP resources](https://modelcontextprotocol.io/specification/2025-11-25/server/resources). Separate [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) for evaluating a hypothetical plan, requesting a quote, reserving capacity, submitting an order and collecting the resulting receipt. Require actor scope, expected revision, expiry and a unique command ID for mutations. A read-only planning request cannot reserve a slot. Do not reveal another firm's constraints through a solver diagnostic. Use a direct in-process stepping interface for high-volume training so network latency and language-model prompts do not dominate simulation time.

### Decision gate

Choose this design when the research question concerns business formation, financing, constrained allocation, household outcomes or the returns to better information. Start with two dated products, a household, a tenant, a carrier, a processor and a credit provider. Require the hand-solvable cases to reconcile, at least one viable landless strategy under stated costs, and observable changes in the binding resource across shocks. Decline to claim realistic price discovery until strategic bidding and market depth are validated. Decline to claim field-level control accuracy until the production response survives independent physical validation. The defining result is an explanation a participant can audit of why one more dollar, hour, tonne or cubic metre changed its business.
