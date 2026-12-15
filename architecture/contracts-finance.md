# Contracts, financial instruments and an optional NEV statement

**Architecture proposal.** The pilot at revision `24a40b9` supports spot exchange, a simple outside credit line and delayed release of sale proceeds. The designs below are proposals for the next version. All example figures are fictional simulation parameters. The source materials illustrate mechanisms and institutional alternatives. No example prescribes legal terms, a real clearing policy or a financial strategy.

## Decision

Start with **one physical delivery agreement** and a durable ledger that can express holds, payments, debts and title separately. Use the same machinery for a freight service. Then introduce a tightly bounded cash-settled price agreement. Defer a futures exchange until there is enough market activity to determine defensible settlement prices, plus a tested default procedure. Let researchers enable each market separately.

Keep NEV, or net economic value, as an optional read-only report. It can answer how the value attributable to a firm changed. It cannot authorize spending, trigger liquidation, determine survival or rank participants. A refrigerated warehouse may increase its operator's estimated wealth while weakening immediate liquidity. Both facts matter. The operator's goals belong outside the simulation.

There are no built-in decision makers in this design. Firms enter offers through participant commands. Rules release escrow, inspect evidence and settle debts when specified conditions occur. A settlement office is a deterministic accounting convention. It does not invent orders, initiate negotiations or decide a participant's interests.

## 1. What the pilot gets right and what would break

In the [current auction](../src/domain/market.ts), buyers surrender cash immediately and a seller receives a claim released at t+2. The [money identity](../src/domain/world.ts) counts these pending proceeds alongside free cash and the outside account. This is a funded delay. Calling it unsecured trade credit would add counterparty risk that the transaction never had. In the first migration, preserve every outstanding claim and its release tick. Reclassify it as restricted proceeds with a durable ID. Do not debit the buyer again.

Current lot records carry product, quantity and lifetime. The [shipping path](../src/domain/operations.ts) debits the fee at dispatch and preserves the shipper's ownership. There is no unique lot, quality inspection, consignment reference, lien or persistent reservation key. A future contract cannot settle simply by finding a sufficiently large balance at a destination. That could count a customer's prior inventory twice. Each delivery needs a receipt tying the specified contract to the movement of identified goods. A separate contract for logistics must coexist with the sale.

A fair first question is whether to generalize the auction. A spot order expires at one boundary. A bilateral commitment can survive for dozens of boundaries without an order book. Preserve two distinct lifecycles. Share the machinery that ensures every resource is spent once.

## 2. Real economic distinctions worth implementing

| Evidence | Decision for the simulator |
|---|---|
| [USDA ERS on agricultural contracting](https://www.ers.usda.gov/topics/farm-economy/farm-structure-and-organization/farm-structure-and-contracting) distinguishes marketing and production agreements. | Model ownership as a recorded right. A grower can own output and promise delivery, or hold someone else's stock and earn a service fee. In the second case their balance sheet excludes the customer's stock. |
| [Iowa State Extension on grain contracts](https://www.extension.iastate.edu/agdm/crops/html/a2-73.html) documents several pricing arrangements, quality terms and shortfall exposure. | Separate physical performance from the price formula. Start with a fixed amount per unit. Introduce reference price plus local differential only after defining when that reference becomes observable. |
| [USDA AMS commercial terms](https://www.ams.usda.gov/rules-regulations/paca/common-terms) and [good delivery guidance](https://www.ams.usda.gov/rules-regulations/paca/good-delivery) illustrate perishable shipments, commercial units and condition evidence. | Record who bears transit risk, how acceptance is grouped, where quality is measured and what time evidence arrives. A single shipment and twenty independent lots may have different acceptance rules. |
| [EVE Online courier contracts](https://support.eveonline.com/hc/en-us/articles/203218982-Courier-Contracts) package cargo, use collateral and allow explicit failure after a missed deadline. | Attach a manifest to a courier obligation. Make late treatment explicit. A grace option followed by a deterministic timeout protects an unattended world from permanently blocked cargo. |
| [FINOS Common Domain Model event design](https://cdm.finos.org/docs/event-model/) distinguishes a product definition, a trade state and a lifecycle event with primitive instructions. | Use versioned terms and immutable transitions. A single execution can affect several trades and several transfers. There is no need to embed the entire financial standard. |

A produce contract may use strict all-or-nothing acceptance per consignment, a tolerance or a quality-adjusted price per independently tendered lot. Pick a documented convention per template. Commercial interpretation of delayed evidence is a separate research question. The numerical example below uses independent lots and mechanical acceptance, with no claim that this is a default rule in any jurisdiction.

## 3. Boundaries and records

The **simulation core** needs deterministic time, admission, stable IDs, ordered effects, visibility, transactional commit and replay. A general model of resource reservations can be shared when a second domain needs it. Currency, receivables, credit limits and agricultural grades belong to optional modules. An instance with no money should be able to load the core unchanged.

| Owner | Authoritative records | Inputs and outputs |
|---|---|---|
| Inventory and logistics | Divisible lots, lineage, title, custodian, physical location, in-transit quantity, expiry and delivered condition | Accept reservation and movement requests. Emit measured facts, including losses. |
| Ledger | Free and restricted balances, holds, loans, claims, postings, status of every settlement | Enforce unit-specific conservation, credit authorization and conservation of each claim. Emit transfer receipts. |
| Agreements | Offers, accepted terms, remaining obligations, evidence requirements, remedy and timeout | Consume signed commands and physical facts. Submit a transaction containing requested title changes and ledger postings. |
| Index publication | Versioned observations, methodology, validity status, release time, correction history | Publish a fixing that instruments may reference under their terms. |
| Derivatives | Terms, positions, reserved collateral, calls and settlement status | Require index publication and ledger capabilities. A purely financial instrument cannot request a physical harvest. |
| Reporting | Rebuildable views, mark inputs, valuation notes and coverage | Consume authorized snapshots. Removing the entire reporting layer must leave the transition trace unchanged. |

Here, a signed command means one attributable to an authenticated seat within a world. No separate public-key infrastructure is assumed. Bind a legal-economic party ID to the authenticated seat in scenario configuration, then persist that party as the owner. The same operator may control two legal entities and a party may delegate access to several clients. Keep party identity independent of seat credentials.

Split lots by writing child IDs with their parent, original receipt, age, grade and encumbrance. Splitting ten units into six and four preserves ten units. Reassignment changes title only. A carrier can have custody of all ten with no ownership at all. Reserve eligible amounts by owner, lot, quantity, purpose and expiry. Treat a pledge, an exclusive delivery hold and an outright sale as incompatible unless an explicit release instruction is part of the same commit. A reservation is never fresh inventory. Spoilage can reduce a held lot, and that loss must reach the agreement as a shortfall.

The contract module should be able to request a hold but incapable of rewriting balances. Stage a complete list of requested changes, ask each owning module to validate on an isolated draft, then commit the complete set or discard it. This is important when the final change fails after the other side's cash was already earmarked.

### Starting conditions in YAML

This example is an **illustrative fragment** of module-owned configuration. It is not a valid pilot request. The host schema names the enabled handlers and their versions. Each handler owns the schema for its configuration. A distinct scenario can leave the whole financial block out.

```yaml
agreements:
  version: 1
  templates:
    - id: orchard-delivered-v1
      kind: physical-forward
      acceptance: per-lot
      custodyEvidence: receipt-at-destination
      titleTransfer: accepted-delivery
      riskTransfer: accepted-delivery
      buyerFunding: fully-reserved
      sellerBondCentsPerLot: 200
      settlementDelayTicks: 2
      unresolvedEvidence: refund-and-release
  openingOffers:
    - id: offer-17
      template: orchard-delivered-v1
      seller: orchard-coop
      buyer: urban-packer
      product: fruit
      deliverTo: central-wharf
      unitsPerLot: 2
      lotCount: 10
      priceCentsPerUnit: 500
      minRemainingQuarterTicks: 8
      acceptBefore: 3
      deliveryStart: 12
      deliveryEndExclusive: 17
      evidenceEndExclusive: 19
```

Validate party and product references, location IDs, positive integer units, maximum notional, currency, deadlines, compatible inspection capability and available visibility at load. Use safe integer multiplication or wider internal integers with a canonical decimal wire encoding. Prevent nested YAML object references from mutating previously loaded terms. Freeze a canonical version of resolved terms and digest them with the scenario and rule versions. Refuse a template whose funding, grade or timing assumptions depend on a disabled extension.

An opening offer commits no balance. To create an already accepted agreement at tick zero, route the full reservation and grant of rights through the same validators used for live acceptance. Reconcile the opening journal. Reject contradictory states such as buyer cash 100, escrow 100 and opening equity 100 when there is no corresponding liability. This prevents the YAML route from creating richer firms than an equivalent sequence of commands.

## 4. Proposal, performance and settlement

Offer creation and acceptance should use ordinary plan actions and the existing authentication boundary. Expose the caller's active agreements, authorized offers, outstanding evidence and ledger balances through observation or dedicated paginated reads. Private prices stay between parties unless the institution specifies disclosure. Neither unilateral proposals nor confidential deliveries become public price observations by accident.

A proposal includes the template version, economic parties, quantity convention, timing, destination, price reference, currency, quality convention, remedy and access policy. Counteroffers create new IDs linked to their predecessor. Acceptance includes the exact terms digest and expected revision. Amendment after acceptance requires both parties and revalidation of holds. A materially different offer cannot inherit consent.

Use separate state machines for the envelope, individual delivery obligations and payments. An accepted delivery with a funded payable due later remains a valid state.

| Object | Transition | Guard and effects |
|---|---|---|
| Offer | Published → accepted | Named counterparty accepts a live revision. Lock both required balances atomically. Create dated obligations. |
| Offer | Published → withdrawn, expired or superseded | Reject later attempts to accept. Use only one transition out of the live revision. |
| Delivery | Outstanding → tendered → inspected | Match the manifest and destination, validate delivery time and retain the physical measurement, inspection time and publication time. |
| Delivery | Inspected → accepted or rejected | Apply the pinned test to each contractual unit. Transfer title, accrue funded proceeds and release the matching bond share for each accepted unit. Route rejected goods under explicit salvage terms. |
| Remainder | Outstanding or rejected → short | At final cutoff resolve remaining undelivered units, release unused purchase cash and execute the agreed remedy within its bound. |
| Remainder | Tendered → evidence unavailable | Apply a separate evidence timeout. A missing message cannot establish that a carrier damaged the product. |
| Payment | Restricted → payable → released | Transfer beneficial interest at acceptance, release at the contract's maturity tick, mark each posting final exactly once. |

Choose an observation convention before implementing the deadlines. One consistent choice uses the boundary number at which a physical event becomes effective. A truck arriving at boundary 16 is eligible for the window [12,17). Boundary 17 is late. An inspection published at 18 may prove that the arrival was timely. At boundary 19 the evidence window has closed. No backdating of a participant's input is allowed.

At an opening boundary, first resolve maturities and evidence already effective, then process cancellations and expiry before new acceptance of that same offer. Previously published offers are eligible for acceptance. A newly published offer becomes visible at the next boundary. Apply the host's stable command precedence to competing acceptances and holds. Execute spot trading against the unreserved remainder. On transition to the next boundary, process arrivals and observed condition before evaluating deadlines at that boundary. Explicit half-open rules decide eligibility at equality. Store event effective time, visibility time and commit sequence separately so a tick retry cannot repeat an earlier phase.

If an agreement requires disputes, start with a deterministic evidence hierarchy and a bounded appeal period. Later versions can include a participant-operated arbitration seat with a specified default on silence. An LLM does not interpret prose as binding execution logic. Descriptive notes remain inert.

### Worked delivery and accounting trace

The illustrative offer has ten independently accepted lots of two units. Its buyer reserves 10,000 cents and the seller posts 2,000 cents. It permits production after signing, so no guarantee of crop availability is fabricated. Assume the buyer starts with 15,000 free cents and the seller with 3,000. Freight, tax and production costs are omitted here to isolate the ledger.

| Boundary | Balance transition in cents | Physical obligation |
|---|---|---|
| 2 | Buyer free 5,000 plus reserved 10,000. Seller free 1,000 plus bond 2,000. | Ten lots promised. |
| 16 | Eight lots pass. Move 8,000 of buyer reserve into seller proceeds due at 18. Release 1,600 of bond. | Buyer obtains 16 units. Four units rejected remain with seller under these terms. |
| 17 | No replacement arrives. Release remaining buyer reserve 2,000. Transfer remaining seller bond 400 to buyer. | Two lots close short. Assume evidence is already complete. |
| 18 | Move funded proceeds 8,000 to seller free cash. | No further transfer of goods. |

Final free cash equals 7,400 for the buyer and 10,600 for the seller. The total remains 18,000 at every step when restricted balances are included. A separate nonrefundable carrier fee would debit its payer and credit the carrier. It changes neither delivered quantity nor the buyer's purchase payment.

A different version could allow 30-day trade credit after acceptance. Then create a payable and receivable of 8,000, with the same ID and opposite sides. Until collection the buyer retains the cash. Defaults can now affect the seller's solvency. The pilot's funded proceeds and an unfunded trade receivable must never both attach to the same amount.

### Ledger mechanics and persistence

Use integer balances and immutable groups of transfers. The [TigerBeetle two-phase transfer design](https://docs.tigerbeetle.com/coding/two-phase-transfers/) offers a useful distinction between posting, releasing and expiring a hold. Its partial posting releases the unused balance. For staged delivery, either use independent holds by lot or deliberately replace a larger hold and reserve its remainder in one atomic change. A copied partial-post rule could release the full remaining purchase budget after the first truck.

A compact implementation can use one world database with these logical indexes.

- `agreement(id, revision, termsHash, state, visibility)` and `obligation(id, agreementId, party, dueBoundary, unitsOpen, state)`.
- `evidence(id, obligationId, physicalReceipt, units, measuredAt, availableAt)` with a conservation check on the total assigned to a physical receipt.
- `hold(id, owner, resourceId, quantity, purpose, expiresAt)`, backed by the resource owner, and `journal(groupId, line, account, currency, delta, reference)`. Every monetary group balances per currency. Record inventory movements separately by commodity and unit.
- `claim(id, debtor, creditor, currency, principal, maturity, status)` with a unique settlement key for each installment. A balance sheet projection reads one authoritative claim rather than maintaining unrelated payables and receivables.
- `scheduled(boundary, phase, id, expectedRevision)` indexed by due boundary. A stale callback must prove that its revision is still valid before having an effect.

Use the existing [Durable Object commit boundary](../src/runtime/storage.ts) and [Cloudflare SQLite transaction API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/). Journal groups, accepted decisions, updated lot references and resulting state are committed together. Do not await another service inside the synchronous transaction. An enqueue response only says that the plan entered the queue. History shows execution. An external price feed must be captured as a versioned input before the tick, with source and availability time saved for replay.

Start with a common settlement domain. Splitting a buyer, seller and bank across three independently committing worlds is a different financial system unless the host supplies coordinated settlement. A future cross-world protocol needs funded holds on each side, one persistent decision record and idempotent release on both sides. A network timeout alone cannot safely unwind one side after a commit decision. Until that protocol has been tested, partition independent worlds and keep a shared instrument in exactly one world.

## 5. Derivatives as contracts on observations

The financial instrument has a reference, maturity and cash-flow convention. A physical sale changes ownership. A price agreement can coexist with that sale because it changes exposure without moving physical goods. Enabling it should never create artificial supply when a crop fails.

### First instrument — a funded, bounded price agreement

A cooperative and a processor want some price certainty but do not want a standardized exchange. The cooperative sells exposure to 100 simulated grain units at 200 cents per unit. Define the final published reference P, and bound the effective reference to the range 150–250. The processor takes the long side.

```text
long payment received = 100 × (clamp(P, 150, 250) − 200) cents
short payment received = −long payment received
```

Each party reserves 5,000 cents, its maximum loss. If the fixing is 230 the seller pays 3,000, recovers 2,000 and the buyer receives its 5,000 plus 3,000. At 275 the transfer remains 5,000. The cap creates residual risk above 250. This is a deliberately bounded bilateral contract, distinct from a conventional futures position. Settle it once at maturity. There is no central counterparty or daily variation in this version.

If the farmer harvests just 60 units and sells at 220, proceeds are 13,200. With a fixing of 230 the farmer pays 3,000, leaving 10,200 before costs. That is 170 per actual unit. The local price differs from the index and the harvested quantity differs from the hedged quantity. These two risks emerge without a programmed penalty. To model a purchased price floor later, replace the payoff with a bounded put and specify the upfront premium, exercise convention and maximum writer obligation. A price formula does not establish a fair premium. Participants must agree to the premium.

### The index is often harder than the instrument

[An example of CME grain settlement methodology](https://www.cmegroup.com/trading/agricultural/files/daily-grains-settlement-procedure.pdf) illustrates ordered fallbacks when one contract has insufficient trade. This is historical precedent. Derive and publish a scenario-specific policy rather than presenting that document as a current rulebook.

1. Pin commodity, grade, location, denomination, observation window, release tick and rounding. A current freight-inclusive retail price is a different index from a prior day farm-gate price.
2. For an early sandbox, supply a frozen external series or separate synthetic index independent of participant orders. A single small matched sale in a two-firm world should not decide an arbitrarily large settlement.
3. For endogenous pricing, retain actual execution IDs and quantities. Specify minimum volume, distinct economic owners and related-party exclusions. The pilot's public price and total volume do not contain enough identity information for this filter. Publish only the eligible aggregate and status.
4. Specify a fallback hierarchy before the parties agree. For example, use a scheduled independent fixing if local observations fail, then defer through a bounded window, then void the untouched funded instrument and release its original holds. State whether a fee is retained. A genuine exchange may use different procedures.
5. Once final, freeze the fixing ID. Later corrections create new documented adjustments if permitted. Do not rewrite past observations or reopen completed settlements silently.

A missing fixing is different from zero. Also separate **the settlement index**, **a lending haircut** and **an optional research valuation**. Only the first two can change obligations, and each should have a named, versioned economic rule.

### A later exchange

Introduce a central counterparty only when experiments require netting, daily liquidity pressure, position transfers or default propagation. A bilateral forward has two parties. A cleared position creates obligations with the clearing entity and requires its own funded balance sheet. [CPMI-IOSCO principles](https://www.bis.org/committees/cpmi/pfmi/overview) are a useful checklist for collateral, finality, liquidity and participant failure. They are not a claim of regulatory compliance.

For each listed series specify a contract size, quote increment, order constraints, business calendar, expiry fixing, delivery convention and a default rule. Start cash-settled. Physical expiration would also require eligible warehouses, valid delivery documents and a booked quantity of deliverable stock. [CME contract-size examples](https://www.cmegroup.com/articles/whitepapers/agricultural-contracts-come-in-different-shapes-and-sizes.html) illustrate why minimum lot size can exclude smaller businesses.

Use a deterministic clearing phase. [CME's money-calculation note](https://www.cmegroup.com/clearing/files/CME-Money-Calculations-Futures-and-Options.pdf) motivates separately marking the carried position and newly executed trades. For signed quantities, positive long and negative short, a simple linear series with multiplier M has the following cash movement.

```text
variation = M × [openingPosition × (currentFix − previousFix)
                 + sum(signedFill × (currentFix − fillPrice))]
```

One short contract for 100 units marked from 200 to 230 costs the short 3,000 cents. With a 5,000 initial deposit and 3,500 maintenance requirement, 2,000 remains. A 3,000 call restores the initial deposit. If the price subsequently returns to 210 after timely replenishment, the next variation is positive 2,000. Final cumulative loss equals 1,000 even though the business needed 3,000 of interim cash. Distinguishing initial and maintenance requirements follows [the CME margin explanation](https://www.cmegroup.com/solutions/risk-management/performance-bonds-margins/faq-performance-bonds-margins.html). The example parameters are invented.

In a six-hour world, a fictional once-daily settlement could occur every fourth boundary. Publish the observation and cash call, give a named window for fulfillment, and record default if that window closes unfunded. Do not silently lend to a short account. Restrict risk-increasing orders while a call is unpaid. Define liquidation quantity and market access before triggering default. A thin market can leave residual exposure. The default waterfall should consume the defaulter's available resources, then specifically funded backstops, then record an uncovered obligation under a published rule. [CME's financial safeguards](https://www.cmegroup.com/solutions/risk-management/financial-safeguards.html) describe why several layers may be required. Any simplified system that pays a winning party immediately must either collect the funds, debit an identified reserve or create a claim rather than pretend that cash was paid.

## 6. NEV belongs in a report

The physical world needs balances, obligations and rights even when nobody ever requests an appraisal. Space Race attached a competition-specific formula to those balances. Acreworld can expose an optional `valuation` query with a chosen accounting basis, economic owner, tick and information cutoff. The valuation can instead be calculated by an external client from a permitted snapshot. Both choices must be observationally equivalent for the next transition.

The current [participant view](../src/engine.ts) already supports a useful partial calculation. Add the firm’s free cash and funded receipts, then subtract outstanding debt. Show the result as net financial balances before any unposted fractional interest, stock or capital assets. The current arbitrary asset build cost is not evidence of resale value. The existing lots have no purchase cost or explicit market grade. A full appraisal therefore requires additional records or declared assumptions. Introduce the partial statement first and clearly mark the excluded lines.

### Define the question first

| View | What it answers | Inputs that can be missing |
|---|---|---|
| Available liquidity | What can this business spend immediately? | Restrictions and unexpired holds |
| Book equity | What documented carrying value has accumulated? | Opening cost basis, asset ages, write-offs, capitalization rules |
| Estimated net economic value | What is the marked value of owned rights less obligations under a named convention? | Prices by location and grade, claim recoveries, asset comparables |
| Near-term liquidation | What could be recovered if positions were unwound over an explicit window? | Firm bids and depth, queue times, closing fees, salvage, liens and urgent-sale discounts |

These views can differ dramatically. [IAS 2](https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/) distinguishes inventory cost and net realizable value. [IAS 41](https://www.ifrs.org/issued-standards/list-of-standards/ias-41-agriculture/) distinguishes biological assets and harvested produce. [IFRS 13](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-13-fair-value-measurement/) concerns an orderly market transaction. Those distinctions inform the reporting vocabulary. A simulated liquidation estimate is neither audited financial reporting nor necessarily an orderly-sale value.

For one fully covered appraisal, use nonoverlapping terms.

```text
NEV = free cash + beneficially owned restricted cash
    + recoverable claims + marked owned inventory and work in progress
    + marked productive assets + signed unsettled contract value
    − loan balances − accrued unpaid costs − other payables
```

Apply the following rules in the selected perspective.

- Include a funded sale exactly once. When the buyer's reserved cash becomes the seller's proceeds, beneficial ownership changes. Releasing it later does not earn new income. A simple loan draw increases cash and debt equally before fees.
- Identify each lot by owner across storage, shipment and processing. A logistics operator does not own every product in its truck. Remove harvested quantity from standing crop value before adding harvested inventory. When stock is encumbered, show the restriction and subtract the outstanding liability once.
- For marked forward positions, include only the incremental value of the commitment above or below the inventory mark under the same price basis. If inventory is already valued directly at its contractual proceeds, do not add that premium again. For a settled futures variation payment, reset the reference. The transferred cash already captures the realized move.
- Keep private estimates private. A published bid may be observable while a latent biological state, secret bid or unpaid private invoice is not. A public report and a researcher's privileged post-run report must carry different information-scope labels.
- Consolidate intragroup claims and obligations before appraising a group. A transaction between affiliates can alter title or private cash but cannot raise the external liquidation proceeds of an unchanged lot by itself.

### A mark with finite depth

A hypothetical business owns 1,000 cents free, 300 restricted, a funded 200-cent settlement due tomorrow, 20 units of uncommitted stock, a 700-cent machine with an executable salvage quote and 900 cents of debt. Assume all claims can be collected within the chosen horizon. The first 12 units can be sold for 40 cents each and the remaining eight for 25. Disposition costs are 3 cents per unit. The stock contributes 620 cents. The resulting estimate is 1,920 cents. A flat mark at 40 for all 20 would overstate this by 120. Only 1,000 cents is immediately spendable.

If the second bid vanished, only 444 cents of stock proceeds would be supported by current bids. Report a covered subtotal of 1,744 cents and eight unpriced units. Set the full estimate to null unless a named scenario supplies a replacement mark. Do not call the subtotal a lower bound if unresolved liabilities, disposal costs or liens could reduce it. If several firms claim the same market depth, a sum of independent liquidation reports exaggerates joint recovery. A consolidated scenario must allocate that depth once across all liquidating firms.

A useful result includes `asOfTick`, `informationCutoff`, `scope`, `basisVersion`, currency, mark sources and age, affected quantity, encumbrances, missing amounts and a reconciliation to the previous tick. Keep a provenance record for every price. If external clients compute rewards from this report, their chosen policy has no privileged role inside the world.

## 7. Acceptance and deployment sequence

| Increment | Deliverable | A concrete result that should stop release |
|---|---|---|
| 1 | Stable stock lineage and a journal shared by spot, credit, freight and construction | Replaying a pilot sale changes its buyer debit or release boundary, or adding a hold increases total money |
| 2 | One funded forward plus a separate courier agreement | The same receipt delivers two obligations, duplicate acceptance locks money twice, or a delayed inspection causes settlement before a valid observation |
| 3 | Read-only liquidity and optional NEV breakdowns | Adding the report changes a state hash, future weather, priority or another participant's accessible data |
| 4 | Bounded price agreement with a frozen index | An unavailable price settles as zero, a payoff exceeds reserved funds or repeat settlement posts variation twice |
| 5 | Cleared derivatives as an opt-in scenario | The sum of long and short exposure differs, variation across accounts fails to balance, or an uncovered winning claim appears as newly created cash |

For the first executable slice, keep the same SQLite-backed world and version the input plan schema, transaction invariants, command and event names, and report rules separately. Save the normalized opening balances, accepted agreements and fixing schedule with replay. Introduce a second legal entity and a third-party carrier before exposing unrestricted publishing. Run the exact same physical shipment with origin and destination risk transfer and reconcile who loses money under each rule. If the outcome changes the physical loss itself without an intervening action, the two layers are coupled incorrectly.

See [the financial-network study](../research/designs/04-finance.md) for supply-chain borrowing, receivable finance, insurance and two extended stress examples. It explores institutions beyond the proposed first implementation.

## 8. Optional participant report in v0.2.0

[The client-side NEV helper](../scripts/nev.ts) implements the reporting subset for one observation. It reads no privileged state. It never runs inside the engine. From a TypeScript client at the repository root, pass the current participant observation as `view`.

```ts
import { nev } from "./scripts/nev.ts"

const balances = nev(view)
const illustration = nev(view, {
  basis: "Synthetic grain salvage, 100 cents per unit, depot only",
  netCents: h => h.kind === "stock" && h.good === "grain" ? 100 * h.quantity : null,
})
```

In a classic opening, free cash is 180,000 cents. The second example marks 20 grain units and reports 182,000 covered cents. Feed and fruit remain unpriced, so `nevCents` is null. The hypothetical price assumes sufficient depth. Supply a pure function returning **net cents for the whole line** or null for an unknown amount. Attribute each resale opportunity once across comparable lots. Neither quote depth nor disposal cost is inferred automatically.

The report adds pending funded proceeds once to cash, deducts posted debt and the fractional interest carry, and lists depot stock, owned cargo, assets and unfinished jobs separately. A machine and a job using it require independent marks excluding any duplicated future earning power. Client estimates may include future costs but should exclude cash already paid. Carrier custody of another firm's cargo conveys no value. Whole-cent subtotals round to nearest, ties away from zero. Subtract the exact `accruedInterestCents` fraction from `coveredBeforeAccrualCents` when reconciling. An unpriced liability or disposal cost can make the subtotal optimistic. This optional estimate has no effect on priority, credit, settlement or rewards.
