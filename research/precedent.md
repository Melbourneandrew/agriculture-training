---
type: study
title: "What to carry forward from Space Race"
status: draft
generated: {by: "process:codex"}
---
# What to carry forward from Space Race

## Method of comparison

I revisited the organizers' December 12 event archive, the ground-segment guide and the match server's 18.4.0 reference bundle. This is a reading of the documented design. It makes no claim to reconstruct the organizers' source or reproduce undocumented behavior. The primary links below point to their publications. The [event overview](https://mntnview-hack.durableintel.com/sim) describes the experience. The [protocol](https://space-race.durableintel.com/docs/protocol), [action catalog](https://space-race.durableintel.com/docs/actions), [physics reference](https://space-race.durableintel.com/docs/physics), [local program specification](https://space-race.durableintel.com/docs/flight-vm) and [machine-readable schema](https://space-race.durableintel.com/v1/schema) describe the mechanics.

A useful design question is what still works after removing the race, all the rankings and every scheduled challenge. There is still a clock. Locations still separate inventory. Firms can exchange services. An asset still needs consumables. Shipping an asset takes time. Observations are partial. A company can discover from a receipt that its action failed, then find a different way to use its remaining assets. That is the durable idea for agriculture.

## The clock has four meanings

Space Race's public guide assigns 8.64 simulated hours to a tick at the nominal setting. The dynamics specification also uses finer physical integration. The protocol distinguishes accepting a command from executing it, and the communications model introduces additional delays. A real-time second, a world tick, a physical integration step and the arrival of a message answer four distinct questions. Using one timestamp for all four creates impossible behavior. If a sensor taken at 06:00 reaches the manager at noon, a truck dispatched at 09:00 cannot have used it.

Acreworld uses a fixed physical duration per tick within an instance. The pilot uses six simulated hours, four ticks per day. A 48-hour interruption lasts eight ticks. A field can accumulate water and thermal exposure while a credit payment remains due on a specified future boundary. Hourly and sub-hourly controls can be separate process modules if their temporal resolution matters. The clock driver may advance manually, in an offline loop or on a wall-clock schedule. Wall-clock latency must never advance biology inside a read request.

## Commands and receipts

The [engineering guide](https://space-race.durableintel.com/SKILL.md) and [ingestion cookbook](https://mntnview-hack.durableintel.com/cookbooks/stream-ingestor) are particularly useful because an HTTP snapshot cannot stand in for every event. The communication contract distinguishes queue acceptance, execution and visibility. A repeated command has to be distinguishable from a second intentional order. A useful agriculture example is an instruction to buy 30 crates, a fill of 18, a van that actually collects 17 and a retailer that accepts 15. Replacing those four facts with a single inventory delta destroys what a carrier or insurer needs to know.

Keep the append-only boundary record and an idempotent submission key. Store the world and the input batch that advanced it in the same transaction. Offer bounded history reads with explicit cursors, and make today’s state cheap to inspect. The pilot can use a tick cursor and one immutable batch per firm per boundary. A high-rate stream could add sequence numbers within the tick. Whenever a read crosses a missing history window it must explicitly say so. An API should never silently imply that a missed payment event did not occur.

## Autonomy at two speeds

The [hybrid architecture guide](https://mntnview-hack.durableintel.com/cookbooks/hybrid-swarm-architecture) separates routine time-critical execution from slower strategic reasoning. Its [site autonomy example](https://mntnview-hack.durableintel.com/cookbooks/site-autonomy-fdir) makes a local controller useful during periods of isolation. The agricultural analogue is a pump, a feed conveyor or a refrigeration controller continuing its last authorized schedule. An agent that is offline should still face crop growth and bills. A refrigerator should not pause because the agent has an expensive reasoning call in flight.

Keep controllers subordinate to the world. A pump cannot exceed water rights. A truck cannot visit two depots in one time slot. An autonomous scheduler consumes energy and obeys the same constraints as a manual order. No LLM is required to advance a tick. Local clients can build complex control policies and decide whether to make a new plan at every tick or only on a disruption. The MCP server should expose the same facts they could have read through the regular observation boundary.

## The business is a composition of rights and capacities

The Space Race reference enumerates 48 actions and 14 MCP tools in the archived version. Its action categories span engineering, operations, trading, financing, infrastructure access and inter-firm arrangements. Their important property is composability. Building the means of travel and buying a service from a party that already owns it are separate ways to move a consignment. Each additional business is valuable when it solves a constraint that another party actually experiences.

For food production the corresponding nouns are a lot, a site, a machine, a permit, a contract and a claim. The verbs include reserving capacity, committing an input, moving goods, processing a batch, offering stock, accepting payment and servicing debt. Business identity should follow from the sequence of verbs. For instance a firm can start as a trader, acquire a mill, maintain a forward book and later sell excess cooling capacity. It does not need to choose a permanent character class.

Space Race distinguishes outside demand from peer trades and uses location-specific clearing. We retain the distinction. A simulation of a small region generally needs outside buyers and sellers. Their orders have prices, quantities and a location. A transfer inside the region requires two offsetting ledger entries. A sale outside it requires an external counter-entry. No allocation of reputation points is necessary to explain why scarce goods change hands. Different institutions, including a cooperative's pooled shipment and a bilateral fixed-price sale, may legitimately coexist.

## Decisions specific to this environment

We leave the original competition's net-value formula, time pressure, paid snapshots and tournament rules outside the new world. There is no obligation to run a company for profit. A cooperative might aim at member access and a water authority at a lawful withdrawal cap. A researcher can train on any combination of observations or private simulator instrumentation with appropriate disclosure. No universally privileged metric defines whether such behavior is good.

A continuous world should also support a deterministic laboratory. Capture the initial configuration, versioned transition rules, seed, dated interventions and accepted commands. Restore them without replaying network retries, model calls or wall-clock delays. Branch a trace immediately before a failed pump. Keep regional weather draws keyed to the same places and times on both branches. The difference is then a consequence of the pump failure and decisions following it. It is still an implication of the assumed model. The historical data have not identified the real causal effect just because the replay is exact.


## Weather as a shared constraint

The Space Race [physics reference](https://space-race.durableintel.com/docs/physics) describes 18 moving fronts that affect wind shear, cloud cover and lightning risk. A launch site can become unsafe to use. The [onboard program specification](https://space-race.durableintel.com/docs/flight-vm) also lists a coronal mass ejection storm among its site test scenarios. The portable idea is that multiple decisions face the same evolving external conditions.

The [regional weather example](../worlds/storm.yaml) represents one simpler case. Rain can replenish a basin while the same storm delays new shipments. A heatwave can last across several six-hour decisions. Its onset is keyed to the earliest admissible tick so that changing the policies or replaying a prefix cannot reroll it. Compare the freight timing and basin overflow with and without storm forcing using [the paired experiment](../test/storm.test.ts). An operator can hold price draws constant while varying the weather seed. Actual transaction prices may still respond to the resulting change in supply.

In a local simulation sweep of weather seeds 0 through 255, the example produced 44, 37, 55 and 43 heatwaves starting at ticks 5, 6, 7 and 8 respectively. The other 77 runs had no heatwave. Every realized spell lasted four consecutive ticks. These counts describe the synthetic generator. They offer no evidence that the probability, duration, affected area or dispatch cost matches a particular farming region. A regional rain gauge series and dated travel times on comparable routes would be needed to assess that.
