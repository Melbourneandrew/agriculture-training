# Architecture decision record · an open simulation with a small core

See the [0.6 Farm Office](../worlds/farm-office.md) for the implementation, the [equipment study](../research/harvest-instruments.md) for primary sources and the [interface atlas](../research/interface/atlas.md) for interaction design.

## Business software

Use the [application guide](business-software.md) to extend the shared MCP client and [opportunity map](../research/business-software.md) to decide which tasks warrant a workspace or persistent case.

## Design studies after 0.4

- [Operating the farm office](farm-office.md) connects programmable harvest equipment, evidence, forms, insurance and warehouse finance.

- [Spot, futures, margin, default and insurance](clearing-design.md) compares financial risk transfer to physical delivery and tests a round-trip price manipulation.
- [Production and physical constraints](physical-roadmap.md) follows inputs from procurement to fields, weather, autonomous equipment, cold storage and animals.
- [Scale, checkpoints and migrations](scale-design.md) includes a [reproducible profiler](../scripts/profile.ts) and release gates for larger worlds.

> For 0.5, see [the exchange](../worlds/markets.md) and [protocol](../PROTOCOL.md#markets-and-clearing). The [0.4 architecture review and coverage audit](review.md) records the preceding implementation. This design study describes the 0.2 baseline. See [physical accounting in 0.3](physical-ledgers.md) for the implemented changes to freight, equipment, material flows and water.

**Recommendation for v0.2.** Use a data-driven modular monolith. One authoritative process owns each connected economy. A fixed clock advances an ordered set of domain operations. A versioned world definition supplies initial conditions. Human clients, learning programs and other controllers all use the same participant boundary. The simulation ships with no resident agents, goals, leaderboard or model calls.

This is a synthesis of working patterns. No comparison below establishes that a particular design is the most common by market share. The conservative choice is the smallest combination of well-understood mechanisms that supports deterministic replay, private observations, physical and financial consistency, and real differences between starting worlds.

| If you are deciding… | Read |
|---|---|
| How do I set up an economy now? | [World authoring guide and future parameter inventory](../worlds/README.md) |
| What belongs in the reusable core? | [Domain primitives and module boundaries](primitives.md) |
| What makes a shipment or autonomous machine credible? | [Logistics, condition and equipment](logistics-equipment.md) |
| How would bilateral deals, derivatives and valuation work? | [Contracts and finance](contracts-finance.md) |
| How can one market scale and keep running? | [Continuous multiplayer](multiplayer.md) |
| What carried forward from the hackathon? | [Original protocol and engineering comparison](../research/precedent.md) |

## 1. Where the Space Race analogy breaks

In the previous release the origin supplied every firm with 180,000 cents, grain, feed and fruit. There was exactly one other destination. Every location produced outside quotes for every product. Local price and volume differences followed two hardcoded site names. Water supply increased with participant count. Those are design assumptions with consequences. A service business started with farm inventory, a captive community still had an external outlet and a new company effectively expanded the basin.

The [old world](https://github.com/Melbourneandrew/acreworld/blob/24a40b9/src/world.ts) and [old exchange](https://github.com/Melbourneandrew/acreworld/blob/24a40b9/src/market.ts) show the coupling. This is design bias, not statistical overfitting. The example about adding a second communications dish is a useful illustration of a bottleneck. It supplies no evidence about the value of adding refrigeration. In some markets a second chiller is a poor investment. In others, reliable collection makes both chillers unnecessary.

Two deliberately different worlds exercise the boundary.

- [Commons](../worlds/commons.yaml) has one location, no roads and zero standing outside quotes. Grain and milling capacity have different owners. Neither the core nor a background character is obligated to make a trade. With no orders, no trade occurs.
- [Estuary](../worlds/estuary.yaml) begins with a loaded harvest, unpaid proceeds, debt, an equipped processor and an independent freight company. Two paths connect the farm to the port. The shorter trip needs a second booking. Only the port has outside demand, and only for selected products. The same commands and time model handle both worlds.

The classic pilot preset remains available for backward-compatible **new** experiments. The authored format removes these choices from the core. It does not remove all assumptions. Small worlds still share one weather process, climate follows a single annual calendar, depots are implicitly available at every site, the food recipes are fixed, construction takes no time and the auction has one clearing convention. A truck remains an origin-based service slot. No claim about real agricultural behavior should depend on those simplifications without separate evidence.

## 2. Precedents and decisions

### RTS timing and replays

[Age of Empires' engineering account](https://www.gamedeveloper.com/programming/1500-archers-on-a-28-8-network-programming-in-age-of-empires-and-beyond) describes simultaneous commands and the value of recorded input for reproducing failures. [Factorio's synchronization notes](https://wiki.factorio.com/Desynchronization) describe sending inputs to independently simulated copies and the risk of divergent state. [Fiedler's fixed-timestep discussion](https://gafferongames.com/post/fix_your_timestep/) explains why tying the simulated interval to variable machine time is problematic.

Adopt recorded commands and fixed simulated time. Keep one server authoritative. Copying the full economy to every participant would expose hidden counterparties, future shocks and private inventories. Waiting for all controllers would give any disconnected participant control over everybody else's clock. Empty input is meaningful. A client can take ten seconds to reason, submit nothing and return to a changed market.

Acreworld is RTS-like in command timing. It also has persistent assets, liabilities and relationships that make an economic MMO a closer operational comparison. Turn-based games such as Civilization offer lessons in configurable content, even though their pacing is different. Avoid defining the world by genre.

### Data files versus new mechanics

[OpenRA's modding guide](https://github.com/OpenRA/OpenRA/wiki/Modding-Guide) distinguishes definitions in MiniYaml from compiled traits. Its [mapping documentation](https://github.com/OpenRA/OpenRA/wiki/Mapping) describes scenario contents and load checks. [Factorio's data lifecycle](https://lua-api.factorio.com/latest/auxiliary/data-lifecycle.html) separates the definition of content from runtime behavior. [Freeciv's ruleset guide](https://github.com/freeciv/freeciv/blob/main/doc/README.rulesets) gives another concrete example of configurable game data. The [Civ IV community schema notes](https://modiki.civfanatics.com/index.php/Schema_Files) illustrate the cost of mismatches between schemas and executable logic. This last source is community documentation, not a developer specification.

Adopt a small authoring format, a validator and a stable runtime input. A map can add a third depot, give it a mill and limit construction without adding a switch statement. If an author wants a different auction or a new law of crop growth, that needs an implementation, tests, a version and a rule for old saves. A text field named after a process cannot implement it.

OpenRA uses its own syntax. For Acreworld, standard restricted YAML 1.2 plus a generated JSON Schema gives authors ordinary editor support. The [YAML library documentation](https://eemeli.org/yaml/) explains duplicate-key handling and alias limits. The local adapter accepts data only. The authenticated Worker accepts revalidated JSON. There is no dynamic code loading, templating, inclusion of filesystem paths or remote URL resolution.

### Agricultural simulators

[FarmGym](https://farm-gym.readthedocs.io/en/latest/) describes YAML-configured entities with field and farm interactions. It demonstrates that declarative agricultural configurations are practical. Its experiments include task and reward definitions. Acreworld stops at observations and transitions. A learning harness can construct rewards privately or make no evaluation at all.

[APSIM's Clock implementation](https://github.com/APSIMInitiative/ApsimX/blob/master/Models/Clock.cs) exposes named times for weather, management, soil water and other processes. Adopt domain-specific phase boundaries. For instance, if irrigation is delivered after today's uptake, it cannot retroactively prevent that stress. Publish this ordering as part of the ruleset. A generic callback firing whenever a data field changes would make that causal order difficult to review.

### Services and plugins

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) presents the broad plugin approach the user suggested. Its [services and dependencies](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/framework/service.md) make provided capabilities and dependencies explicit. Its [plugin manager](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/boot/plugin-manager/README.md) can change active profiles. [Bevy plugins](https://bevy.org/learn/quick-start/getting-started/plugins/) register related capabilities at application construction. [Bevy schedules](https://docs.rs/bevy/latest/bevy/ecs/schedule/) expose ordering and conflicts.

Borrow explicit requirements and build-time composition. A payment service can own posting and a freight module can depend on it. Activation during a simulation would change the meaning of a previously admitted order. Freeze the assembled rules before tick zero. A new rules version belongs to a new world or an explicit migration. A participant can install a policy in its own client without changing the simulation.

This release does not ship a general plugin manager. The stable extension point is an ordinary TypeScript module. The [kernel](../src/core/kernel.ts) defines a typed transition with admission, execution and verification. The [agricultural orchestration](../src/engine.ts) chooses their implementation. There is no generic economy interface, universal crop class or dynamic dependency container. Extract a reusable library only after another premise uses the same interface.

### Geography and persistence

[OpenTTD's object identity guide](https://docs.openttd.org/ai-api/script_ids) warns that identifiers have scope and lifetime. Use stable world-scoped identifiers for sites and refer to them by value. Adding a site must not silently change the meaning of old routes. Firm **seat order is currently significant**, and the current public identifiers of seats are positions. Specify permanent party IDs before adding resales, mergers or a changing population.

[EVE's time dilation design](https://www.eveonline.com/news/view/introducing-time-dilation-tidi) illustrates a way to preserve ordered work when a simulation is overloaded. For a linked economy, one slowed wall-clock cadence is preferable to silently skipping five physical intervals or letting two sides of a contract mature at different times. Independent experiments can advance at different speeds. Geography is a domain concept. The placement of a database partition is an operational decision.

## 3. Execution and dependency boundaries

```text
Authoring                      Administration
YAML -> validate -> JSON ------> create / inspect replay / drive clock
                                |
Participant                     v
human, script or RL -> MCP -> authenticated seat -> pending batch
                                                        |
                                 one writer per world   v
                      +--------------------------------------------+
                      | admit -> weather -> operations -> exchange |
                      |   -> elapsed physical time -> verification |
                      +--------------------------------------------+
                            |                        |
                   snapshot + journal       public/private receipts
                            |                        |
                      replay or branch      participant observations
                                                     |
                                      optional client-side appraisal
```

The fast/slow distinction is a useful **client strategy**. The generic simulator requires only time, commands and observations. It can accept updates from a keyboard, a deterministic rule every tick or an asynchronous planning system once a month. The sample controllers under scripts are clients. No controller lives in the authoritative transition. The two prices at a location come from mathematical supply and demand boundaries, with no goals or decisions of their own.

Three boundaries are particularly important.

1. **Authority.** The administrator owns clock admission and the initial world definition. Each participant owns its commands. The runtime owns outcomes. A client cannot post a successful delivery or assign a cash balance.
2. **Time.** The tick has a fixed physical interpretation inside a ruleset. A clock driver requests an advance. Network waits, API calls, CPU contention and the time a participant spent thinking do not enter a physical calculation.
3. **Knowledge.** The operator's command log contains hidden information and should never be a participant tool. The observation projection exposes the appropriate state. Administrative YAML and logs must be scoped to the experiment, particularly for blind trials.

## 4. Decision table

| Choice | Selected now | Condition for revisiting |
|---|---|---|
| Core placement | Internal module, strict Effect TS, zero agriculture imports | Extract a workspace library when a distinct second simulation exercises the same contracts |
| State shape | Plain serializable structures, explicit ownership | Introduce typed tables or an ECS if profiling shows repeated queries across many combinations of capabilities dominate |
| Tick model | Fixed outer boundary, ordered functions, sparse participant plans | Add local substeps or a deterministic due-event queue when timing within one tick changes physical outcomes |
| Write path | SQLite snapshot, admitted batch and receipts in a transaction per transition | Move cold history out before snapshot or journal size becomes binding |
| Replay | Seed, resolved initial values, commands in tick order and rules version | Add pinned build digests, periodic deterministic state hashes and segmented logs before large tournaments |
| Plugin lifecycle | Statically imported trusted modules | Adopt a signed, bounded extension system only when third-party rules must run and the capability model is enforceable |
| Transport | MCP participant tools and privileged HTTP operations | Add cursor-based subscriptions for high-rate clients without changing semantics |
| Geography | Explicit directed graph with site markets | Add dynamic network topology, vehicle identity and edge reservations when congestion or empty returns determine decisions |
| Objective | No reward in world state | Retain user-selected metrics in external reports regardless of use case |
| Distribution | One Durable Object per economy | Partition connected economies only after representative load tests fail and transaction ownership is formalized |

An ECS is an entity-component-system storage and execution pattern, not a prerequisite for modularity. A full event-sourced architecture reconstructs state from authoritative domain events. Here commands plus deterministic rules are the replay inputs. Current receipt events alone cannot reconstruct a world. Avoid adopting a more elaborate label than the mechanism provides.

## 5. Near-term sequence

1. **Available now.** Author asymmetric starts, validate, launch locally and replay. Exercise a peer-only market and a directed multi-hop supply chain. The classic demo remains a compatibility case.
2. **Physical transfer.** Give vehicles location, capacity, availability, service time, actual movement and empty returns. Give goods lot identity and condition history. Reconcile title, custody and physical quantity before adding insurance. Introduce observation timestamps and validity.
3. **Shared commitments.** Route booking, spot sale and forward agreement through the same reservations and financial postings. Persist future obligations with idempotent references. Test one shipment under origin and destination risk.
4. **Equipment and biological persistence.** Run bounded, optional owner instructions against delayed local data. Persist soil and cohort histories across seasons. Require resource reconciliation across module boundaries.
5. **Continuous operation.** Build a supervised clock driver, limits, backpressure, checkpoints, archival replay, access controls and release migration tests. The local sizing exercise in [multiplayer](multiplayer.md) gives a first storage budget. No cloud capacity result is implied.
6. **Expansion.** Test a second premise such as a regional electricity network. Add a module registry or separate package only for demonstrated reuse. Extend the financial system to margined instruments only after reference prices and default handling can withstand a thin market.

The organizing principle is that a new business should usually be possible by combining capabilities already present. A specialized fruit trader may own no land, book independent trucks, buy access to cold storage and choose whether to sell on arrival. The software should need new rules only when the activity introduces a new kind of physical transition, legal right, information channel or settlement.
