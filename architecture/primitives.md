# What should be reusable across worlds?

> This design study describes the 0.2 baseline. See [physical accounting in 0.3](physical-ledgers.md) for the implemented changes to freight, equipment, material flows and water.

## Smallest demonstrated core

The [current kernel](../src/core/kernel.ts) owns a versioned definition envelope, a keyed random draw and the transactional shape of one local step. It accepts domain admission, execution and verification functions. The [YAML adapter](../src/core/yaml.ts) parses plain data and accepts a decoder. Neither source file imports a crop, truck, market, policy, owner, Worker or MCP type.

An agricultural ruleset chooses how to interpret setup fields and elapsed time. It supplies admission rules and the sequence of operations. The current [implementation](../src/engine.ts) still couples several domains inside ordinary TypeScript functions. The rest of this document describes the next boundaries to extract. No third-party plugin API is required to run version 0.2.

A second simulation provides a test for the abstraction. Imagine a water utility with reservoirs, pipes and demand zones. It can use the same seed, time index, replay convention, observation boundary and validation mechanism. It may have no money, companies, auctions or competition. A core type that requires a seller, a vehicle or an account would be too specific. A type consisting only of unstructured JSON and optional callbacks would provide too little protection.

## Ownership of primitives

| Layer | Owns | Excludes |
|---|---|---|
| Kernel | World identity, clock index, deterministic ordering, named randomness, atomic transition convention | Product catalogs, ownership theory, price semantics, utility |
| Authoring | File parser, version checks, typed module configuration, cross-reference pass, compiled input | Secrets, remote calls, executable expressions, hidden policy code |
| Shared domain libraries | Optional quantities, calendars, directed graphs, lot splits, reservations, claims and due events | A requirement that every world import every library |
| Agricultural rules | Growth, condition changes, processing, property conventions, settlement and admissible actions | Model providers, policy optimization or privileged private information in public views |
| Runtime adapters | Authentication, persisted input and state, clocks, retention, telemetry transport | Authority to invent actions or alter a price when a request is late |
| External participants | Goals, budgets, planning, control loops, user interfaces, reports, learned policies | Direct mutation of authoritative state |

### Names, units and time

Prefer stable, scoped identifiers. A site's name in an API is an ID. A display name can change without invalidating a route. Distinguish party, legal owner, operator, custodian, physical location, lot, obligation and message. A freight company can hold a lot it has no right to sell. A lender can hold an interest without ever touching the goods. The authenticated seat is an access mechanism. When participants can change during a run, make it a grant over persistent party IDs.

For a more detailed build, represent a quantity as a scaled integer plus unit, a money amount as minor units plus currency, and an instant as a world boundary and optional within-tick offset. Reject a sum across unlike units. Name the conversion operator and its residuals. For example, crushing a fruit lot must account separately for juice, pulp, and discarded material at consistent moisture bases. A count of crates cannot be subtracted from a tank measured in liters without the conversion.

Keep the time primitive dimensionless in the kernel. Declare the physical duration in each ruleset. A daily model, a six-hour market and a refrigeration controller integrating in minutes need different clocks. The ordered outer tick can invoke deterministic inner integration where precision changes the outcome. It should never call the wall clock to determine elapsed biology.

### Three kinds of event

1. An **intent** requests an effect. An actor may submit a bid, a machine may request a pump cycle, or an administrator may schedule an authorized rule change. Admission reserves no goods unless that action says so.
2. A **scheduled change** describes a future transition that has already been committed, such as a delivery due at a depot. The responsible module owns preconditions and failure handling. Each due event has one durable identity.
3. A **fact** records what actually occurred, including rejection, amount, elapsed time, counterparties and visibility. Receipts are projections of facts. A subscriber cannot rewrite the recorded result.

A durable due-event key could be (dueTick, phase, offset, creatorModule, sequence). Within one phase a handler can enqueue future work, never insert work into an already completed phase. A closed phase prevents accidental dependence on listener registration order. A dispatch due now can fail because capacity was consumed by another command. The rejection is a fact too.

## Proposed module contract

A module is a reviewed local package with explicit prerequisites. The following is an illustrative type sketch. It deliberately omits runtime imports and is not a supported API yet.

```ts
interface Module<Config, State, Services, Intent, Fact> {
  id: string
  revision: string
  requires: readonly string[]
  provides: readonly string[]
  decode(input: unknown): Config
  initialize(config: Config, services: Services): State
  reduce(state: State, input: readonly Intent[], services: Services): {
    state: State
    facts: readonly Fact[]
  }
}
```

Use typed Effect error channels for fallible operations and typed services for restricted capabilities in the real implementation. Keep fallible external I/O at the edge. A deterministic calculation can be a pure function. A module's public service should expose only the operations a dependent module needs. Do not hand every plugin an editable snapshot and hope that conventions preserve its invariants.

**Registration happens once.** The build imports an allowlist of implementations. The world definition selects a compatible ruleset and supplies its inputs. The composition stage verifies version ranges, rejects dependency cycles and missing services, evaluates reference integrity, then builds a fixed schedule. Two modules cannot own the same authoritative balance. Multiple sources can submit candidate intents to its owner. Pin the schedule and schemas to the world's executable version.

**Loading is separate from activation.** A client can load a read-only analysis plugin at any time. A module that changes an authoritative transition requires a new experiment or migration. A save should record the initial manifest, implementation versions, resolved parameters, current tick, outstanding commitments, private state and journal cursor. No hidden fallback to a newly installed default is allowed for old worlds.

### Where modules meet

| Module | Owns | Other modules can request |
|---|---|---|
| Parcel and soil | Water stores, land history, exposure | Reserve land, deliver water, debit a verified uptake |
| Biological process | Cohort or crop development | Consume allocated inputs, emit output lots and residue |
| Lot registry | Product identity, composition, current condition, split ancestry | Split or merge under compatible conditions, transfer title, record loss |
| Freight | Vehicle itinerary, capacity, custody interval, arrival | Reserve capacity, dispatch, collect a delivery receipt |
| Exchange | Accepted interest, priority, proposed fills | Reserve stock and funds, settle a matched transaction |
| General ledger | Cash positions, holds, claims, liabilities and posted references | Authorize, reserve, post, reverse by compensating entry |
| Agreements | Delivery promises, grades, contingencies, cure dates | Verify conditions and exercise a previously defined remedy |
| Observation service | Availability, access grants, measurement history, corrections | Project a reading as of a decision time |
| Reporting client | Named valuation convention, valuation time, scope | Read authorized snapshots without changing the world |

A transaction that needs independent modules has a named coordinator. Selling a lot updates reserved cash, lot title and a claim together or does none of those things. The economic terms live in the exchange or agreement. The ledger enforces balances. Neither decides a new selling price because a payment failed. Keep all these steps in one local transaction until there is a measured need for a distributed protocol.

## Five mechanisms that must compose

### Biological memory

Persistent state matters when the consequences outlive the activity that created them. Store a parcel independently from its current operator and store the cohort independently from this season's operating plan. Leasing a field transfers rights for a period. It should not erase prior nutrient removal, accumulated water or the age of an orchard. A field can carry a slowly changing soil stock, a faster crop stock and a short-lived weather exposure simultaneously.

An experiment can start with two fields having the same moisture and different histories. Under the same action and subsequent weather, a difference in output should arise only through a documented state variable. If history affects nothing, omit it or label it decorative. If a lease changes the physical field, report the explicit intervention that caused it. The pilot only maintains the soil-water store over an outdoor job. Multi-season soil and cohort records remain future work.

### Perishability

A lot carries its own age and exposure. Selling it cannot reset the clock. A split preserves condition at the boundary. A merge must retain enough lineage to prevent expired product being silently rejuvenated. Record how long a lot waited to load, how long it traveled and how long it waited for inspection. Each interval occurs once. A temperature observation can arrive after the deterioration it reveals.

The current implementation reduces remaining life under ambient, hot and cooled conditions. This makes lead time meaningful. A future model should track the latent condition separately from observed grade. Compare two otherwise identical routes with different delays and verify they consume the right exposure. Never interpret the illustrative shelf-life variable as a real food-safety threshold.

### Information asymmetry

Store true process state privately. An observation has a target, measurement time, release time, access scope, uncertainty, instrument and revision identity. A delayed correction never changes what a participant could see in an earlier frame. Let two firms buy different information about the same asset. A third can sell information if it has rights to disclose it. A useful observation can be worthless if it arrives after the decision deadline.

Separate keyed randomness by location, source and time. Asking again should return the same cached observation unless the action explicitly pays for another measurement. Sampling more sensors must not change the next storm. Test noninterference by varying one private balance and comparing unrelated firms' authorized views before any real transaction connects them.

### Interdependence and waste

Make useful residuals tradable by creating an identified lot when a transformation produces them. A press can leave pulp that a nearby business can accept at a price. If no one accepts it, disposal can occupy storage or consume funds. Removing a buyer should change the processor's options without a rule that directly penalizes the processor.

For illustration, a batch accepts 1,000 kg on a specified wet basis and produces 620 kg liquid, 300 kg recoverable solids and 80 kg recorded residual. The combined material ledger must balance to 1,000 kg. If a downstream process lists both 300 kg solids as an input and an unchanged right to sell all 300 kg, it is minting matter. A closed loop should be audited against mass, time, energy, loss and capacity together. These illustrative numbers are a conservation example.

### Multiple objectives

The world can enforce a permit, charge a fee, transfer a subsidy, recognize an agreement or track unpaid amounts without judging the participant's goal. A lender might prefer liquidity. A cooperative might prefer maximum member access. A water authority might minimize shortfalls. A business might protect cash long enough to survive a poor season. None requires a privileged objective inside the kernel.

The [NEV report](../scripts/nev.ts) is deliberately downstream. A user can select different valuation bases for the same observations. An unpriced warehouse is an unknown value. An observer must be able to remove the valuation module and recover exactly the same command outcomes, even when a report would show negative net value.

## A concrete integration test for the proposed architecture

Consider an outage at a packing facility with a contracted truck already approaching. The power module records the start once. The cold-room module updates temperature or exposure through the next time interval. The sensor releases its last sample with the correct delay. The carrier checks in and competes for a bay. The lot registry retains title until the contract's transfer point. The buyer accepts a quantity under agreed conditions. The ledger releases the appropriate funds. A delayed test result triggers a dispute only if the parties' terms allow it.

Branch the same tape at the beginning of the outage. Change only the booking schedule. The vehicles, meter readings, accepted grades, settlement dates and disposal costs can diverge. Rainfall, unrelated payments and prior observations must remain fixed. This single situation tests five independently developed modules more effectively than an integration test that merely asserts the total cash balance rose.

## When to split the library

Keep the kernel in the repository while interfaces are changing. Require two genuinely different premises to consume a proposed shared abstraction. A second crop type is not a second premise. A water distribution system with no trading or firms is. Verify that both can initialize, advance without any active client, replay, reject invalid inputs and publish scoped observations without importing either other's domain code. Extract only what both need. A package manager, binary extension format and user-uploaded module loader can wait until that test establishes their value.
