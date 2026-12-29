---
type: design
title: "Design 3 · Spatial equilibrium across agricultural markets"
status: draft
generated: {by: "process:codex"}
---
# Design 3 · Spatial equilibrium across agricultural markets

A 30% reduction in irrigation can raise a grain price by 15% in an isolated district and by 10% when a nearby district can send trucks. A cold store can restore thousands of dollars of economic value and leave fruit sellers collectively poorer. In both examples below, the difference comes from who else can respond when supply changes.

This design builds Acreworld around a **competitive spatial partial equilibrium**. Every location has its own supply opportunities, demand, inventories and access to transport. Prices adjust until production, consumption, storage and feasible shipments agree. Agents choose what to plant, hold, process, reserve or finance before the full consequences are known. An exchange clears the many small transactions that would otherwise require thousands of individual counterparties.

**The world advances one tick at a time and has no end date.** At each tick Acreworld processes actions and clears only markets that are open using currently available goods, declared orders and enforceable commitments. It publishes observations and settlement records. It supplies no forecast, intrinsic reward, prescribed objective, score or ranking. Participants choose their own motives and may run any forecasting or learning software outside the world. The economic optimization below is a way to reconcile orders at a given instant. It carries no instruction about what a participant should want.

The central test is whether a decision still looks good after prices and quantities have adjusted. If every farm buys a dryer, storage spreads may collapse. A new rail siding can raise farmgate prices, lower destination prices and reduce the value of an incumbent’s fleet. An advisory service that correctly predicts a shortage can shrink it by inducing production elsewhere. This design makes that feedback measurable.

This chapter proposes a model, and all numerical examples use simulated dollars and deliberately simple coefficients. The sources establish economic methods, operational analogues and potential calibration datasets. They do not estimate the parameters of the fictional districts.

## 1. Where to place the boundary of the economy

Partial equilibrium means specifying which markets clear internally and which conditions are taken as given. Start with agricultural commodities, their grades and coproducts, irrigation deliveries, local storage, processing slots and freight. Fix outside income, exchange rates, the external cost of fuel, aggregate interest rates and population for a season. A domestic fuel shortage can be represented by a local distribution limit even with a fixed external price.

Keep an explicit external sector. If an importing port can draw unlimited grain at a fixed landed price, that price caps the local wholesale price while the port remains unconstrained. A finite residual export supply curve softens this cap. A closed border removes it. If Acreworld represents a large share of the relevant global market, treating the world price as fixed will overstate the ability to import after a widespread harvest failure.

Select regions using the economically relevant journey. A catchment for raw milk might be defined by a collection route and an operating plant, while wheat can move among much larger regions through rail and ports. Represent a location at several levels when necessary. Farm deliveries into a local elevator use a truck arc. The elevator belongs to a grain trading region and can ship onward through a separate rail terminal. Aggregating both legs into one average cost erases the possibility that only the first leg is blocked.

A calendar matters as much as geography. Use a harvest-season production layer, weekly or monthly storable commodity balances and subdaily windows in perishable corridors. A shipment leaving on Wednesday cannot satisfy Tuesday’s demand. Crop acreage already planted cannot react to a Thursday price spike. Mobile labor or equipment may react before the weekend. A model with the wrong decision calendar will often predict implausibly smooth prices even with correctly measured average costs.

### Related models and the design choices they support

| Model or reference | Mechanism worth borrowing | Adaptation for Acreworld |
|---|---|---|
| [Takayama and Judge’s spatial equilibrium model](https://academic.oup.com/ajae/article-abstract/46/1/67/63908) and the [GAMS spatial example](https://www.gams.com/55/gamslib_ml/libhtml/gamslib_spatequ.html) | Linear regional schedules admit a quadratic formulation under the appropriate integrability conditions. The example also presents complementarity conditions. | Build a small instance with independently checkable prices and flows before introducing learning. |
| [OECD and FAO Aglink-Cosimo](https://www.oecd.org/en/publications/2025/07/oecd-fao-agricultural-outlook-2025-2034_3eb15914/full-report/methodology_dda29caa.html) | Annual market balances and prices evolve recursively under a common baseline with expert input. | Preserve a coherent multi-year baseline. Give local agents shorter decisions inside each year. |
| [CAPRI regional supply models](https://www.capri-model.org/capri/concept/supply/) and [market structure](https://www.capri-model.org/capri/faq_e/) | Regional production and feed allocation interact with a market module that distinguishes origins in trade. | Separate the farm opportunity set from market clearing. Compare homogeneous and origin-differentiated goods. |
| [IFPRI IMPACT 3.6](https://cgspace.cgiar.org/items/4a89cd40-7e86-4392-88dc-464bde71a5b8) | Commodity markets interact with climate, crop and water models. | Pass feasible seasonal production responses into the economic solver and return the marginal value of water by location and time. |
| [IIASA GLOBIOM](https://globiom.org/introduction.html) | Spatially detailed land-use possibilities feed into regional product markets with endogenous prices. | Let farms change activity over time within land and investment limits. Retain fine spatial detail only where it changes constraints. |
| [FAPRI-MU stochastic baseline](https://fapri.missouri.edu/wp-content/uploads/2025/04/2025-Baseline-Outlook.pdf) | Multiple simulated paths expose outcomes hidden by a single central projection. | In offline research, compare outcomes across realized paths. Keep these analyses outside the running world. |

These systems offer different evidence about the right scale. A long-run global baseline can constrain aggregate quantities without explaining a local price at 4 p.m. A precise local clearing result can still depend on a poorly estimated external demand curve. Report both levels of uncertainty.

## 2. The smallest useful clearing model

Let r index regions, g commodities or grades, t settlement periods and e directed routes. For a single period, q denotes final consumption, y a vector of production and processing activities, f shipments measured at dispatch, and d disposal. Each activity has a vector of net outputs A, with negative entries for inputs. Let h be opening stocks available for use and s closing stocks placed into storage. For each region and product require

    h + A y + arrivals = q + departures + s + d.

All terms are in compatible physical units. A milling activity can consume one tonne of grain and produce flour, bran and measured loss. Bran then competes in a feed market. If feed is accounted for as an input to a livestock activity, it must not also be counted as final household consumption. A missing byproduct balance can create an apparently limitless profitable conversion.

Set a physical resource matrix R with rows for land, labor by window, water by zone, plant capacity and other scarce services. Restrict R y ≤ K. For each route, let w_g be the slot requirement per tonne of product g and require Σ_g w_g f_eg ≤ F_e. A shipment can occupy several slots if travel spans periods. An arrival equals the surviving fraction of an earlier departure, or a vector of grade transitions if condition changes. Track lost mass in a separate account. A broken road sets F to zero. A more expensive road changes the cost of using it.

### When an optimization gives market prices

Assume competitive firms, divisible goods, convex feasible technologies, private costs equal to resource costs, and consumers with quasilinear preferences over the modeled commodities and an outside numeraire. Let U_r(q) be gross willingness to pay and C_r(y) the variable resource cost. With fixed opening stocks, one-period net surplus is

    W = Σ_r [U_r(q_r) − C_r(y_r)]
        − Σ_e,g c_eg f_eg − Σ_r,g k_rg d_rg
        + value of closing stocks net of storage costs.

For a spot market, fix closing stocks in advance or give them explicit continuation bids. For the multistage model below the next period supplies their value. Never count both a continuation bid and the full future resale within the same objective.

A convenient regional benefit function is U(q) = aᵀq − ½ qᵀBq, with B symmetric positive semidefinite. Inverse demand is a − Bq. Costs can be linear plus a convex quadratic in activity. The resulting maximization over linear constraints is a convex optimization problem in the usual sense of maximizing a concave objective. Under these assumptions, the multipliers on regional balances support competitive prices. The central solve is a computational representation of decentralized price-taking decisions.

Write the balance as supply minus demand and attach multiplier p. Attach nonnegative λ to unused production resources and μ to unused freight capacity. Interior choices satisfy the following marginal tests.

- A consumer buys until marginal willingness to pay equals the regional price. At zero purchases marginal willingness to pay can be lower.
- An active producer’s output value net of input purchases equals marginal variable cost plus the value of scarce resources. An inactive activity cannot earn a positive marginal profit at those prices.
- A route with positive flow from origin i to destination j, survival σ and no time lag satisfies σ p_j = p_i + c + μ w. On an unused feasible route the left side cannot exceed the right side.
- A capacity rent is zero if capacity is slack. If a unit of the commodity can always be discarded at cost k, its price cannot fall below −k. A scarce disposal slot adds its own shadow cost.

These tests can be checked separately from the optimizing code. Suppose a tonne at origin costs $180, freight costs $20 and only 95% arrives in the quoted grade with no value for the remainder. A competitive, used, unconstrained route requires a destination price of $200/0.95, about $210.53/t. Comparing the raw $30.53 spread against $20 of freight would misclassify ordinary loss as market power.

Where a balance is an equality, its multiplier can be negative. A compulsory harvest with low demand, little storage and expensive disposal is one setting in which a negative farmgate price is coherent. Conversely, two identical warehouses can support many equivalent physical flow assignments at unique prices. Expose the range of allocations consistent with the optimum if the choice affects individual participants. A deterministic tie rule for replay is a distributional choice.

### When welfare maximization stops being valid

Arbitrary cross-price estimates may violate symmetry or concavity. Consumers with strong income effects can require explicit expenditure constraints and income recycling. Tariffs insert a wedge between the importer’s cost and the exporter’s receipt. An administered minimum price may require disposal, government purchases or rationing. In these cases write behavioral equations and market-clearing conditions directly as a mixed complementarity problem.

For a nonnegative shipment, use the pair

    f ≥ 0,   p_i + c + tariff + μ w − σ p_j ≥ 0,
    f × (p_i + c + tariff + μ w − σ p_j) = 0.

The pair allows trade to switch on and off without guessing which routes will operate. Keep tariff revenue in the government account and state who receives it. A freight bill that pays for fuel and labor is a real resource cost. A scarcity payment between residents reallocates surplus. Subtracting both as physical losses distorts policy comparisons. If households face significant budget effects, evaluate their compensating variation using an explicit expenditure model. A single integrated demand curve may then be a poor measure of welfare.

## 3. Substitution in production, consumption and trade

A cereal yield shock changes the value of competing grains, feed formulations, storage, land and imports. The response depends on where substitution is feasible. Estimate own-price and cross-price effects at the decision level actually modeled. A household elasticity for food expenditure is rarely suitable for a feed mill bidding for a specific grain.

For two substitute foods, consider inverse demands p₁ = 300 − 2q₁ − 0.5q₂ and p₂ = 250 − 0.5q₁ − q₂. Their slope matrix is symmetric with determinant 1.75 and positive diagonal, giving a strictly concave benefit function. At quantities (60, 80), prices are (140, 140). If supply of food 1 falls to 50 while food 2 can be supplied at $140, buyers demand 85 units of food 2. The new price of food 1 is $157.50. Holding food 2 fixed at 80 would instead predict $160. Substitution cushions the shock and uses five additional units of another supply chain.

On the production side represent a feed mill with several feasible input combinations satisfying a common product specification. A cheaper substitute can enter until a quality or handling constraint binds. This creates genuine kinks in residual demand. Land can switch between annual crops before planting. Once planted, retain the sunk area decision and allow only feasible changes to operations or abandonment. Model perennial expansion as a dated investment with immature cohorts and delayed returns. Treating perennial output as an instantly adjustable supply curve exaggerates the response to short-lived price changes.

For interchangeable grain use a common grade with explicit transfer costs. For products with preferences by origin, use a constant-elasticity composite. With positive origin weights α that sum to one and elasticity η greater than one, a convenient delivered price index is

    P = [Σ_o α_o p_o^(1−η)]^[1/(1−η)].
    q_o = Q α_o (p_o/P)^(−η).

Here Q is the desired composite quantity. The implied spending identity is Σ_o p_o q_o = P Q. With finite η several origins can trade despite different delivered prices. A named variety, certification or long-standing preference can motivate such a model. A missing bridge belongs in the feasibility constraints. Assigning a low substitution elasticity to mimic that bridge will usually misstate the value of repairing it. [US International Trade Commission research on Armington elasticities](https://www.usitc.gov/publications/332/ec200201a.pdf) is useful for understanding sensitivity to this assumption.

## 4. Expectations, storage and investment

Spatial arbitrage connects different locations. Storage connects dates. Let β discount the next settlement period, ρ be the fraction retained, k the per-unit storage charge paid today and v the marginal value of another storage slot. If storage is positive, competitive risk-neutral holders require

    β E_t[ρ p_next] = p_now + k + v.

If no inventory is carried, the discounted expectation can be lower. If the store is full, v may be positive. With uncertain retention correlated with prices, take the expectation of their product. A power outage can simultaneously reduce retention and increase the next price. Multiplying two unconditional averages would overstate the benefit of storage in that case.

The nonnegativity constraint matters. Future harvests cannot be borrowed physically to cure a shortage today. [Gustafson’s work on grain carryover](https://ageconsearch.umn.edu/record/157231/files/tb1178.pdf) and [Deaton and Laroque’s competitive storage model](https://www.nber.org/papers/w3439) motivate examining regimes with and without available stocks. Test whether the model reproduces observed stockouts, price spikes and spreads. The mere presence of a storage equation is weak evidence of realism.

### A two-date storage calculation

Let x be tonnes withheld now. The spot price becomes 150 + 0.30x. Next period has a normal harvest with probability 0.6 and a short harvest with probability 0.4. Conditional prices before release are $150 and $290. Each tonne released reduces the next price by $0.50. Retention is 0.98, β is 0.98 and k is $8. All inventory is released in the final period.

    E[p_next] = 206 − 0.49x.
    Discounted marginal benefit net of acquisition and storage
      = 0.9604 (206 − 0.49x) − (150 + 0.30x) − 8
      = 39.8424 − 0.770596x.

Without a capacity limit, storage reaches about 51.70 t. With only 30 t of space, the current price is $159 and the expected next price is $191.30. The marginal storage slot is worth about $16.72. Multiplying that value by the capacity of a proposed 40 t expansion would greatly overstate its benefit. After approximately 21.70 additional tonnes the marginal gain reaches zero. The area under the remaining linear gain curve is about $181.49 for this single decision.

At x = 0, storing becomes worthwhile only when the probability of the short harvest exceeds approximately 10.37%. This gives a participant selling its own forecasts a concrete test. A revised forecast that changes the probability from 8% to 9% changes no storage decision in this example. A revision crossing the threshold can be valuable, unless the store is already committed. If many firms receive it, the spot price adjusts immediately as they attempt to buy.

### What belongs outside the live exchange

In the live world, x is determined by the actual bids of inventory holders. The exchange observes the decision to withdraw grain, offer it for sale or pay for space. It need not observe a probability, a model of next season or a participant’s reason for storing. A warehouse can also sell a dated slot today. Its price records a trade between participants, with the associated obligation, even if both happen to be wrong about the future.

Researchers can compare this behavior to three models on private forks of the event history. None is a service supplied to participants.

1. **Recursive behavior.** Agents form expectations from currently available forecasts, lagged prices and inventories. Current plans enter the spot market. Realized prices and quantities update the next state. This is computationally inexpensive and exposes forecast mistakes, cycles and adaptation.
2. **Stochastic competitive benchmark.** Build a small scenario tree and maximize expected discounted surplus under the earlier competitive assumptions, with decisions shared by histories that are indistinguishable at the time. Lock planting before rainfall is revealed. Choose storage before next season’s price is known. With common beliefs and suitable risk-sharing assumptions, this gives a useful benchmark. Normalize each node’s raw dual by its probability and discount weight when the objective alone carries those weights and constraints are unscaled.
3. **Perfect foresight diagnostic.** Solve each realized future independently from the initial date. The extra expected value over the nonanticipating benchmark estimates the value of seeing the entire future under identical constraints. Keep these calculations outside live state, actor observations and settlement.

For offline rolling-horizon tests, use a continuation value learned from independently generated longer runs or a documented stationary approximation. Extend the horizon until near-term inventories and investment decisions stabilize. An artificial terminal liquidation can make any grain bin seem worthless, while an unlimited terminal buyer can make an otherwise wasteful stockpile appear profitable.

## 5. A 30% midseason irrigation cut across two regions

### The first tick after the district announcement

Region West has 100 ML left on its seasonal water allowance. A midseason order reduces that to 70 ML. Region East is unaffected. For this example, each additional tonne of saleable grain from West requires one ML of the remaining allowance. Existing planted area is fixed. The assumption is a local linear segment of an irrigation response, chosen to expose the price mechanism. A real crop response would vary with rainfall, growth stage and prior depletion.

At the announcement tick, the registry reduces remaining water rights. It does not immediately reduce grain in a warehouse. Participants may amend eligible future commitments, purchase grain elsewhere or wait. The following arithmetic concerns the eventual harvest market under the stipulated production responses. It can also be reproduced with firm dated orders backed by appropriate collateral. The running world never tells West what its harvest price will be.

Let Q denote regional consumption and X regional production, measured in tonnes. The schedules for this particular harvest window are

    West inverse demand = 300 − Q_W.   Marginal cost = 100 + X_W.
    East inverse demand = 230 − Q_E.   Marginal cost = 130 + X_E.

Freight costs $25/t in either direction, with at most 10 t available from East to West and no losses. Before the cut West produces and consumes 100 t at $200/t. East produces and consumes 50 t at $180/t. The $20 price difference cannot cover freight. A route can be operational and entirely unused in competitive equilibrium.

After the cut West can produce 70 t. At zero trade its price would be $230. East remains at $180. If East ships m tonnes, West’s price becomes 230 − m and East’s becomes 180 + 0.5m. The unconstrained shipment solves 50 − 1.5m = 25, giving 16.67 t. Only 10 t fit. East produces 55 t and consumes 45 t at $185. West produces 70 t and consumes 80 t at $220. The world balances at 125 t produced and 125 t consumed.

| Regime | West price | East price | Shipment east to west |
|---|---:|---:|---:|
| Before cut | $200 | $180 | 0 t |
| Cut with closed route | $230 | $180 | 0 t |
| Cut with limited route | $220 | $185 | 10 t |
| Cut with ample capacity | $213.33 | $188.33 | 16.67 t |

### What an extra unit of water or freight is worth

At the constrained solution, another ML in West produces a marginal tonne costing $170 and worth $220. Its local shadow value is $50/ML. Another tonne of freight capacity closes a $35 gap at a real cost of $25, giving $10/t of scarcity rent. At current prices, the 10 t shipment costs the West buyer $2,200, pays the East sellers $1,850, consumes $250 of freight services and leaves $100 for the owners of scarce slots. Assign those rents according to who holds the transport rights. A regulator that auctions slots and a railway that owns them can produce identical flows with different beneficiaries.

A full reversal of the drought would not be worth 30 × $50. Let r be the shortfall relative to 100 ML. For r from 0 to 5, no trade occurs and the water shadow value equals 2r. From 5 to 20, trade adjusts freely and the shadow value is (10 + 4r)/3. From 20 to 30 the route is full and the shadow value equals 2r − 10. Integrating the three segments gives $25 + $300 + $400 = $725 in economic loss. Without trade the loss is $900. Access to the limited route therefore recovers $175, exactly the integral of 25 − 1.5m from zero to 10.

This example gives two independent checks on an implementation. A finite perturbation near the constrained solution should recover the current marginal values. A series of larger perturbations should recover the nonlinear total. Both tests can pass even if the chosen allocation of freight rents is wrong. Audit the money postings separately.

In an open world a transport agent can observe repeated capacity auctions and decide to acquire another truck. Construction and delivery take time. The existing $10 rent applies to the next small unit under current conditions. It gives no guarantee of a future return. If three agents expand at once, the rent can disappear entirely.

## 6. A 48-hour cooling outage with perishable inventory

A district holds 100 t of perishable fruit when refrigeration fails. A backup facility can protect 40 t at a real incremental cost of $300 per tonne protected. The event lasts 48 hours in this experiment. At the start, the market sees only the detected fault and available bids. Operators receive actual measurements and repair updates at their release ticks. The scenario controller preserves the repair time privately until it occurs.

To make the economic example transparent, assume the following realized commercial outcomes at the end of the interval. Every protected tonne yields 0.90 t for fresh sale and 0.10 t for processing. Every exposed tonne yields 0.40 t fresh, 0.35 t processing and 0.25 t requiring disposal at $40/t. Only eligible produce can enter either sales channel. These illustrative proportions are neither operating instructions nor safety determinations. An actual implementation accumulates condition changes as time passes, tracks inventory by exposure history and allows partial rescue at intermediate ticks.

For x tonnes protected at the outset,

    Fresh supply A = 40 + 0.50x.   Fresh inverse demand = 1,500 − 10A.
    Processing supply B = 35 − 0.25x.   Processing inverse demand = 400 − 2B.
    Disposal D = 25 − 0.25x.   A + B + D = 100.

A processor can lose supply when refrigeration is restored, even as total edible volume rises. The marginal social gain from another protected tonne is

    0.50 p_A − 0.25 p_B + 0.25 × 40 − 300 = 177.50 − 2.625x.

At x = 40 the marginal value of more capacity is $72.50/t, with an unconstrained optimum near 67.62 t. Integrating from zero to 40 gives $5,000 of net economic gain. In a competitive market with independent owners of small lots and no uncertainty, every available slot would be used. With limited information at the dispatch tick the actual quantity depends on bookings, cash and beliefs. The calculation is an ex post benchmark for one realized event.

| Realized outcome | No backup | All 40 backup slots used |
|---|---:|---:|
| Fresh, processing, discarded | 40, 35, 25 t | 60, 25, 15 t |
| Fresh and processing prices | $1,100 and $330 | $900 and $350 |
| Combined seller receipts less real backup and disposal costs | $54,550 | $50,150 |
| Buyer surplus from the two demand curves | $9,225 | $18,625 |
| Combined net benefit | $63,775 | $68,775 |

Why do sellers lose $4,400 while total benefit rises? The lower fresh price applies to all existing tonnes. Buyers gain $9,400, more than offsetting the sellers’ loss. This table consolidates the backup operator with sellers. If the operator captures the full $72.50 slot rent on all 40 t, another $2,900 moves from producers to that operator. The physical result is unchanged.

Now give one owner control of all fruit and backup decisions. Its marginal revenue from fresh product is 1,500 − 20A and from processing is 400 − 4B. The derivative of its consolidated cash contribution at x = 0 is 0.5 × 700 − 0.25 × 260 + 10 − 300 = −$5. The derivative falls further as x rises. This owner would decline the rescue under these assumptions. A market with identical physical equipment and different ownership can waste 10 additional tonnes.

This counterexample marks a hard limit of competitive clearing. When a participant controls enough supply to manipulate price, its offer schedule may be strategic. Allow owners to withhold discretionary inventory and observe their actual offers. Use the price-taking calculation as a comparison. A strategic model could solve a Cournot quantity game under explicit demand beliefs, but concentration by itself cannot identify conduct. [Bergquist and Dinerstein’s experiment on agricultural intermediaries](https://pubs.aeaweb.org/doi/10.1257/aer.20171397) illustrates the value of observing responses to entry and cost changes.

## 7. Building and trying to disprove a calibration

### Reconcile quantities before estimating responses

Assemble a base-period balance by region, product and grade. [FAO’s food balance handbook](https://www.fao.org/4/X9892E/X9892e01.htm) provides a useful classification of production, imports, exports, stock changes and uses. Preserve marketing-year definitions and revisions. [USDA’s outlook process](https://ers.usda.gov/topics/farm-economy/commodity-outlook/usda-outlook-process) illustrates how supply and demand estimates are released over time. For a historical reconstruction, keep each release separate so a later revision cannot leak into a participant’s earlier information.

Surveys, shipment records and inventory reports rarely agree exactly. Reconcile their discrepancies by minimizing weighted squared adjustments to measured quantities subject to physical balances, nonnegative stocks and known capacity bounds. Give more uncertain series lower weights. Retain the raw values, adjustment size, source and confidence interval. A large unexplained residual warrants a separate unobserved-use category with a declared bound. Quietly assigning all residuals to waste would bias any estimate of refrigeration value.

Estimate resource budgets from [USDA ERS commodity costs and returns](https://www.ers.usda.gov/data-products/commodity-costs-and-returns), local engineering budgets and measured production histories. A separate estimate of marginal cost is essential. If a base-year farm uses almost its entire land allocation, many cost curves reproduce that point. [Howitt’s positive mathematical programming](https://academic.oup.com/ajae/article-abstract/77/2/329/48163) provides a route to calibrating activity models to observed choices. Check out-of-sample changes in acreage and input use. Perfect replication of the calibration year is only an accounting check.

At a base point (Q₀, P₀) with own-price elasticity ε below zero, a local inverse demand p = a − bQ has b = −P₀/(ε Q₀) and a = P₀ + bQ₀. Verify units and the price stage. [ERS international food consumption estimates](https://www.ers.usda.gov/data-products/international-food-consumption-patterns/documentation) provide household-level priors. Use separate estimates for processors or importers. Avoid extrapolating a local linear response to extreme shortages without testing alternative shapes.

### Test the spatial mechanism independently

Match price pairs by grade, location, delivery window, contract type and currency. Join freight evidence from the [USDA Grain Transportation Report](https://www.ams.usda.gov/services/transportation-analysis/gtr) and [refrigerated trucking series](https://www.ams.usda.gov/services/transportation-analysis/agricultural-refrigerated-truck-quarterly-datasets) to actual route availability. Include delays, spoilage, insurance and any measured transfer fees. [Barrett and Li](https://academic.oup.com/ajae/article-abstract/84/2/292/46717) distinguish spatial equilibrium from market integration. Observing correlated prices alone cannot establish either free arbitrage or actual trade.

Hold out contiguous seasons and entire transport corridors. Evaluate the following patterns separately.

- On active unconstrained routes, compare the distribution of loss-adjusted spreads with measured transfer costs. Persistent unexplained gaps suggest missing grades, power, costs or capacity limits.
- On unused routes, test whether the implied profit from a feasible shipment exceeds the error band. Repeated positive opportunities with no flow challenge the price-taking premise.
- At known closures and reopenings, compare the direction, size and delay of price transmission and shipment substitution. [Donaldson’s study of railroad access in India](https://www.nber.org/papers/w16487) provides an example of relating infrastructure changes to trade and welfare using historical variation.
- For inventory, test timing of stockouts, seasonal basis, drawdowns and price persistence. Compare with a seasonal naive rule. If a storage model only fits by assuming stocks that contradict warehouse measurements, reject that specification.
- Compare explicit search-cost interventions with a simple reduction in freight. [Bergquist, McIntosh and Startz’s Ugandan market experiment](https://www.aeaweb.org/articles?from=f&id=10.1257%2Faer.20241746) offers evidence that improved matching can change trade and prices. Where contacts explain outcomes better than costs and capacities, a decentralized relationship model deserves priority.

## 8. Operating the exchange in a persistent world

Advance the authoritative clock one tick. Apply completed deliveries, condition changes, external observations and expired reservations. Accept the eligible orders from the closing window. Freeze their quantities, rights, prices and payment limits. Clear the affected spot markets and dated contracts. Post cash, quantities, title transfers and obligations atomically. Publish eligible trades and private receipts. Everything else carries forward, including outstanding debt, unsold goods and damaged infrastructure. A tick with no trades can still change the state of fruit, water, crops and equipment.

For initial implementation use orders composed of price–quantity blocks and a linear transportation problem. Add convex quadratic responses for a background population only where calibration justifies it. Remove the corresponding background quantity when a participant takes over an enterprise. Otherwise its existing supply or demand will be counted twice. When a route takes several ticks, clear a dated forward delivery or a purchase of freight capacity now. Settle the goods upon the contracted arrival event. Never let a spot solve move goods instantaneously across a slow route.

Keep the exchange kernel independent of its host. Effect services can supply the tick journal, regional data and clearing implementation through [replaceable layers](https://effect.website/docs/v4/requirements-management/layers). A [SQLite-backed Durable Object](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) can accept orders and commit the results for one bounded market. A slower external solver can consume an immutable batch and return a proposed allocation with its input digest. Before committing, verify the version, balances, price conditions and resource limits. Reject stale solutions. A delayed computation must not grant the first connecting agent a free option to revise a closed bid.

Use the [OSQP description of primal and dual residuals](https://osqp.org/docs/solver/) as an example of numerical diagnostics for the quadratic benchmark. Record convergence status, maximum physical imbalance in native units, complementary slackness error and the objective gap where available. Compare tiny problems with hand solutions and an independent solver. For real settlement, round to declared lot increments with a feasible repair pass or solve an integer allocation directly. An extra tonne created by rounding is unacceptable even if a normalized residual is tiny. Indivisible facilities and startup costs can prevent a common linear price from supporting every dispatch. Specify any fixed compensation explicitly.

The participant interface can use [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) for reading released observations, listing accessible markets, placing an order, checking reservations and retrieving settlement receipts. Keep private orders, internal clearing sensitivities and future shock schedules outside public views. Publish only the prices, quantities and timing justified by each market’s rules. An agent wanting a price prediction can fit a model to the releases it actually received. Another can ignore prices and maintain a community reserve. Neither receives an official score.

For a first demonstration, show the same corridor immediately before the water cut, after actual harvest deliveries, and during the cooling failure. Let participants buy freight, change sales orders or establish processing capacity. Expose a timeline of realized flows and a reconciliation from each regional price to the cost of the marginal shipment. In a separate research notebook, replay the history with alternate capacities and ownership structures. The open world continues irrespective of how any researcher chooses to interpret those results.
