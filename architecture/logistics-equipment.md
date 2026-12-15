# A harvest has to get somewhere

> This design study describes the 0.2 baseline. See [physical accounting in 0.3](physical-ledgers.md) for the implemented changes to freight, equipment, material flows and water.

**Decision proposal.** Build a transport network that moves identifiable loads through capacity-constrained places. Let owners program authorized simulated devices by supplying finite control rules. Keep the physics, order of execution, observation rights and journal under the world's authority. Every market participant lives outside the engine. With zero clients connected, a dispatched truck can finish its trip, an enabled cooler can consume energy and a consignment can deteriorate. No default merchant finds a better buyer or invents a return load.

This chapter distinguishes the original pilot at commit `24a40b9`, an incremental route schema and a proposed higher-fidelity system. It describes simulated equipment only. It is neither a controller for real machines nor a food-safety assessment. All worked numerical values are deliberately illustrative unless explicitly attributed.

## 1. Which behavior is missing?

The original [dispatch and aging code](https://github.com/Melbourneandrew/acreworld/blob/24a40b9/src/operations.ts) checks whether the carrier has an available truck at the origin, moves up to 40 product units, bills freight and fuel immediately, occupies capacity for two or three ticks, then releases the truck at the origin while cargo appears at the other site. Stock ages during transit. The [world](https://github.com/Melbourneandrew/acreworld/blob/24a40b9/src/world.ts) draws one road delay for the entire district. A chiller can protect fixed quantities in a depot. This abstraction supports a viable merchant example. It cannot answer whether it would be better to wait for a backhaul, send two half-loads, buy dock capacity or divert a warm load mid-journey.

A strong test for overfitting to Space Race is to remove market prices, all rankings and every controller. Start two harvesters, one transfer cart and a trailer. Does the second harvester eventually stop because there is nowhere to unload? Does opening a second receiving bay help only when unloading is the bottleneck? None of this requires an opponent, a forecast or a goal. The [Harvest Coach research](https://www.mdpi.com/2073-431X/8/2/31) models the coordination problem among combines, mobile service units and trucks. Its decomposition of harvest work is a better source for this mechanism than a launch queue.

| Decision a participant could make | Minimum state that can change the answer |
|---|---|
| Leave a truck in town to seek a return load | Vehicle identity, present location, next available time, operating cash and empty legs |
| Choose between another cart and another harvester | Bin fill, unloading rate, match-up location, transfer occupancy and travel time |
| Pay for a faster refrigerated service | Dispatch window, cargo condition, thermal exposure, refrigeration capacity, receiver cutoff |
| Build a cross-dock | Distinct inbound and outbound conveyances, handling resources, custody and waiting space |
| Rent a sensor or send an inspector | Hidden condition, time stamped evidence, access controls, precision, delay and sampling cost |
| Switch from truck to rail or barge | Schedules, terminal handling and storage, departure cutoffs, batch sizes and last-mile carriage |

## 2. Borrow proven abstractions, keep the economy open

[SUMO's freight specification](https://sumo.dlr.de/docs/Specification/Containers.html) distinguishes a container's itinerary from a vehicle's movement. A sequence can contain carriage, transfers and stops. [TripInfo](https://sumo.dlr.de/docs/Simulation/Output/TripInfo.html) reports the resulting stages. This makes missed connections and transshipment visible. Adopt the separation and a connected sequence of legs. A microscopic road simulation is usually too expensive to run inside every world step. Use one offline for bottlenecks where queue spillback changes a business decision. A calibration should record which lane, vehicle mix and traffic regime it represents.

[OpenTTD's cargo distribution](https://wiki.openttd.org/en/Manual/Passenger%20and%20cargo%20distribution) demonstrates that destination, interchange and route utilization can matter even with fairly compact units of cargo. Keep lot quantities integral at their declared resolution. Preserve the destination on transfer. Allow bilateral contracts and player route choices to determine demand. A game mechanic that automatically assigns customers or rewards delivery distance could manufacture hauling revenue where nobody wants the product.

[SimPy's event scheduling](https://simpy.readthedocs.io/en/latest/topical_guides/time_and_scheduling.html) offers a practical model for serializing simultaneous events. A per-world queue with a total order makes an interruption at minute 45 reproducible. Use one implementation of resource claims across docks, carts and machines. Make scarce-resource priority part of the institution. An arrival timestamp supplied by the network must never decide which player gets a slot.

[OR-Tools vehicle routing](https://developers.google.com/optimization/routing) illustrates a separate layer. Participants could solve their own pickup, delivery and time-window problems from available information. The kernel validates the route and processes events even if a route is unprofitable. An offline solver may identify a feasible plan given complete information. Giving the server that plan as a fallback would quietly introduce a dispatcher into an agent-free world.

## 3. The minimum route schema and the path beyond it

A starter graph needs site IDs and directed edges. This complete example uses the [0.2.0 setup schema](../src/domain/setup.ts). There are three sites, two trucks belonging to one carrier, two businesses, no outside market and no agent programs. A business can move its fruit without there being an automatic buyer at the port.

```yaml
version: 1
ruleset: acreworld/0.2.0
seed: 73
setup:
  water: { initial: 60, capacity: 60 }
  climate: { roadDelayBps: 0, heatBps: 0 }
  sites:
    - id: orchard
    - id: packing
    - id: port
  routes:
    - from: orchard
      to: packing
      transitTicks: 1
      capacity: 24
      baseCents: 600
      unitCents: 25
    - from: packing
      to: port
      transitTicks: 2
      capacity: 80
      baseCents: 1500
      unitCents: 17
  firms:
    - cashCents: 10000
      depots:
        - site: orchard
          stock: [{ good: fruit, quantity: 12 }]
    - cashCents: 10000
      depots:
        - site: orchard
          tariffCents: 100
          assets: [{ asset: truck, count: 1 }]
        - site: packing
          tariffCents: 160
          assets: [{ asset: truck, count: 1 }]
```

Submit these actions as seat zero, one at tick 0 and the other at tick 1. Advance through tick 3. No action is required from seat one, which has already posted tariffs in the initial conditions.

```json
[
  {"type":"ship","site":"orchard","to":"packing","good":"fruit","quantity":12,"carrier":1,"maxFee":1200},
  {"type":"ship","site":"packing","to":"port","good":"fruit","quantity":12,"carrier":1,"maxFee":1920}
]
```

The first move costs the carrier 600 + 25 × 12 = 900 cents. The second costs 1,500 + 17 × 12 = 1,704 cents. The customer pays 3,120 cents in all. At tick 3 the owner has 6,880 cents and 12 units of fruit at port. The carrier has 10,516 cents and the external account has 2,604 cents. Both truck services are available at their original sites. This is an origin-based service abstraction. Physically tracking the individual tractors and empty return legs requires the extension below.

An itinerary needs a connected path. A reverse edge exists only when declared. A ship action identifies `site` as its origin and `to` as the requested destination. An unreachable site can be intentional. Reject nonexistent endpoints, nonpositive transit durations, negative charges and ambiguous parallel edges without unique route IDs. Keep departure service capacity, payload per vehicle and simultaneous corridor occupancy separate once the richer model is enabled. Those constraints have different dimensions. An old field called `capacity` cannot safely supply all three. Preserve the old meaning with a versioned adapter.

A place need not be a market. A bridge connects two roads, a grain terminal has handling equipment, a dairy has a loading point and a wholesale market has orders. Requiring a market and a full asset inventory for every firm at every point would turn a regional graph into a quadratic storage burden. Instantiate sparse balances by firm, site and product as needed. Distinguish a connection to outside demand from a private warehouse. Route-specific tariffs and observed road conditions should survive a change in site ordering.

### Proposed physical extension

| Record | Essential fields | Owns |
|---|---|---|
| Place | ID, access, timezone, position, service calendars, named facilities | Topology and local availability |
| Route | ID, endpoints, mode, length in metres, speed or timetable, corridor ID, permitted asset classes | Connectivity, closures and capacity limits |
| Vehicle | ID, operator, owner, current place or leg, usable mass, volume, slots, compartments, energy | Occupancy, physical movement and readiness |
| Lot slice | ID, lineage, product, quantity, unit, mass, volume, condition, owner, custodian, place or container | Unique inventory and transformation history |
| Consignment | ID, slices, ordered legs, accepted terms, custody transitions, quoted amounts | Contractual movement and dependencies |
| Service reservation | ID, resource ID, interval, quantity, holder, priority, expiry | Active claim on a physical or institutional resource |
| Observation | Sampling time, available time, instrument, subject, unit, estimate, uncertainty, revision ID, audience | Accessible evidence |

For real-world maps, use a stable internal ID and optional [UN/LOCODE](https://unece.org/trade/uncefact/unlocode) for recognized transport locations. One named port can contain several competing terminal operators. Geocode those separately. A road-distance preprocessing pipeline can use [OSRM route or table results](https://project-osrm.org/docs/v26.4.0/http) with a documented profile. Retain the graph version, directional length, estimated travel time, restrictions and unreachable entries. A generic car profile is inadequate for a loaded truck on restricted roads. Freeze the results before a run. Live queries during replay would make a historical dispatch depend on today's road network.

Store large immutable graphs separately from per-tick state. Persist a reference to a verified content hash and record changes such as closures against route IDs. Load only relevant subgraphs. Administrative edits apply through dated events, with explicit handling for trips already on the road. Renaming a village should not invalidate a shipment.

### A single authoritative lifecycle

1. **Quote.** Name the origin, destination, lots, service window, vehicle class, compensation, expiry and consequences of missed acceptance. A quote alone claims no cargo or vehicle.
2. **Book.** Under one transaction, check permissions, stock, available funds and required reservations. Record who bears waiting charges, deterioration and nonperformance. A failed booking leaves no partial lock. A contingent connection may remain unreserved if the agreement explicitly allows that risk.
3. **Load.** A loading bay, operator and vehicle must overlap in time. Retain title until the contractual transfer event. Record actual loaded quantity and keep any shortfall in its original location. A trailer can leave with less than expected.
4. **Travel.** Move once per interval, consume fuel or charge, update condition and queue the next event. A blocked leg does not move cargo to the destination early. A sealed consignment occupies real space even if its contents become unsaleable.
5. **Receive.** Arrival at the gate starts a possible wait. Unloading transfers custody. Inspection can split accepted, discounted and disputed quantities. Every rejected slice still has a location and custodian.
6. **Settle.** Produce the agreed fee and invoice events. Apply payment only once when due. A truck may be available again while the invoice remains unpaid. Repositioning or a return load needs a subsequent dispatch or a pre-agreed itinerary.

[GS1 EPCIS 2.0.1](https://ref.gs1.org/standards/epcis/2.0.1/) provides useful distinctions between event and record times, reference to objects or quantities, business context and sensor elements. A [shipping container identifier](https://support.gs1.org/support/solutions/articles/43000734387-why-is-the-serial-shipping-container-code-sscc-important-for-transport-logistics-) can identify a logistics unit across changes of custody. Support an adapter for these concepts. Maintain separate internal identifiers for shipment, physical container, goods, buyer claim and bill. An observation of a pallet is insufficient proof that the buyer paid for it.

## 4. Physical mechanics that change the economics

### Freight and congestion

The simplified load constraint for compartments with homogeneous cargo is

```text
sum(q_i × kg_i) <= usable_payload_kg
sum(q_i × m3_i) <= usable_volume_m3
sum(slots_i)    <= slot_capacity
```

Additional compatibility and lot-splitting constraints can bind before any one limit. A carton, a tanker delivery and a bulk grain load each need a declared unit-to-mass conversion. Liquid volume can require temperature-dependent density. Model unavailable space and tare explicitly when those measurements are known. Avoid inferring cargo mass from dollars or mixing wet mass with dry mass.

For a road leg, progress through an interval is the lesser of remaining distance and effective speed times available driving duration. Split an interval at a closure or physical completion. A route calendar limits working time. A scenario can provide crew shifts, rest constraints, ferries and loading windows. Keep legal parameters local to the modeled jurisdiction and rule vintage. A travel delay does not automatically consume the same labor, energy or refrigeration as a longer drive.

A dock with setup time s and transfer rate r has service time s + q/r. If a bay is occupied until 10:20 and the truck arrives at 09:50, that half hour consumes vehicle time without releasing the next truck. Use half-open reservation intervals so a release at 10:20 permits a start at 10:20. Represent queue storage separately if a full loading yard blocks the access road. Freight cost then emerges from the actual path.

```text
carrier outlay = fixed dispatch + road fuel + stationary power
               + crew time + handling + tolls + repositioning
shipper expense = contractual service charge + agreed extras
```

The customer's charge is the carrier's income. A multicompany analysis should cancel that internal transfer. Fuel and electricity paid outside the chain still leave it. Missing an appointment might generate a contractual fee, a delayed delivery or both. Deduct only losses supported by the relevant events. Avoid a generic delay penalty on top of already modeled commercial consequences.

A regional weather event can affect several roads and farms simultaneously. [FHWA's rain and flooding overview](https://ops.fhwa.dot.gov/Weather/weather_events/rain_flooding.htm) describes effects on speed and road access. Associate affected edges with a weather cell, then add local incidents keyed by edge and physical time. A new bid must not change tomorrow's rain. When using observed travel times that already include congestion, do not impose the same congestion a second time.

### Condition and perishability

The [USDA truck transport handbook](https://www.ams.usda.gov/sites/default/files/media/Protecting%20Perishable%20Foods%20During%20Transport%20by%20Truck.pdf) treats refrigeration, airflow, loading and conditioning as material to shipment quality. [Jedermann and colleagues](https://pubmed.ncbi.nlm.nih.gov/24797132/) studied thermal behavior and monitoring during banana transport. A [Valencia orange container study indexed by FAO](https://agris.fao.org/search/en/providers/122436/records/67bc9ee97a9727816ad3371f) found substantial differences between shipments and comparatively limited within-container variation in several simulated attributes. Mass loss was an exception. This supports starting with individual shipment histories. It does not justify fitting the same curves to every commodity.

For a first-order thermal approximation under constant compartment air temperature A, a load with temperature T and time constant τ hours follows

```text
T_end = A + (T_start − A) × exp(−elapsed_hours / τ)
equivalent_hours += elapsed_hours × Q10 ^ ((T_mid − reference_C) / 10)
```

The second line is a midpoint approximation to a time integral. [FAO's postharvest review](https://www.fao.org/4/y5431e/y5431e04.htm) explains temperature-dependent deterioration and chilling injury. Use this form only over a supported range for a specific commercial attribute. A log of ambient air is a different measurement from product core temperature. Initial condition, packaging, humidity and airflow affect outcomes. A low-temperature injury mechanism may be needed in addition to thermal exposure. Never interpret this illustrative index as product safety or a universal disposal threshold.

A higher-fidelity module can compute compartment air temperature from leakage, door openings, equipment power, load heat capacity and heat exchange. Bound cooling by energy supply, reserve power and equipment capacity. A setpoint request does not guarantee the air reaches it. A contract can use a documented instrument reading as the acceptance criterion even when the simulated latent state differs. A corrected reading produces a revision or dispute, with no retroactive physical change.

### Worked six-hour tick

A hypothetical load of 60 crates at 12 kg and 0.04 m³ each uses 720 kg and 2.4 m³. The simulated truck can carry 900 kg and 3 m³. The road is 150 km. Loading needs 15 minutes of setup and 80 crates per hour. Driving at 50 km/h takes three hours. The receiving dock is occupied until 13:30, after which unloading takes half an hour. The world accepts a dispatch at 08:00. Both branches use the same product starting at 8 °C and the same seasonal forcing.

For illustration set τ = 3 hours, Q10 = 2 and reference temperature = 10 °C. Evaluate exposure in 15-minute pieces using the exact midpoint temperature for each piece. Numbers below retain unrounded state internally.

| Simulated time | Physical event | Product °C | Cumulative equivalent hours |
|---|---|---:|---:|
| 08:00–09:00 | Load with surrounding air at 22 °C | 11.97 | 1.010 |
| 09:00–12:00 | Travel with compartment air at 6 °C | 8.20 | 3.971 |
| 12:00–13:30 | Wait with compartment air at 18 °C | 12.05 | 5.505 |
| 13:30–14:00 | Unload at 18 °C | 12.97 | 6.101 |
| Alternative 12:00–13:30 | Use powered waiting bay at 6 °C | 7.33 | 5.253 |
| Alternative 13:30–14:00 | Unload at 18 °C | 8.97 | 5.693 |

The alternative replaces the final two stages. The trip, final custody time and quantity are identical. A hypothetical grade contract allows six additional equivalent hours from dispatch. The exposed consignment fetches $8 per crate, the protected one $10. With no other differences and a $35 powered-bay fee, the seller gains $120 in gross receipts and $85 after the fee. The bay operator gains $35 before its own costs. If the buyer pays the same amount in either case, immediate private revenue from the improved condition vanishes. Remaining quality still differs. These outcomes require no predefined bonus for cooling.

The truck cannot depart again from the farm at 14:00. Its actual location is the receiver. In a six-hour world, rounding each of the four stages up to a tick would represent 24 hours instead of six. A single rounded trip duration would lose the waiting exposure. Use internal events at the actual stage times, then publish a tick boundary. An extra 15 minutes of waiting pushes unloading into the next tick. Missing a cutoff should change the next feasible appointment under the receiver's calendar.

## 5. Programmable machinery without resident agents

Three concepts need separate interfaces.

- **The external operator** chooses a goal and sends instructions. It might be a human, a script or an RL system. The simulation cannot depend on its availability or opinions.
- **The equipment program** is a finite instruction set installed by an authorized party on a simulated asset. It can respond to local observations, retain limited state and request permitted actions.
- **The physical plant** determines whether an action occurs and by how much. Its configuration defines passive behavior when no program is installed, energy runs out or a command expires.

Several precedents help place this boundary.

| Precedent | Lesson for Acreworld |
|---|---|
| [ISO 11783-10](https://www.iso.org/standard/61581.html) and [AEF ISOBUS functions](https://www.aef-online.org/aef-tour/) | Separate work exchange from the specific capabilities supported by terminal, tractor and implement. Spatial logging and section control can be different capabilities. |
| [AgGateway ADAPT work record](https://adaptstandard.org/docs/work-record/) and [Deere Field Operations](https://developer.deere.com/dev-docs/field-operations) | A field job can have multiple operations. Preserve completed work and evidence at the applicable field or crop zone. A planned area is not the completed area. |
| [FarmBot sequences and Lua](https://developer.farm.bot/docs/lua) | Operators can progress from scheduled sequences to conditional local logic. That progression need not expose a general programming language in the authoritative runtime. |
| [Fields2Cover](https://fields2cover.github.io/) | Coverage planning can produce headlands, swaths, routes and feasible turns externally. The world can consume a work plan and apply time, fuel, access, overlap and physical constraints. |
| [IEC 61131-3](https://webstore.iec.ch/en/publication/68533) and [W3C SCXML](https://www.w3.org/TR/scxml/) | Explicit program structure, states and transition rules make a controller inspectable. A bounded subset is enough for the first version. |
| [Factorio circuit network](https://wiki.factorio.com/Circuit_network) and [Screeps tick semantics](https://docs.screeps.com/game-loop.html) | Distinguish reading an observation from executing a requested action. Support local signals, threshold controls and memory. Client latency does not control the world clock. |
| [ISO 18497-1](https://www.iso.org/standard/82684.html) and [ISO 18497-4](https://www.iso.org/standard/82688.html) | Real autonomous machinery has its own design and verification disciplines. Simulated success provides no certification or authority to actuate real machinery. |

These links establish useful concepts. They do not imply protocol conformance. The [FAO review of agricultural automation](https://www.fao.org/4/cb9479en/online/sofa-2022/executive-summary.html) also makes capital needs, service access and adoption context relevant variables. A firm could hire a contractor with a compatible implement for one day. Ownership need not be a prerequisite for using the technology.

### A bounded first runtime

Start with a versioned state table, a small set of typed predicates and delayed intents. No arbitrary code loading, network, filesystem, random source, clock access or unbounded collection iteration. An external client can write programs in its preferred language and compile to a narrow intermediate representation. [CEL](https://cel.dev/) offers an example of a restricted expression language if operator demand grows. A typed predicate tree is sufficient for simple devices.

Illustrative future device module, separate from starting-world YAML and inactive until installed by the owner.

```yaml
program: chill-hold-v1
asset: trailer-12
periodMinutes: 15
initial: parked
states:
  parked:
    - when: [cargo_present, eq, true]
      request: reserve_power
      next: waiting
  waiting:
    - when: [reservation_status, eq, granted]
      request: enable_chiller
      next: requested
    - when: [reservation_status, eq, denied]
      request: emit_notice
      next: parked
  requested:
    - when: [measured_power, gt, 0]
      next: powered
  powered:
    - when: [cargo_present, eq, false]
      request: release_power
      next: parked
```

This incomplete illustration omits recovery from a lost confirmation. A production program needs an explicit timeout and instructions for stale evidence and partial service. A controller that assumes a reservation proves refrigeration is running will fail during a power interruption. Separate requested mode and measured output in the state visible to the owner.

1. **Install.** Validate schema, asset capability, owner permissions, units, bounded storage, allowed outputs and activation time. Freeze the normalized program, interpreter version and content digest. Make changes effective only at a defined boundary. Recheck authority after transfers or revoked leases.
2. **Sample.** At each due instant, assemble the device-local observation from available measurements and receipts. The device may see a wired sensor before a remote owner sees the upload. It may never read future weather, unmeasured condition or competitors' orders.
3. **Evaluate.** Use the first matching guard in declared order. Permit one state transition and at most one intent per invocation. No implicit transitions or same-instant recursion. A missing observation has an explicit unknown state. A stale measurement fails a freshness guard.
4. **Commit.** Record the intent and controller state atomically. Give each invocation a stable key spanning asset, program version, scheduled instant and sequence. Resolve competing requests using the same resource rules as other commands. Activation is prospective. Replacing a program cannot replay its predecessor's unsettled order.
5. **Respond.** Emit actual output, resource consumption and failure reasons. A faulted device enters its declared passive state and produces an owner-visible receipt. Physical processes continue. Never start an undeclared backup policy to compensate for a poor program.

A possible initial budget is 32 states, eight guards per state, 256 primitive evaluations and 256 bytes of persistent memory per device invocation. These are design hypotheses. A deterministic budget is necessary even if the host has generous CPU allowances. Issue a reproducible fault when a program exceeds its own quota. If host execution fails, roll back the world step and retry from the prior committed state. Charging one company for an unlucky process scheduling delay would make replay depend on the host.

[Cloudflare Workers WebAssembly](https://developers.cloudflare.com/workers/runtime-apis/webassembly/) supports precompiled modules and the platform imposes [resource limits](https://developers.cloudflare.com/workers/platform/limits/). A trusted compiled physical model can be a deployment dependency. User-defined behavior should enter as validated data. Make any future programmable extension prove deterministic execution, bounded resources and isolation before exposing it. Do not run model inference or call a third-party endpoint inside tick persistence.

### How a machine becomes economically meaningful

The [Iowa State field capacity guide](https://www.extension.iastate.edu/agdm/crops/pdf/a3-24.pdf) separates theoretical area rate from efficiency after turns and delays. For a machine of width w metres, speed v kilometres per hour and a dimensionless efficiency η, effective rate in hectares per hour is w × v × η / 10. With hypothetical values of 6 m, 5 km/h and 0.75, the result is 2.25 ha/h. At 6 t/ha a harvester produces 13.5 t/h. A 9 t bin fills after 40 minutes. A cart arriving at minute 55 imposes at least 15 minutes of waiting unless the work plan changes. If the unload also occupies the harvester for five minutes, the first hour harvests only 9 t.

Define exactly what η covers. If explicit queues and turns are simulated, remove their average effect from η. Otherwise idle time is counted twice. Apply the same discipline to weather and logistics delays. Field geometry matters when an extra turn changes the feasible working window. A coarse area-rate model is adequate when a downstream mill is the binding constraint and field variations cannot change arrivals materially.

## 6. How to integrate this with the proposed engine

A generic kernel can own simulated time, immutable configuration identity, typed requests, stable entity references, a deterministic event queue, scoped observations, admission limits, journal and replay. It does not need to know what a dock, apple, truck or farm is. Optional modules declare the resource types they own, input events, output events, units and dependencies. Give every state variable one writer.

| Module | Own state | Emits |
|---|---|---|
| Access and capacity | Named claims and leases for finite intervals | Reserved, released, refused, expired |
| Spatial network | Directional edges, closures and timetable availability | Entered, interrupted, reached node |
| Transport | Vehicle state, manifest and progress through legs | Picked up, arrived, unloaded, available |
| Inventory | Lot lineage, quantities, location, custody and title | Split, moved, regraded, written off |
| Thermal process | Compartment conditions, product condition and thermal history | Exposure, quality observation request, power demand |
| Equipment runtime | Installed instructions, private registers and next invocation | Typed intent, fault, diagnostic |
| Evidence | Measurements, delivery delays, instrument calibration and revisions | Owner-visible sample or notice |
| Contracts and accounts | Terms, claims, payment events and balances | Accepted, disputed, invoice, payment |

Use one resource transaction for a pickup that changes custody, locks a trailer and commits the fee. Modules can validate and propose deltas without independently persisting half a change. At a shared timestamp first finish continuous exposure up to that instant, then apply shocks effective there, finish work already physically completed, release resources, process due observations and intents, allocate capacity, and start new intervals. Publish the exact tie-break policy. Define effects at the right boundary once. A completion at 14:00 appears in the frame closing at 14:00 and cannot be executed again when the next frame begins.

A failing design would evaluate every vehicle against every route or every site each minute. With 1,000 firms and ten machines each, polling each device every 15 minutes within a six-hour tick yields 240,000 invocations. At the hypothetical limit of 256 evaluations that is 61.44 million primitive evaluations per world step before physical work. Wake only due devices. Integrate passive exposure analytically across quiet spans. Coalesce identical global observations while retaining device access boundaries. Benchmark the worst case with all machines awake. If a single step cannot finish inside the host budget, use a versioned boundary input snapshot plus deterministic private work chunks and a final atomic publication. Readers must see the last fully committed world until publication. Initially keep connected trading regions in one consistency domain.

## 7. Evidence collection and disconfirmation

**Rates are observations of a market.** [USDA's refrigerated truck datasets](https://www.ams.usda.gov/services/transportation-analysis/agricultural-refrigerated-truck-quarterly-datasets) distinguish shipment volumes by origin and commodity from rates by origin and distance. In the [third quarter 2025 report, pages 3–4](https://www.ams.usda.gov/sites/default/files/media/RTQ3rdQuarter2025.pdf#page=3), the selected US 501–1,500 mile routes averaged $2.60 per mile in Q2 and $2.24 in Q3. A hypothetical 900-mile trip priced by those means differs by $324. Neither figure identifies an individual carrier's fuel expense, loading delays or margin. The report also flags a break in coverage affecting the short-haul series. Missing regional cells and registered movements under a ton should never become evidence of free trucking or zero shipments.

Use the [Freight Analysis Framework](https://www.bts.gov/faf/faf5) for broad origin, destination, commodity and mode totals. Use the [grain transport report](https://www.ams.usda.gov/services/transportation-analysis/gtr) and [grain truck and ocean advisory](https://www.ams.usda.gov/services/transportation-analysis/gtor) when building a bulk commodity scenario. Preserve the distinction between an annual flow, a lane quote, a booking, an arrival scan and a final invoice. No defensible conversion turns an annual freight total into a six-hour dock queue without further assumptions.

| Claim under examination | Evidence required | Reason to reject or narrow the mechanism |
|---|---|---|
| Truck availability follows from modeled travel and service | Vehicle pings, gate and dock scans, job calendars, empty moves | A vehicle routinely performs overlapping jobs or returns without a feasible leg |
| Equipment capacity constrains production | As-completed work records, covered area, fuel totals and idle intervals | Busy time exceeds available shift hours or simulated headland losses appear twice |
| Improved cooling preserves a measurable attribute | Same-load air and product readings, dated inspections, packaging and initial grade | Matching air traces conceal systematically wrong product condition |
| A sensor changes decisions through accessible evidence | Sample, delivery and revision timestamps with operator actions | Client can reconstruct a future measurement from an earlier frame |
| Trade changes custody and debt coherently | Manifest, intake ticket, invoice, settlement and credit note | One lost consignment creates two paid invoices or disappears without an explicit loss |
| Transfer queues materially change outcomes | Matched service requests before and after terminal capacity changes | Increasing a nonbinding capacity raises output with no physical pathway |

Calibrate travel, handling, heat transfer and accounting separately before combining them. Hold out entire lanes, facilities, harvests and equipment families. Compare tail delays, simultaneous failures and conditional exposure distributions alongside means. An observational difference between refrigerated and unrefrigerated loads can reflect initial grade, route length or customer selection. Pair branches on the same starting state and weather to isolate a modeled mechanism. Historical causal claims still need their own evidence.

**Recommended build order.** Keep named sites and directed routes with immutable IDs as the first layer. Then separate vehicle location from cargo location and add dock reservations, actual arrival and acceptance. Next expose condition, metered energy and delayed readings. Add optional equipment programs after a manual operator can already issue every allowed command through the same validation path. Only then consider road microsimulation, detailed field geometry or an additional programming language. The first end-to-end case should fit on a single receipt trace and show a physical, commercial or informational consequence for every feature introduced.
