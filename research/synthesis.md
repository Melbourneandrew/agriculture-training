---
type: study
title: "Acreworld · A clock for agricultural economies"
status: draft
generated: {by: "process:codex"}
---
# Acreworld · A clock for agricultural economies

## Abstract

Acreworld is a proposal for a persistent, partially observed world in which independent firms can farm, process, finance, transport and exchange agricultural goods. State advances by dated events and resource flows. An outside controller may supply actions, watch the world pass or create a branch from an earlier state. The world returns observations and receipts. A particular utility function, prediction target or definition of victory belongs to the experimenter.

The proposal combines five rival explanations of economic behavior. A process model explains availability and quality. Enterprise budgets explain feasible commitments. Spatial markets explain exchange. Financial accounts explain deferred obligations. A network explains who can know and do what. Each explanation is incomplete by itself. The key design decision is to give each one authority over a different fact and specify how facts cross boundaries. In particular, neither the market nor an agent may mint physical stock by recording an intended purchase.

The evidence includes a review of agricultural operations, sensing systems and agent environments, two cross-design stress cases, an atlas of 600 international price and production histories and a second atlas of 358 US county profiles. Counts describe different units. The 600 histories draw on two FAOSTAT datasets. The county reports come from one Census programme. These sources support certain accounting constraints, empirical ranges and plausible combinations of shocks. They do not validate a universal causal model of agriculture. The proposed architecture makes the unsupported assumptions replaceable.

## 1. Why simulate a world rather than assign a task?

Consider two companies with identical cash balances. One owns grain on a distant siding, the other holds a claim on a buyer who has already collected it. A nearby mill has to run tonight. Whether either company can supply it depends on geography, title, time and the enforceability of an agreement. Cash alone cannot represent the difference. An aggregate crop forecast cannot tell us which truck arrives. Yet a business simulation in which every agent must operate a tractor misses the company that could rent the truck.

This suggests an experimental object. Expose a common clock, physical entities, institutions, information channels and a set of possible commands. Let the researcher select the population and the participant select a strategy. A water district, a borrower and a lender can all have mutually inconsistent objectives. A farmer who sustains a local buyer through a bad year might rationally leave cash on the table. Treating that choice as a simulator error would make it impossible to study.

The smallest useful question is what follows from an action in a given state. The same input may have different consequences on two paths because a bridge closed or a buyer failed. Conversely a mere change in the order of two network retries should have no physical effect. This distinction motivates a deterministic transition conditional on a stochastic disturbance tape, with explicit execution order and a history that can be replayed.

## 2. Five proposals and the combined design

Each of the five design chapters develops a different primary engine. All consider a 30 percent midseason allocation reduction and a 48-hour cooling failure. The cases have the same initiating events but different illustrative businesses, inventories and costs. Their monetary results cannot be ranked against each other. Their disagreement identifies the state a combined model needs.

| Proposal | Authority retained | Boundary in the combined world |
|---|---|---|
| 1. Process model | Physical stocks, quality, elapsed exposure and conversion limits | Cannot determine which firm has title, credit or a buyer |
| 2. Enterprise programme | Resources, schedules, exclusive reservations and household constraints | A feasible set constrains participants. Optimization is a possible policy |
| 3. Spatial equilibrium | Prices and allocations where offered orders, stock and local capacity meet | Only actual orders can transact. No assumption that every market clears |
| 4. Financial network | Settlement, due dates, claims, collateral and balance identities | Accounting cannot infer unmeasured crop growth or convert every claim into cash |
| 5. Business network | Relationships, access, private evidence and delayed observations | Agents receive views, with the simulator retaining authoritative facts |

The process case shows why season totals can miss a costly interval of water stress. The enterprise case shows why water can remain unused when working capital binds. The spatial case shows that a region can absorb a loss through substitution while one seller's receipts fall. The finance case follows a late payment through to an unpaid fuel supplier. The network case shows that a better alarm is less valuable when no backup trailer is available. Treating any of these outcomes as a generic productivity penalty would erase the agent's opportunity to change it.

The combined model deliberately leaves the optimization problem outside. A competitive allocation solved with full knowledge of capacity can expose opportunities for additional trade. It cannot establish that parties with incomplete information will agree on a transaction. Similarly, a physical response surface may indicate that additional irrigation helps a crop. It cannot decide whether the rights holder will sell the water. These distinctions maintain scope for entrepreneurship and coordination.

## 3. State, time and information

Let X[t] contain physical stocks, resource rights, work in progress, balances, claims, standing instructions, knowledge and an event calendar. Let A[t] contain commands admitted to boundary t. Let Z[t] contain exogenous disturbances. Given an immutable ruleset v, the transition is X[t+1], E[t+1] = F_v(X[t], A[t], Z[t]). An observer i receives O[i,t] = H_v(X[t], visible history, i). Visibility can depend on the age and owner of a measurement. The transition does not require an objective function.

A seed determines a family of draws keyed by event kind, time and entity. Weather can be common to a catchment, while an equipment failure can be specific to a single asset. An extra price inquiry must not advance the weather stream. In paired Monte Carlo branches, match the keys for common conditions and change only the intervention and decisions that follow. Adding another outlet should change demand through competition, not through accidental consumption of the next random number in a shared array. Persist actual decisions when a policy uses external inference.

In the pilot a tick spans six hours. Calendar time and execution speed are independent. A live driver may advance the clock on a schedule. A researcher can also run one transition at a time, as fast as the local machine allows, or replay a particular boundary from the journal. No business has to submit a plan before the clock can advance. An empty command set is an entirely valid input. The absence of a new bid does not prevent previously committed freight from arriving.

Separating the physical clock from the observation schedule is critical. An invoice can fall due at tick 28 even when the borrower last checked at 24. An instrument can sample at tick 28, report at 29 and be corrected at 35. The agent's observation at 29 must contain the earlier report, including its recording time. A training dataset rebuilt from the latest corrected records can leak the future. Preserve event time, availability time and revision lineage in a full deployment.

## 4. Rules of ownership

Every physical quantity belongs to one location or in-transit container, with one owner and potentially a different custodian. A reserved lot is still a lot. Reservation removes it from the free balance. Delivery changes custody and may change title under the contract. An invoice is a distinct state variable. Each business has a balance sheet, and external parties have boundary accounts. Every monetary transfer debits one cash position and credits another. A fee leaves the buyer even if the recipient is outside the modeled region.

For any good, closing quantity equals opening quantity plus physical production, inbound flows and returned stock less use, dispatch, measured loss and consumption. A change of title within a depot has zero effect on the depot total. Conversion consumes named inputs and creates named outputs under a declared recipe. A food process that removes water needs an explicit residual or a declared system boundary. Conservation of dollar value is inappropriate for a transformation that adds labor or destroys quality. Conservation of the physical inputs within their defined units remains essential.

For money, express transfers in integer minor units. When a bill is issued, record equal receivables and payables. Cash moves on settlement. Borrowing increases cash and debt together. Accrued interest cannot be hidden in principal without a matching entry. A solvent firm may miss a due date. A distressed firm can hold cash encumbered by senior claims. Default, extension, factoring and insurance each have distinct effects on title and future obligations. The research design includes these alternatives. An implementation should disclose which settlement rules it actually runs.

Transactions that compete for the same stock or hours require a public priority convention. Admit a bounded set of commands for one boundary, apply each firm's own sequence, then clear conflicting claims with reproducible tie breaks. Pricing and allocation must refer to the same available stock. A failed instruction should yield an explicit reason and leave no partial commitment except when the action is defined to permit partial fills. Retrying a transport request cannot create a second economic order.

## 5. How the modules interact

### A perishable sale in six-hour increments

At boundary zero a grower owns 100 crates. A merchant has 900 currency units. A posted agreement transfers 60 crates at 10 each and a carrier accepts a fee of 40. At transfer the grower retains 40, the merchant owns 60 and the buyer owes 600 unless the purchase was prepaid. If that 600 is held in escrow, it is unavailable for a second order even though the grower has not yet received it.

At boundary one a road delay extends transit. An outage begins. At boundary two eight crates fall below the agreed quality threshold in this hypothetical branch. If the terms are destination acceptance, release 520 to the seller and return 80. The merchant has paid 560 including freight, owns 52 usable crates and has 340 available. The supplier and carrier have received 520 and 40. The 40 retained crates, 52 received crates and eight written off still total 100. Under origin acceptance the merchant instead pays 640 and bears the loss. No biology changed between these two contractual branches.

At boundary three a processor offers to buy the surviving lot for 11 per crate. At prompt settlement, proceeds of 572 leave the merchant with 912 in the destination branch. A 12-unit cash gain can coexist with a period of missing liquidity if payment is delayed. Adding a recourse loan can transfer part of the risk to a lender, and a sensor that reveals the delay before dispatch could make alternative routing valuable. This example illustrates the complete research design. It is not a receipt from the pilot.

### A water restriction

Suppose a basin has 1,000 units of remaining authorized withdrawals and a public restriction removes 300 uncommitted units. A business with a valid reservation has a different claim from an operator who merely expects to pump tomorrow. Apply the selected legal priority to the 700 available units. Compute actual delivery using pump throughput and available energy. Update soil or tank contents, then runoff, uptake and drainage. A withdrawal request of 100 with delivered volume 60 must never appear as both a 100-unit soil credit and a 60-unit water bill.

Downstream effects emerge over different intervals. Energy use is immediate. Maturity and saleable quantity change over time. A forward seller may cover a shortfall from another district. A service company may dispatch mobile equipment. A debtor may need an extension before final sale. There is no direct rule that a 30 percent reduction in water causes a 30 percent reduction in revenue.

### Farms that do not look alike

An orchard needs a multi-year age and replacement distribution. A greenhouse purchases climate control and can harvest repeatedly. Dairy combines ongoing feed demand with recurring collections. An aquaculture business needs cohort inventory and site capacity. A nursery can sell planting material rather than food. A processor can operate with no land. The common primitives are commitments, inputs, time, conversion, losses, rights and settlement. They do not imply identical physical response laws. A new sector should be able to replace one process operator without replacing the journal, markets and access controls.

The pilot can represent production as delayed recipes with observable resource requirements. That is adequate for testing whether an agent can connect a supplier to a customer and what happens if stock expires. It cannot support recommendations about real planting rates, animal management, food safety or water rights. Those questions require separately validated process and institutional modules at appropriate temporal and spatial resolution.

## 6. Economic credibility and limits

A correct accounting identity is necessary and cheap to establish. A correct behavioral model is expensive and specific to a population. The two empirical atlases illustrate the gap. A county can have an observed distribution of acreage and an observed distribution of sales but many different joint assignments. Two assignments change the potential customer pool of a machinery business. Likewise a national price and production pair can move together because of currency, demand, quality composition or weather. The observed covariance is insufficient to identify a local inverse demand curve.

The model therefore separates identities, conventions, externally estimated quantities and invented scenario parameters. An identity must hold on every transition. A convention, such as payment priority, belongs to the scenario and must be visible to firms it binds. An estimate needs provenance, units, population, uncertainty and a validity period. An invented parameter must be labeled and easy to replace. This separation allows a researcher to ask why a result changed without attributing it reflexively to agent intelligence.

Three claims would be premature. We have not identified a universal weather-to-profit response. We have not demonstrated that participant trading reproduces a specific historical market. We have not validated an hourly biological model from annual reports. The validation chapter describes what additional evidence could support narrower claims. A useful initial result is a coherent institutional laboratory with transparent physical abstractions. It should be rejected for any application where those abstractions determine the answer and remain unverified.

## 7. A research environment with no mandatory experiment

The local interface needs an initializer, a complete transition, an observation function, a record of commands and events, and an ability to branch. A training harness can return a scalar reward or a vector, set a horizon, randomize endowments and terminate on a user-defined condition. A passive observer may use none of those features. The core publishes physical and financial state in named units. It has no leaderboard, terminal liquidation event, mandated objective or reward for interacting with a tool.

For remote operation a single [Cloudflare Durable Object](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) can serialize updates to one world. Commit a transition and its receipt trail together. Use separate identities for a clock operator and business participants. The [MCP transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) serves external controllers; it is outside the transition. A failure in a language model, a client restart or an MCP retry cannot be a source of random crop growth. If a scheduled driver is added, [alarm retries](https://developers.cloudflare.com/durable-objects/api/alarms/) need the same expected-boundary guard as manual steps.

One world per object is an intentional starting point. It keeps all counterparties inside a single settlement domain. It does not demonstrate regional scale. Before splitting the world, measure the largest accepted batch, journal growth, state size and transaction latency. Cross-object movement would require explicit dispatch, provisional custody and acknowledgment with durable deduplication. Until that protocol is defined, distribute independent Monte Carlo worlds and keep linked agents together.

## Reading order

The precedent chapter documents the engineering inspiration. The operations and telemetry chapters explain how businesses function and what agents can actually observe. The comparative reviews describe prior evaluations. Their reward functions and rankings belong to those studies. The empirical methods chapter accompanies the two separate atlases. Five full proposals follow, then a validation plan for deciding where additional realism would change the mechanism. The implementation notes in the repository are authoritative about the running subset.

