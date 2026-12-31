---
type: design
title: "Design 5 · A network of agricultural businesses under uncertainty"
status: draft
generated: {by: "process:codex"}
---
# Design 5 · A network of agricultural businesses under uncertainty

A family orchard can afford a pump, read tomorrow’s forecast and predict its water deficit almost perfectly. It still loses a crop if the irrigation district closes transfers, the only seller distrusts its promise to pay, or the bank values its receivables too late. An hour away, a cold store can save a truckload of fruit by sharing a repair estimate with a rival. The rival may use that information to book the last refrigerated trailer first.

Make those decisions the central problem in Acreworld. Each participant controls a business with limited resources, incomplete knowledge and a changing set of counterparties. A market exists wherever two parties can discover each other, agree on terms and complete delivery. Many markets will be thin. Some will never form. One of the most interesting policies may build a successful business without owning a hectare, simply by making other parties’ promises easier to verify.

The design is a partially observable stochastic game. Business decisions are decentralized. An authoritative simulation validates property, conservation and the timing of information. Small physical models determine the consequences of decisions on each asset. This separation lets a researcher vary a trading rule while keeping an orchard, a storm and a truck fleet physically identical.

All numerical examples below are synthetic, in simulated dollars. They are checks on mechanisms and arithmetic. Their prices, loss fractions, risk distributions and contracts are assumptions. No example purports to reproduce a jurisdiction’s rules, establish a safe handling threshold or predict returns on a real farm.

## 1. Why a network is worth the complexity

A policy for a single enterprise can treat a quote as an external input. An agricultural economy needs to explain who made the quote, how long it will hold and what happens if everybody accepts it at once. The empirical literature gives useful challenges for this design.

- In Kerala’s fisheries, mobile service adoption was associated with a marked reduction in price dispersion and waste. Boats and wholesalers could act on better knowledge of where to land fish. [Jensen’s study](https://academic.oup.com/qje/article-abstract/122/3/879/1879540) motivates an experiment in which a vessel can change destination while there is still time.
- In a randomized study covering 100 villages in Maharashtra, an agricultural SMS service had small effects on some decisions and no statistically significant average effect on several outcomes including prices received. [Fafchamps and Minten](https://academic.oup.com/wber/article-abstract/26/3/383/1672216) motivate a second case in which growers learn a price but have little bargaining power or transport flexibility.
- In a Kenyan experiment, seasonal credit altered grain storage and local market outcomes. The researchers varied the density of loan offers to measure effects beyond borrowers. [Burke, Bergquist and Miguel](https://academic.oup.com/qje/article-abstract/134/2/785/5266398) suggest that a loan can change the opportunity it was meant to exploit.
- A shock to Kenyan rose exports revealed an unusual relationship between the history of buyer ties and deliveries. The strongest protection under stress did not simply go to the oldest tie. [Macchiavello and Morjaria](https://www.aeaweb.org/articles?id=10.1257%2Faer.20120141) make relationship age a useful variable to measure without giving every older link an automatic advantage.
- In another Kenyan experiment, inducing entry among agricultural intermediaries did little to prices in that setting. [Bergquist and Dinerstein](https://pubs.aeaweb.org/doi/10.1257/aer.20171397) show why counting traders alone is an incomplete measure of rivalry.

These studies differ in product, geography, period and identification strategy. Use them to set competing hypotheses. It would be a modeling error to import one study’s estimated markup, another’s information benefit and a third’s credit response into a single representative farm. An especially strong result would reproduce the **difference** between the first two settings through observable differences in mobility, timing and feasible alternatives.

## 2. State, agency and what counts as an edge

### The economy at an instant

Let the latent state at decision boundary t be

    X(t) = [G(t), B(t), L(t), J(t), C(t), Z(t), Q(t)].

G contains typed links and resource capacities. B is the collection of balance sheets and financing limits. L identifies physical lots, locations, ownership, condition and lineage. J is the calendar of work in progress. C contains contracts, obligations and claims. Z contains weather, asset states, biological stocks and external demand. Q is a queue of future deliveries, inspection results, messages and settlements. Reserve the simulator’s event schedule for the evaluator. Seeing a future failure timestamp would be an extraordinary information advantage.

An agent controls one legally or operationally distinct principal. Splitting a farm into a treasurer, a crop planner and a dispatcher gives three policies access to the same accounts under different mandates. They compete for one spending limit. A cooperative can own a truck, retain earnings and invoice members. Its members remain separate principals with their own liabilities. A leased facility has an owner, an operator, a reservation holder and possibly a different custodian of the goods inside.

Separate the following links. The same pair of actors may have several simultaneously.

| Link | State carried by the link | How it changes |
|---|---|---|
| Transport or utility | Direction, expected duration, loss model, service calendar, capacity, booking rules | Construction, maintenance, blockage, power loss, repair |
| Product or service contract | Eligible lots, grade schedule, terms, delivery window, payment priority | Signature, performance, amendment, dispute, settlement |
| Commercial relationship | Known contacts, previous terms, private delivery history, cost of contacting again | Introduction, successful trade, broken promise, lapse |
| Financing | Counterparty limit, pledged collateral, maturity, balance, priority | Underwriting, utilization, payment, revaluation, default |
| Information | Subject, audience, precision, latency, expiry, redistribution rights | Purchase, revocation, device failure, relay, correction |
| Governance | Membership, voting rights, access quota, surplus distribution | Admission, ballot, annual review, exit |

A two-hour route is an opportunity to move goods. A slot on that route is a scarce service. A promise to sell goods at the destination is an obligation. A transfer of title is a change of owner. Record all four independently. This single distinction prevents common exploits such as selling the same pallet while it is in transit or treating a signed sale as immediately spendable cash.

### Initial conditions that leave room for discovery

Start a compact experimental district with 12 farms, two packhouses, one processor, three transport firms, two wholesale buyers, one bank, one sensor provider and an irrigation operator. Give each farm two contacts drawn with probability decreasing in travel time and increasing in product compatibility. Assign one known emergency buyer with low willingness to pay only in the easy scenario. In the difficult version a grower can lose an entire perishable lot while searching for an outlet.

Construct transport from actual or synthetic travel times separately from contact links. Sample larger operations with more equipment and potentially larger debt service. Draw district-wide weather, local disturbances and common utility dependencies before the episode. A fleet of nominally independent stores on the same feeder has little redundancy during an outage. Keep operator identity and physical location distinct so that a merger changes bidding incentives without moving a warehouse.

A practical starting graph should contain at least one alternate physical path, one missing business connection that can be formed, and one persistent bottleneck. Keep disconnected cases as a separate stress test. Generate several graphs matching the same aggregate commodity flows. This exposes how much any conclusion relies on ties the researcher has never observed.

### Local histories and time

Principal i sees an observation sampled from its permissions and the state,

    o_i(t) ~ O_i[ X(t), purchased feeds, equipment, disclosure rules ].
    h_i(t) = (h_i(t−1), prior action, received observations, receipts).
    a_i(t) ~ π_i[ h_i(t) ].

A policy may infer almost anything from its own history. It may learn a shortage from rejected offers or infer a neighbor’s harvest from queues visible at a weighbridge. It cannot read a competitor’s financial statements or hidden route reservations unless a rule grants access. An action mask can reveal a secret just as effectively as a query. Show whether the caller owns a valid truck. For a rival’s private inventory, require a quote request with an ordinary commercial response.

Use an event calendar with elapsed physical time. Climate can evolve in minutes, a route in hours, cash in days and a new orchard over years. Reevaluate a policy when its next decision window opens or a subscribed event arrives. For comparisons expose fixed daily or hourly control intervals with bundles of pending events. A model that makes more API calls in an interval receives no extra simulated time.

## 3. The rules that make trade executable

### Search, offers and commitment

A principal can list a public offer, solicit a private quote, join a pool, pay for an introduction or try a known contact. A listing can be indicative, firm with reserved capacity, or contingent on a named event. Quotes carry a product definition, unit and moisture basis where relevant, location, lot restrictions, minimum fill, divisible increment, expiry, payment date, inspection rule, liability limits and delivery obligation. The interface should display the delivered cost and the allocation of risk next to the headline price.

A seller can quote several parties using indicative terms. A firm quote consumes an exclusive reservation or references a common pool whose simultaneous allocation rule is visible. For the first release, forbid contingent cycles. A carrier can promise transport conditional on a sale only if the sale and transport are in one atomic bundle. Later versions can support option chains with collateral. Otherwise a participant can tie up every route using costless promises.

Within each decision window, apply scheduled events, release observations, close submissions, resolve offers, reserve resources, execute due work and then post receipts. Reject a stale asset version before changing any balance. For simultaneous ties, use a precommitted random ordering keyed to the window and verified principal. Splitting a bid into a thousand lines must confer no extra lottery tickets. Publish fills after the window closes. Determinism means identical replay with identical seeds and actions. It need not give the alphabetically first farm permanent priority.

### An explicit clearing mechanism

Use a small sealed batch for standardized, divisible products. Each buyer submits a delivered value b per unit and a cap. Each seller submits a minimum net receipt a. A candidate path p adds a verified unit cost c for transport, loss allowance and fees expressed in the same delivered unit. To keep the core mechanism auditable, first require fixed grade, known conversion and no contingent quality claims. Let x_p be units allocated along a feasible seller–route–buyer path.

    maximize  Σ_p x_p (b_p − a_p − c_p)
    subject to
      Σ_{p using lot l} α_lp x_p ≤ available inventory_l
      Σ_{p using slot e} β_ep x_p ≤ remaining capacity_e
      Σ_{p serving buyer i} x_p ≤ requested quantity_i
      Σ_{p serving buyer i} x_p (b_p + separately billed charges_p) ≤ secured funds_i
      x_p ≥ 0.

Here α includes input units required per delivered unit and β includes slot time or space. If b is already all-in, separately billed charges are zero. Reserve at the bid ceiling to ensure affordability before allocation. Release the excess after pricing. This conservative rule can exclude feasible trades. A second round with remaining resources can quantify that loss.

For positive reported surplus, pay the seller a + (b − a − c)/2 per delivered unit. Pay the carrier c. Charge the buyer their sum. For cent rounding, round the total seller payment toward its ask and give any remaining cent to the buyer. The broker receives only a published fee already inside c. This mechanism balances payments exactly, permits different prices for apparently similar goods and invites strategic bids. A bidder can shade its stated value. An incumbent can withhold capacity.

Use this linear program as the bounded benchmark. For a fast first implementation sort feasible paths by reported surplus, allocate until one constraint binds and repeat. This greedy algorithm can be inefficient when paths share resources. With two sellers and two buyers each capable of trading a single unit, suppose the surplus matrix has rows [10, 9] and [9, 0]. Greedy earns 10 while the cross assignment earns 18. Log the gap against an exact solve on small batches. Allow indivisible loads only in a separate integer benchmark, or handle them through bilateral quotes.

The exchange sees submitted bids and verified reservations. It never optimizes true private values. Even the classic bilateral private-value case places limits on simultaneous efficiency, incentive compatibility, voluntary participation and budget balance under overlapping distributions. [Myerson and Satterthwaite](https://www.cs.princeton.edu/courses/archive/spr08/cos444/papers/myerson_satterthwaite83.pdf) explain the benchmark impossibility. Keep a full-information planner as a diagnostic upper bound under matching constraints. Calling the gap entirely a failure of learning would confound information, incentives and algorithmic approximation.

### Relationships that can be worth protecting

Start each buyer with a private estimate of the probability that a supplier will perform in a specified context. A transparent baseline counts comparable obligations met and missed with a beta prior. With prior counts 2 and 2, eight successes and two failures yield a mean of 10/14. Conditional on that estimate, a buyer receiving $900 of contribution if delivery succeeds and losing $600 otherwise expects about $471.43. A guaranteed alternative contributing $450 is close enough that one more comparable failure changes the choice. The posterior becomes 10/15 and expected contribution falls to $400.

Keep separate histories for on-time supply, accurate grades and timely payment. Count one supply commitment once even if it generates 50 scan events. Distinguish a verified area closure from a discretionary diversion. A buyer observes only selected deals, so a raw success ratio is biased by which offers it accepted. Evaluate a more ambitious policy using a hierarchical model conditioned on product, route, load, buyer requirements and shared disturbances. Never give it the supplier’s actual hidden intention.

Suppose diverting a shipment pays $360 extra today, a collectible penalty costs $90, and losing the relationship forfeits $100 of expected incremental contribution each quarter for four quarters. At a quarterly discount factor of 0.95 the continuation value lost is about $352.44. If termination is certain, performance beats diversion by $82.44. At a termination probability of 0.5, diversion beats performance by $93.78. This calculation gives the agent a reason to care about future business without a hand-authored reputation reward. In a short contest, a fixed final date creates a strong incentive to defect. Test a random continuation horizon and report sensitivity to the terminal valuation of relationships.

## 4. What gets produced, damaged, financed and settled

A local production model takes a schedule of completed inputs and an initial physiological or inventory state. It returns quantity by grade, byproducts, withdrawals, energy, waste and next-period stocks. A crop model can use soil water and development stage. A milk collection model can use successive deliveries into a constrained tank. A fishing enterprise can use uncertain landed quantity, voyage time and berth access. Market code consumes the same lot and service records. It does not need to know whether a tonne came from a tree or a trawler.

For each lot, enforce opening stock plus receipts and production equal to transfers out, use, measured loss and closing stock. Record conversions on a consistent basis. Wet mass may fall during drying while dry matter is conserved. A packed unit can move between custodians without a sale. The [GS1 EPCIS implementation guidance](https://ref.gs1.org/guidelines/epcis-cbv/2.0.0/) provides useful distinctions among observations, aggregations and transformations, including sensor evidence during distribution.

On acceptance of a delivery, the seller records a receivable and the buyer records a payable. Move inventory and recognize the relevant costs under the scenario’s title rule. On payment reduce the receivable and payable and move cash. Deposits and restricted collateral remain distinct from income. In an insolvency, freeze new unsecured obligations, settle pledged claims up to the collateral’s realized value, apply a published order to the residual and charge losses to claimants. Audit that a buyer’s forgiven liability is matched by a creditor’s loss. Keep a simple synthetic priority schedule separate from any legal claims.

Close the boundary of the model explicitly. Households consume final goods according to a downward-sloping demand schedule with income and seasonal shocks. Imported fuel and machinery arrive along capacity-constrained routes at externally specified opportunity cost. Outside buyers have finite bids and a transport calendar. Track net transfers to and from these accounts. A region can earn export revenue, but it cannot create money by selling the same output around a ring of subsidiaries.

A grower’s objective is discounted distributions to owners minus capital injections plus residual equity at the evaluation horizon. Mark residual inventory using feasible liquidation bids with depth, freight and deterioration. Subtract debts, unrealized commitments and expected default losses. If an asset is sold in the liquidation calculation, exclude any overlapping going-concern valuation. Give a separate score for unserved final demand, physical waste, water use, insolvency and income dispersion. Summing firm revenue across all stages rewards extra intermediaries. For welfare comparisons integrate final willingness to pay over quantity delivered and subtract real production, transport and external costs once, using a declared geographical boundary.

## 5. Matched shock A · A 30% midseason irrigation cut

### A drought becomes an allocation problem

In the synthetic district, each of an orchard and an annual crop farm expects 100 megalitres (ML) of remaining seasonal allocation. One ML is 1,000 m³. Midseason the district revises each remaining seasonal allocation from 100 to 70 ML. Past withdrawals stand. Permanent shares are unchanged. Record a 60 ML decline in the combined future supply. The operator’s physical delivery schedule and conveyance constraints still apply.

This is a deliberately simplified shock. In Victoria, for example, seasonal determinations act on water shares and trade between zones can be constrained. [Victoria’s seasonal allocation explanation](https://www.water.vic.gov.au/our-programs/water-monitoring-and-reporting/current-water-snapshot) and the [Victorian Water Register’s trading opportunities](https://www.waterregister.vic.gov.au/water-trading/market-insights/trade-opportunities) motivate independent records for shares, current allocations and permission to transfer. [ABARES research on carryover](https://www.agriculture.gov.au/abares/research-topics/water/benefits-of-carryover-in-the-southern-murray-darling-basin) motivates a variant where water left unused today can have value next season.

The orchard estimates that restoring its first 20 ML protects $500 per ML of contribution, including discounted effects on next season’s trees. Its last 10 ML protect $250 per ML. The annual crop farm can give up its first 20 ML at $100 per ML in foregone contribution by concentrating irrigation on its best acreage. A further 10 ML would cost $320 per ML. All values are net of ordinary pumping and harvest expense. The two farms’ actual assessments are private.

Assume approved trades cost $20 per ML in real delivery and administration resources, with no additional water loss in this example. The orchard bids $420 delivered, the annual grower asks $150 net and the link can move 20 ML. Each farm has sufficient funds for its reservation. The midpoint rule pays the seller $275 and charges the buyer $295 per ML. At a second buyer bid of $240 and second seller ask of $360, a further trade would fail even with spare capacity.

| Outcome relative to the cut with no trade | Orchard | Annual crop farm | District service |
|---|---:|---:|---:|
| Remaining water after transfer | 90 ML | 50 ML | 140 ML delivered |
| Gross change in production contribution | +$10,000 | −$2,000 | $0 |
| Cash for allocation and transfer | −$5,900 | +$5,500 | +$400 |
| Net change after service resources | +$4,100 | +$3,500 | $0 |

The combined gain is $7,600. Both farms can benefit while total production in the annual crop falls. A downstream feed mill may face higher input costs. Its response can raise the annual grower’s reservation value in the next round. The calculation isolates the first transfer. Once feed buyers and alternative suppliers respond, recompute the district’s full outcome.

### What makes the result fragile

With $6,300 available for the bid ceiling, only 15 ML clear in the first round. The buyer ultimately pays $4,425 in that round. Another $1,875 becomes available when the excess reservation is released. A single closing window loses five feasible ML worth $1,900 in combined contribution. An opening for a second round or a short line of credit might recover part of that. At unchanged bids and whole ML increments $1,875 funds four further units at the $420 ceiling, leaving one unfilled until another release. This is a test of the clearing rule as much as a test of borrowing skill.

Now replace the transferable allocation with a district rotation that forbids reassignment. A successful service business might provide a temporary pumping slot where hydrologically feasible, buy the annual grower’s contracted output elsewhere, or finance different harvest plans. No private contract may manufacture a water right. In the carryover version, a grower can value retained water above its immediate production contribution. In a collective system members instead vote on priority rules and cost sharing before the season. Preserve the 140 ML cap in every version.

For evaluation, pair the same weather, initial allocations, crop states, financing and preexisting contracts across institutions. Record delivered volume by week, unfilled slots, accepted and rejected bids, actual opportunity costs, feed contract performance, borrowing spreads, orchard condition next year and the share of gains captured by each party. An apparent rescue that sacrifices the next season’s productive capacity should fail a multiyear comparison.

## 6. Matched shock B · A 48-hour cooling outage

### A physical failure becomes a contest over time

A packhouse has 10,000 kg of graded fruit waiting for pickup. Its cooling system fails for 48 hours. The evaluator knows when service will resume. The manager sees a fault alarm, a technician’s uncertain repair estimate and only some pallet readings. A competing shipper can book the same backup trailer. The decision must be made before the technician completes the diagnosis.

The quality model maintains a hidden condition state for each pallet. At each interval, a transition matrix conditional on measured exposure, handling and prior condition moves mass among grades or into loss. Rows sum to one. Estimate separate transitions by commodity and packaging, with correlated uncertainty within a shipment. An observed temperature excursion informs the quality estimate. Independent inspection determines commercial acceptance under the scenario. Any safety exclusion is a hard constraint, with no sale or diversion of excluded goods.

[Experimental observations of packaged strawberry quality](https://www.sciencedirect.com/science/article/pii/S2214289425002492) illustrate why multiple attributes should be measured. [USDA’s delivery guidelines](https://www.ams.usda.gov/rules-regulations/paca/good-delivery) illustrate how contract language matters when interpreting inspection evidence. The following two grade distributions are fictional endpoints for arithmetic tests, independent of any real commodity’s safety or shelf life.

| Scenario for each kg | Grade A at $2.40 | Grade B at $0.80 | Loss costing $0.20 |
|---|---:|---:|---:|
| Protected through the outage | 80% | 15% | 5% |
| Exposed for the outage | 20% | 50% | 30% |

Protected inventory contributes $2.03/kg after disposal. Exposed inventory contributes $0.82/kg. With no backup the lot returns $8,200. A trailer can protect 6,000 kg for $3,600 plus a fixed $500 mobilization cost. Its protected portion returns $12,180 and the other 4,000 kg return $3,280. After transport the packhouse receives $11,360, a gain of $3,160. Protection of the entire lot without emergency charges would have returned $20,300. Saving $3,160 leaves a substantial residual loss.

Distinguish cash from resource costs. If the carrier incurs $2,900 in real costs and captures $1,200 in margin, the integrated gain before displacement is $4,360. If assigning that trailer elsewhere would have produced $3,000 of net additional contribution, this rescue adds $1,360 relative to that alternative. Count the sacrificed alternative only once. If those goods were going to the same buyer, release both lots through its finite demand curve and recalculate realized prices.

### A telemetry business with a break-even price

Before a precise alarm arrives the operator assigns a 20% probability to the long outage. In the other state cooling returns immediately and emergency dispatch offers no benefit. Without further information, booking earns an incremental 0.2 × $7,260 − $4,100 = −$2,648 in expectation. Declining the booking sets the baseline incremental payoff to zero.

A diagnostic service can send a signal before the slot expires. Its sensitivity for the long outage is 90% and its false-positive rate is 10%. A positive arrives with probability 0.18 + 0.08 = 0.26. Conditional on that signal the chance of a long outage is 0.18/0.26, about 69.2%. Booking is worthwhile above $4,100/$7,260, about 56.5%. A negative signal leaves a probability of 0.02/0.74, about 2.7%, so booking only after a positive is optimal for a risk-neutral operator with secured capacity.

Expected gain before buying the diagnostic is 0.18 × $3,160 − 0.08 × $4,100 = $240.80. A $200 service adds $40.80 per decision. Perfect information would be worth 0.2 × $3,160 = $632. The difference bounds what a more accurate service could add under these assumptions.

Now let the trailer be available only half the time when the signal arrives, independently of failure. A denied booking incurs no charge. The same service is worth $120.40 before its $200 price. At that price the operator should decline it. If capacity is most likely to disappear during a common grid failure, estimate availability separately by failure state. A guaranteed option on the trailer could be more valuable than a more accurate thermometer.

The signal provider can sell priority access, a public warning or a report with an evidence trail. Selling the same early warning to ten firms may destroy the priority advantage. To keep this effect endogenous, let subscribers respond to the same underlying fault, let firms reserve scarce capacity and allow the carrier to update future prices after seeing demand. Measure provider profit and district waste together. A highly profitable private alert could merely change which farm takes the loss.

### What the two shocks separate

| Question | Irrigation cut | Cooling outage |
|---|---|---|
| Which assets are scarce? | Seasonal allocation, route permission, pumping time, finance | Trailer capacity, verified remaining quality, repair time, buyer slots |
| Which information can change the decision? | Future water value, tradable balance, confirmed district schedule | Probability of long outage, booking deadline, condition evidence |
| Where can gains be transferred without improving output? | Scarcity rents and credit spreads | Priority fees, insurance indemnities and fault claims |
| What can a static farm optimizer miss? | The other grower’s willingness to adapt and the mill’s price response | Simultaneous reservation attempts and the displaced shipper’s loss |

Both shocks can be imposed on the same economy. The orchard’s emergency loan then consumes a bank limit that might otherwise finance a refrigerated carrier. A farm that protected more fruit through drought can enter the outage with a larger vulnerable inventory. Run each shock alone, both together and neither. For any outcome Y, report the interaction Y(both) − Y(drought) − Y(outage) + Y(neither). A negative interaction in district surplus measures a combined loss beyond the two individual effects under the matched scenarios.

## 7. Business models that make different skills pay

### Grain storage, warehouse receipts and liquidity

A farm owns 80 tonnes at harvest. Immediate sale at $200/t yields $16,000. By storing, it expects to sell 78.4 tonnes after a 2% quantity loss. Storage and handling cost $800. A $10,000 working-capital loan due at sale carries a $400 financing charge. At $230/t the farm receives $18,032, or $16,832 after incremental charges, a nominal advantage of $832. The break-even delayed price is $17,200/78.4, about $219.39/t. This comparison assumes no other opportunity cost on the farm’s retained capital. A farm needing more than $10,000 immediately may still have to sell part of the grain.

When half the region borrows, today’s supply falls and later supply rises. At $212/t later, net proceeds are $15,420.80. Comparing this with the original $16,000 is a useful sensitivity calculation. For an equilibrium comparison use the new immediate price too. Let the warehouse issue one uniquely identified receipt per pledged quantity and prevent another lender from taking the same priority. If grain is sold against the receipt, the lender receives the outstanding secured amount first under this synthetic contract. The loan principal cancels in the profit comparison but remains critical to the timing of cash flows.

### Dairy collection and collective pricing

Consider a stylized pool with 60,000 kg going to one use at $0.55/kg and 40,000 kg to another at $0.35/kg. The combined gross proceeds are $47,000. Deduct $3,000 in collection costs and pay $0.44/kg across members of equal tested quality. A farm delivering 8,000 kg receives $3,520 regardless of which plant was on its route. If a plant closure shifts 20,000 kg from the higher-valued to the lower-valued use, pool proceeds fall by $4,000 and the same farm receives $3,200. A distant closure can therefore change its incentive to finance local backup capacity.

Under individual destination pricing the displaced farms would bear more of the loss. Let members vote on the common fund, impose explicit eligibility dates and compare incentives to exit after observing prices. [USDA milk marketing order statistics](https://www.ams.usda.gov/resources/marketing-order-statistics) and [USDA’s illustrations of pooling and depooling](https://www.ams.usda.gov/sites/default/files/media/FMMO_MIG_291.pdf) offer institutional reference points. Actual order formulas involve additional adjustments. The example is a cooperative revenue-sharing rule only.

### Contract production, fishing and equipment services

In one setting a grower owns the output and signs a marketing agreement. In another an integrator owns the inputs and output and pays a service fee for work performed. [USDA ERS distinguishes these arrangements](https://www.ers.usda.gov/topics/farm-economy/farm-structure-and-organization/farm-structure-and-contracting). Move inventory, quality exposure and sale authority to the party named in the contract. Measure how a contractor’s willingness to finance specialized equipment changes when renewal becomes uncertain. An independent operator can rent the same equipment to multiple farms if cleaning, travel and scheduling constraints are satisfied.

In a fishing or aquaculture district, landed volume and grade meet finite berth, ice, processing and freight capacity. A broker can sell verified destination quotes, a service boat can guarantee a visit window, and a cooperative can fund reserve cold space. Compare a harbor where vessels can redirect cheaply with a site whose output must use one collection route. Keep identical information accuracy. The opportunity to act should account for much of the difference in the value of the feed.

## 8. Calibration, experiments and ways this design can fail

### An explicit evidence hierarchy

First fit what can be measured outside the game. Estimate travel times, volume seasonality, typical shipment sizes, price ranges, delivery reliability, meter error and invoice delays. Separate unit, grade, freight basis and delivery location before comparing prices. Treat commercial contacts, subjective beliefs and counterfactual offers as latent. A record of completed trades disproportionately represents successful searches.

| Evidence | Calibration use | What it cannot identify alone |
|---|---|---|
| [US Census Commodity Flow Survey](https://www.census.gov/programs-surveys/cfs.html) | Shipment weight, commodity, mode and distance distributions within surveyed industries | A complete graph of individual farms, informal routes or exclusive private ties |
| [USDA refrigerated trucking datasets](https://www.ams.usda.gov/services/transportation-analysis/agricultural-refrigerated-truck-quarterly-datasets) | Regional rates and origin availability over time | Which shipper would win a specific emergency slot |
| [USDA specialty crop reports](https://mymarketnews.ams.usda.gov/general-resources/Specialty-Crops) | Market, origin, date, pack and grade differences | A binding quote to a particular farm or the price of rejected fruit |
| [Victorian allocation trade prices](https://origin.waterregister.vic.gov.au/water-trading/market-insights/allocation-trade-prices) | Zone-level price and volume dynamics after filtering transfer categories | Unobserved reservation values and all denied applications |
| [USDA ERS concentration research](https://ers.usda.gov/publications/106794) | Plausible ownership structures and questions about local market definition | A universal relationship between market share and profit margins |

Next collect consenting partner records under a data-use agreement. High-value records include rejected tenders, alternative quotes, failed pickups, stale sensor periods, negotiated adjustments and the dates when parties first learned of a problem. Anonymize firms consistently across transactions so a repeated tie can be measured. Keep raw identities and precise farm locations out of public episodes. Publish synthetic districts with disclosure tests for rare combinations of location, shipment size and timing.

Fit the least identified behavioral parameters last. Let m be a vector of observed moments including repeat-buyer share, delivery delays, route utilization, quality discounts, payment duration, seasonal spreads and exit frequency. Simulate K districts per parameter vector θ and compute

    D(θ) = [mean_K m_sim(θ) − m_data]ᵀ W [mean_K m_sim(θ) − m_data].

Choose W using uncertainty estimated across independent regions or seasons, with regularization for nearly redundant moments. Report the family of parameter sets within a declared tolerance. If high search costs and low truck availability explain the same price differences, use failed contacts and vehicle logs to discriminate or publish both counterfactuals. A narrow confidence interval conditional on a single invented contact graph is misleading.

### Trials that expose mistaken explanations

Freeze parameter fitting before evaluating held-out regions and entire seasons. Separate experiments with fixed opponent policies from those where all firms learn. In the first, the result measures a unilateral opportunity. In the second, measure who keeps the gain after responses. Repeat a third time against a population containing unfamiliar policies, including conservative operators that avoid taking unsecured credit. A profitable strategy against one programmed buyer may be exploiting an artificial habit.

1. **Information and mobility.** Randomize signal access by connected district, then vary the fraction of eligible recipients within districts. Cross this with permissive or constrained routing. Compare matched-grade price dispersion, waste, net producer income and displacement of untreated firms. If an alert improves a decision after every available route and offer has expired, inspect the event clock for information leakage.
2. **Credit saturation.** Vary the fraction offered loans while holding weather, storage efficiency and final demand fixed. Measure both harvest and later prices. Under closed regional demand and a binding physical supply change, prices that never respond suggest that an outside buyer or fixed quote is silently absorbing the shock.
3. **Reliability and relationship age.** Introduce a temporary supply disruption after several trading seasons. Track survival of ties by age, prior volume, outside opportunities and enforceability. Estimate the age pattern on contracts outstanding before the shock. If the pattern appears only because the code awards tenure bonuses, discard the behavioral claim.
4. **Market power and entry.** Add a new buyer, then separately add transport to an existing distant buyer. Compare farmgate margins, final prices and processor utilization. A nominal entrant sharing the dominant firm’s only route may offer little competition. Measure the feasible alternatives at the time of sale.
5. **Recovery and resilience.** Compare reserve capacity, alternate contacts, verified alerts and additional credit at equal annualized cost. Record time to restore service, deepest working-capital deficit, forgone grade-adjusted output, defaults and the poorest quartile of farm outcomes. A rapid recovery that leaves several producers insolvent is a materially different result from broad recovery.

Use paired random shocks indexed by district, asset, event type and physical time. An extra message must not advance the random stream for tomorrow’s rainfall. Estimate uncertainty across independent districts or seasons, preserving common shocks inside each unit. Start with a pilot to estimate variance, choose a minimum economically meaningful difference, then fix replication counts and the primary metric before comparing policies. Report confidence intervals and effect sizes alongside the frequency of catastrophic loss. Do not count invoices from the same outage as independent trials.

### Adversarial checks and retirement criteria

Attempt to sell the same lot twice, pledge it twice, issue conflicting carrier reservations, resubmit a paid invoice, spoof a rival’s reputation through affiliates and create a circular sale at a high price immediately before scoring. Trace every asset to a source and every credit to a debit. Value related-party trades against independent executable demand. Set zero tolerance for duplicated property or settlement.

Replay an episode with future events removed and compare all observations up to the cutoff. Disturb a private account with no observable consequences and confirm other agents’ histories stay fixed. Check whether tool errors, order identifiers, response sizes or reward streams accidentally disclose competitors’ positions. An offline critic may observe complete state during training. Run the final decision policy in the same restricted interface as a new entrant.

Retire a behavioral module if it fails to improve held-out predictions over a simpler rule across plausible parameter sets, or if an intervention’s sign depends entirely on an unobserved network assumption. Keep the latter as an exploratory scenario with explicit uncertainty. The strongest reasons to abandon this design would be evidence that most outcomes are insensitive to which firms can transact, or that reliable counterparty and timing data cannot be obtained at the scale needed for the intended claim.

## 9. A feasible Acreworld implementation

Keep the economic model in a deterministic TypeScript transition function. Its inputs are the prior checkpoint, dated external events, signed actor intents, ruleset version and random keys. Its outputs are a new checkpoint, postings, observations and a replay digest. Use integer currency subunits, explicit physical unit scales and checked bounds on products of quantity and price. Sort equal-time changes by declared economic rules. Wall-clock promise completion order cannot choose the winner of a trade.

Wrap storage, event scheduling, policy evaluation and dataset access in Effect services. [Effect’s layer model](https://effect.website/docs/v4/requirements-management/layers) allows the same interfaces to be supplied by an in-memory benchmark or a deployed Worker. Treat rejected trades, expired offers and insufficient funds as ordinary domain outcomes. Treat corrupted state or an unbalanced journal as fatal to that transition. A retry may redeliver a request, so persist its identity and original receipt together.

Use one SQLite-backed Durable Object per bounded district for the first hosted version. That keeps all reservations and ledger postings for a batch within one transactional authority. [Cloudflare documents the storage boundary](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) and [at-least-once alarm execution](https://developers.cloudflare.com/durable-objects/api/alarms/). Persist the next due simulation time and a processed-window key. A repeated wakeup should read an already closed window and advance only when another is due. Keep external inference outside the transaction. Missing responses fall back to an actor’s predeclared standing policy.

Expose a small [MCP tool interface](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) with operations to read a permitted history, inspect an offer, submit a bundle, obtain a receipt, procure data and challenge a grade. Authenticate the principal outside the language model. Validate units, actor scope, budget ceiling, expiry and idempotency on the server. Treat free text from brokers as untrusted market content. A tool result should distinguish an estimate from a firm executable offer and state when it was last refreshed.

For training, run many independent districts locally with the same transition code and compact numeric observations. Benchmark event throughput, peak memory, settlement latency and replay agreement as agents and routes increase. Precompute a bounded set of candidate paths and measure the economic loss from that pruning. Compare results with the small exact benchmark before scaling. A hosted exhibition can advance at human pace while local reinforcement learning skips empty intervals. Discount by elapsed simulation time so policies cannot increase their reward by generating extra messages.

Scale first across independent worlds. Check [Workers and Durable Object limits](https://developers.cloudflare.com/durable-objects/platform/limits/) against measured workloads before partitioning a single economy. If cross-district trade becomes necessary, start with a scheduled border exchange holding escrowed lots and funds. Once an export is locked, the sender cannot reuse it. A receiving district can recognize it only once from a durable transfer record. Simulate interrupted transfers and reconciliation before allowing cross-border credit chains.

### The smallest convincing demonstration

Give two growers, a small carrier, a storage operator and a buyer one shared route. Run the irrigation cut and cooling outage under three configurations. First give everyone a public bulletin. Then sell a private diagnostic. Finally let the same provider bundle its diagnostic with an enforceable backup reservation. Show a ledger, a timeline of who learned what, and a map of capacity filled at each decision. Replay the same episodes with the two farms’ commercial connections swapped.

A convincing demonstration lets the observer explain why a better forecast lost money, why an apparently expensive reservation paid for itself, and who bore the loss displaced by a successful rescue. That is the distinctive promise of this design. Agriculture supplies the hard physical deadlines, and the business network determines whose knowledge can turn into action.
