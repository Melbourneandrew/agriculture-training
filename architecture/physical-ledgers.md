# Physical accounting in Acreworld 0.3

> This record covers 0.3. The [0.4 review](review.md) and [plot protocol](../PROTOCOL.md#persistent-plots-in-040) describe the updated soil stores, nutrient accounting and harvest behavior.

Each tick has to explain where goods went, what changed hands, what capacity was occupied and what each machine consumed. This is a consistency model. The coefficients are synthetic, including the relation between a market unit and its mass. No inference about the yields, prices or fuel efficiency of a real operation follows from passing a balance check.

## Try a seven-tick delivery

Run `node scripts/roundtrip.ts` after `npm ci`. The [starting file](../worlds/roundtrip.yaml) defines a worn mill, one truck, two firms and a route in each direction. The [actions](../scripts/roundtrip-plan.ts) are external to the engine. Both this example and the local MCP check use those actions. The check compares the participant observation after every tick and the privately exported action history.

| End of tick | Event | Cash, cents | Load or production | Truck |
|---|---|---:|---|---|
| 0 | Opening | 30,000 | 10 kg grain at mill | 31 L, 20 basis points of condition |
| 1 | Service the mill | 20,001 | Neither attempted start was eligible | Parked |
| 2 | Begin milling | 19,521 | 10 kg held in process. Service denied while running | Parked |
| 3 | Complete milling | 19,521 | 8 kg flour, 2 kg residue | Parked |
| 4 | Dispatch | 19,447 | 8 kg in transit | 50 km traveled, 16 L left |
| 5 | Arrive | 19,447 | 8 kg delivered to the owner's town depot | 101 km, tank empty, condition zero |
| 6 | Empty return denied, then refuel, repair and depart | 7,297 | Flour remains at town | 151 km, 11 L left |
| 7 | Return complete | 7,297 | Flour still at town | 202 km, 0 L, 9,980 basis points |

There is no sale in this trace. Returning the truck does not move the delivered flour. Change the town's fuel price to zero to disable its station. The truck will remain there after delivery. Reduce the forward route's payload limit to 7,999 grams and the entire dispatch fails before the carrier collects anything. A separate plan would have to split the load. These are ways to test a constraint without encoding a preferred strategy.

## What balances at commit

The [kernel](../src/core/kernel.ts) works on a draft. The [agricultural transition](../src/engine.ts) runs the checks below before returning a new state. A rule violation rejects the whole transition, leaving the prior snapshot intact. A participant trying an unavailable action receives a rejection for that action and later actions still run. Those are different failure paths.

### Goods and transformations

[Materials](../src/domain/materials.ts) uses the reusable [integer balance](../src/core/balance.ts). Each stock account is identified by owner, depot or truck, and product. Opening mass plus recorded changes minus closing mass must be exactly zero for each account. Peer transfers must also cancel across counterparties. The global balance includes work in progress and goods in transit. A sale can change title without moving the lot. A shipment can change custody without transferring title.

- A job removes the recipe's required inputs and keeps their mass in process until completion. Jobs have identities and due ticks. Inputs are unavailable for resale.
- At completion, input grams plus the recipe's fixed external allowance equal saleable output grams plus residual grams. The allowance is declared ahead of actual yield and the residual cannot be negative. The model does not create an inventory of saleable byproducts. Residue and spoiled stock leave the goods ledger.
- Growing grain currently admits 140,000 grams of environmental inputs per batch. This is an explicit simplifying assumption. The model cannot yet say how much is carbon, water or other material. A dry crop can leave a large residual. The residual is a reconciliation term, not a measurement of waste.
- The private receipts include `materialInput`, `conversion`, `loaded`, `arrival`, `fill` and `spoilage`. Cargo can spoil completely while a truck is still on the road.

### Water

[Hydrology](../src/domain/hydrology.ts) balances the basin in whole model units. Opening storage plus catchment inflow minus overflow, ordered water cuts, planting withdrawals, irrigation and indoor process use must equal closing storage. Rain directly on crops is a separate input over planted area.

Root stores use continuous quantities. Opening moisture plus planting, irrigation and field rain equals closing moisture, conveyance loss, irrigation and rainfall runoff, evapotranspiration and water remaining when a job ends. The sum is checked with a small numerical tolerance. The store ends with the crop. There is no persistence of soil moisture into the next planting yet. Water units are independent of grams on the goods ledger.

Participants see the public weather, basin level and overflow. Operators can inspect the private one-tick `waterBudget` on the local world state. An irrigation receipt discloses the withdrawal and charge. Exact retained water would reveal hidden soil moisture, so participants still need inspections for a noisy reading.

### Stationary capacity

[Equipment](../src/domain/equipment.ts) addresses a unit by owner, site, asset type and zero-based slot. Construction appends a full-condition unit. A machine loses one basis point per active interval. Idle time causes no wear. A job reserves the first eligible slot for its whole duration. A chiller wears when powered, even if empty. An outage leaves it idle. A serviced unit is restored to 10,000 basis points at one cent per point and cannot operate during that interval.

The checks reconcile wear and service with prior state, prevent reservations sharing a slot, and require sufficient condition to finish. For fields and orchards the slot represents operating capacity including supporting equipment. Its condition says nothing about soil or tree health. Partial derating, spare parts, crew constraints and random failures remain open.

### Freight and ownership

The [fleet](../src/domain/fleet.ts) and its [audit](../src/domain/fleet-audit.ts) track each truck through construction, departure, transit and arrival. Trucks have persistent one-based IDs. A depot's truck count is a projection of parked assets. An in-transit truck has no parking site. [Optional valuation](../scripts/nev.ts) counts a truck once wherever it is and assigns cargo to its owner.

- A dispatch requires the origin, a directed edge, a parked truck, enough cargo and cash, and enough fuel and condition for the entire trip including any delay. The route's unit and mass limits and the truck's payload limit all apply. Rejected bookings leave the cargo and money in place.
- Route operating spend is separate from fuel. Empty repositioning costs the route's base charge. Loaded dispatch adds the per-unit charge. A hired carrier receives the posted tariff. Offering a tariff authorizes eligible bookings on **all** outgoing edges, including one-way trips. A zero tariff closes third-party service.
- A truck covers the integer floor of distance times the fraction of the trip elapsed. Fuel used to date is the ceiling of cumulative kilometres times 30 L per 100 km loaded or 20 L empty. Each step uses the difference from the previous cumulative quantity. This avoids charging for a rounding remainder every tick. Wear is ten basis points per interval. Road delays spread the same distance and fuel over more intervals and cost additional wear.
- On arrival the truck stays at the destination, even after total spoilage. Repair and refueling for a parked vehicle are instantaneous and purchased from an external service. A full tank is included with new construction. The model has no fuel supply chain, refrigeration in transit, accident risk, road congestion or loading queues. Purchases, tank balances and kilometers can be audited separately.

## Scope of the abstraction

Only the integer balance and existing transition, clock and definition mechanisms belong to the domain-independent core. The agricultural rules own all coefficients, products and process boundaries. A new industry can reuse the ledger without importing market goods, borrowing a particular recipe or requiring a currency. Future calibration should replace the synthetic allowances with observed conversion ranges and explicit water, energy and co-product streams. That would require a new ruleset.
