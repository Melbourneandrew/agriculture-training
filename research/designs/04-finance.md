---
type: design
title: "Design 4 · Follow the money through the harvest"
status: draft
generated: {by: "process:codex"}
---
# Design 4 · Follow the money through the harvest

A farmer can harvest a good crop, sell it at a profit and fail to pay rent. A grain hedge can offset a price collapse and still leave too little cash to run the combine. A produce buyer's delayed payment can strand a refrigerated truck two businesses away. In this version of Acreworld, every one of those outcomes has an identifiable chain of claims and a dated cash requirement.

The proposed economy is a **stock-flow consistent financial network**. Each business has a balance sheet. Each financial claim has a debtor, creditor, measurement rule and settlement history. Production, spoilage and equipment use change real resources. Financing changes who can deploy resources and who ultimately bears losses. The central experiment asks how a local shock becomes a regional loss, and under which agreements the same physical shock can be absorbed.

The world advances tick by tick without a built-in score, reward, forecast or end date. Participants choose their own business aims. The two case studies use hypothetical game currency and contractual rules. The arithmetic is reproducible. The examples do not estimate actual loss probabilities, prescribe real trading strategies or implement a particular jurisdiction's lending, insurance or insolvency law.

## 1. The economy starts with a set of opening books

An enterprise-budget model asks which activity offers the highest feasible return. This design starts with inherited obligations. An orchard owner already owes the bank, a packer has accepted stock on credit, the cold store has pledged equipment and a cooperative has promised its members an advance. The first move may be a refinancing, sale of a receivable, extension of terms or release of collateral. No participant needs to produce a commodity to affect what ultimately gets harvested.

The [Federal Reserve's Financial Accounts](https://www.federalreserve.gov/releases/z1/current/introductory_text.htm) organize transactions, asset positions and changes in net worth across sectors. [USDA's farm finance accounts](https://www.ers.usda.gov/topics/farm-economy/farm-sector-income-finances/assets-debt-and-wealth) distinguish liquidity from solvency. The [Kansas City Fed's first-quarter 2025 survey analysis](https://www.kansascityfed.org/agriculture/agfinance-updates/gradual-deterioration-in-agricultural-credit-conditions-continues/) describes pressure on loan repayment, renewals and collateral requirements as farm income weakened. These are useful targets for the direction and timing of behavior. A survey diffusion index is not a loan-level probability of default.

| Sector | Asset or franchise it controls | Liability or promise worth modeling |
| --- | --- | --- |
| Household and operating farm | Labor, crops, land-use rights, cash, equipment and buyer invoices | Household withdrawals, seasonal loans, payroll, land rent and committed delivery |
| Landlord or equipment lessor | Land, machinery, lease receivables and residual value | Asset debt, maintenance, tenant access and replacement obligations |
| Merchant, processor or cooperative | Inventory, buyer relationships, line capacity and settlement records | Supplier invoices, member advances, payouts, refunds and quality claims |
| Carrier, warehouse or cold store | Fleet, capacity, physical custody and service bills | Custody obligations, reserved capacity, service penalties and equipment finance |
| Lender or factor | Cash, loans, assigned invoices and collateral rights | Investor funding, committed facilities, concentration limits and expected losses |
| Insurer or reinsurer | Premium receivables, liquid reserves and recoveries | Valid claims, claim expenses, ceded premiums and correlated catastrophe exposure |
| Exchange, broker or clearing facility | Participant collateral and settlement instructions | Return of posted margin, daily settlement and declared default procedures |
| Outside economy and public sector | Final demand, imported inputs, taxes and explicit funding | Payments for purchases, approved transfers, guarantees and emergency services |

Every scenario declares a boundary. A regional match can include all agents in the table or collapse some into named outside accounts. Outside buyers have budgets and order curves. Outside lenders have committed limits and funding terms. Record exports, imports, grants, taxes, dividends and external interest explicitly. An unobserved transfer to a generic sink prevents meaningful regional accounting.

**Money convention.** Begin with a fixed stock of settlement balances and prefunded nonbank lenders. A lender transfers existing cash to a borrower. A central settlement account carries the matching liability for balances, with a disclosed opening asset or outside-sector position. This assumption avoids simulating deposit creation and interbank reserves. If later adding deposit-taking banks, issuing a loan can create a deposit and external transfers require settlement liquidity. That extension needs a separate balance-sheet model. Mixing the two mechanisms manufactures purchasing power.

## 2. Accounting mechanics that agents cannot override

### Stock and flow identities

For each participant and each reporting date, assets equal liabilities plus net worth. For every instrument, closing quantity equals opening quantity plus acquisitions or issuance, less repayment or disposal, plus separately identified other changes. For monetary value, record revaluation separately from quantity changes. A price increase in a parcel of land raises marked wealth without paying a single invoice.

At a common face-value basis, every internal creditor position pairs with an equal debtor position. For a claim of face F owed by buyer B to seller S, S holds +F and B owes F. Consolidating eliminates the internal claim. If S estimates only 70% will be collected, enter a separate loss allowance in S's risk view. B continues to owe the full contractual amount until a formal settlement changes it. Do not silently reduce the debt when its owner becomes pessimistic.

Reconcile the change in net worth into operating result, external owner flows, holding gains or losses and other changes such as write-offs. A creditor loss allowance and subsequent charge-off must reconcile so the same default is charged once. Distinguish the following reports.

1. **Contractual books** identify what is owed, to whom, under which seniority and on what date.
2. **Available cash** excludes deposits, locked margin, restricted proceeds and undrawn credit. Separately show executable borrowing capacity and time to draw.
3. **Private valuation by a participant** may use discounted collections, asset liquidation proceeds net of selling costs and contingent obligations under disclosed scenarios.
4. **Consolidated regional accounts** cancel internal claims, fees and transfers. They retain physical production, real losses, resource consumption and transactions with outsiders.

A decline in market value may be a warning long before a cash shortfall. Conversely, a grower with substantial owned land can be illiquid while its asset value remains high. The ledger reports unrestricted cash, debt service due, share of invoices past due and posted collateral. Participants can use their own assumptions to estimate time to a breach and sensitivity to a buyer’s failure. For classes with no liabilities or debt service, show ratios as undefined rather than manufacturing infinite performance.

### The event journal

Each posting records a world revision, event ID, effective time, recording time, account, counterparty, instrument, currency, amount, measurement basis, reference to physical evidence and reversal link. Use integer minor units for final postings. Accrue fractional charges at sufficient internal precision, then apply the contractual rounding rule once. Balance both sides before committing. A retry returns the first receipt. Corrections are new events preserving the original history.

| Event | First party | Counterparty and invariant |
| --- | --- | --- |
| Lender advances $10,000 | Borrower gains $10,000 cash and owes $10,000 | Lender exchanges $10,000 cash for a loan asset. Regional wealth is unchanged. |
| Buyer accepts $12,000 shipment on credit | Supplier recognizes revenue, a receivable and the cost of the lot sold | Buyer records inventory and a payable. Title changes once. Consolidated inventory needs a common valuation basis. |
| Buyer pays $8,000 | Supplier converts $8,000 receivable to cash | Buyer reduces cash and payable equally. Both records leave $4,000 outstanding. |
| Lender charges $75 accrued interest | Borrower recognizes expense and interest payable | Lender records income and interest receivable subject to collectibility. Collection clears the claims. |
| Warehouse holds pledged grain | Owner retains the physical asset with an encumbrance | Warehouse records custody, lender records the lien. Neither acquires a second copy of the grain. |
| Asset suffers physical loss | Owner writes down lost inventory and keeps evidence | A potential insurance recovery remains distinct from the loss and becomes a claim only under the policy rule. |
| Formal debt relief | Debtor reduces the obligation under the agreement | Creditor records reduction against any allowance and residual loss. Record recoveries and any remaining debt separately. |

Use one currency in the first match. If two regions trade in different currencies, define settlement currency, conversion venue, haircut and exchange-rate timestamp. Keep unit conversion separate from price. A contract for dry-equivalent grain, a warehouse scale reading and an invoice quantity can legitimately differ.

## 3. Contracts as state machines

Each instrument moves through offered, accepted, active, due, partially settled, disputed, cured, restructured or closed states as applicable. A contract identifies the event that transfers title, what evidence makes an amount collectible, who can assign it and which account receives payment. An expected harvest or an unsigned quote never becomes an eligible invoice.

### Seasonal credit and fixed assets

Give an operating facility a limit, current usage, borrowing base, draw lead time, interest convention, expiry, renewal rule and explicit covenants. Availability is the nonnegative remainder of the lower of the commitment and eligible borrowing base after existing usage and secured reservations. A negative headroom calculation triggers a margin or review event specified in the contract. It does not automatically produce cash or erase existing debt.

For eligible inventory and invoices, calculate a collateral value after grade, expiry, buyer concentration and prior claims. Apply advance rates to the agreed base. A shipment can migrate from inventory collateral to invoice collateral only when acceptance evidence is recorded and the inventory claim is released or transferred. No double pledge. Capital loans carry a separate principal schedule and asset life. The [USDA Farm Service Agency's operating loan description](https://www.fsa.usda.gov/Internet/FSA_File/3-flp_r02_a58.pdf#page=157) illustrates repayment linked to purpose and expected income. Simulation terms should be declared independently.

An illustrative lender with $100,000 liquid funds, $30,000 required reserves and $20,000 callable commitments has $50,000 unreserved before concentration limits. It can earn an arrangement fee and interest, incur servicing and funding cost, or lose principal. If undrawn commitments can be called together, treating every commitment as uncorrelated turns the lender into a free liquidity source during regional drought.

### Leases and shared risk

A landlord can quote fixed cash rent, a crop share or a flexible formula. [Iowa State's flexible lease guide](https://www.extension.iastate.edu/agdm/wholefarm/pdf/c2-21.pdf) provides a foundation for price and yield contingencies. Specify the data source, settlement window, cost split and entitlement to insurance proceeds. Give the lessor mortgage payments and repair obligations. A transfer that protects the tenant can push the landlord into distress.

Suppose fixed rent is $300/acre and flexible rent is 30% of that year's specified gross receipts with a $180 floor and $360 ceiling. At $1,000 receipts both collect $300. At $600 the flexible tenant saves $120. A landlord owing $230 per acre in annual debt service now faces a $50 gap before other costs. At $1,400 the ceiling gives the landlord $360. Model both sides each year. If the arrangement conveys a share of the physical crop, split the lots and selling rights directly instead of creating a second cash rent.

For equipment rental, reserve dated capacity, record who bears downtime, and distinguish a refundable deposit from the rental fee. A lessor's net result includes maintenance, funding, idle time, damage and asset resale. A sale and leaseback converts equipment equity into cash and future obligations. Record the lease commitments alongside the sale proceeds.

### Trade credit, agency and invoice finance

A seller accepting deferred payment effectively extends credit. [University of Minnesota Extension's deferred payment discussion](https://extension.umn.edu/about/our-stories/news/ag-business-management-news/exercise-caution-when-working-with-deferred-payment-contracts) illustrates the gap between disposition and collection. Buyers may offer a discount for early settlement or sign a confirmed payable eligible for supplier finance. The [IFC supply chain finance guide](https://www.ifc.org/content/dam/ifc/doc/mgrt/scf-knowledge-guide-final.pdf#page=78) describes the sequence in approved-payables programs.

An invoice with $10,000 face due in 45 days sells outright for $9,700. The seller exchanges the claim for cash and recognizes a $300 financing cost. The buyer owes the same $10,000 to the new holder. If the buyer pays $8,000 and the remainder is formally extinguished, a nonrecourse factor loses $1,700 before other costs. With recourse the factor may call on the seller under the stated conditions, creating a second liquidity event. Never treat an invoice purchase, pledge and collection as three independent sources of cash.

An agent selling on commission must segregate proceeds owed to clients. The [USDA PACA trust description](https://www.ams.usda.gov/rules-regulations/paca/paca-trust) shows why a simple unrestricted pool of produce proceeds can be a poor abstraction for a US scenario. Define a fictional trust or segregation rule explicitly in the game. Actual eligibility and priority depend on jurisdiction and facts. Ordinary unsecured claims and restricted proceeds should be separate test cases.

### Warehouse receipts and collateral calls

A warehouse issues a unique receipt for a measured lot. Track the owner, custodian, grade, quantity, release authority, pledge and cancellation on withdrawal. [FAO's inventory finance analysis](https://www.fao.org/4/i3339e/i3339e.pdf#page=18) and the [UNCITRAL–UNIDROIT model law](https://uncitral.un.org/en/mlwr) motivate the receipt registry. A model law provides design vocabulary. It does not make receipts negotiable in every jurisdiction.

Take 100 tonnes deposited at a $200/t reference valuation and financed at 70%. Debt is $14,000. A drop to $150/t leaves a $15,000 mark and a borrowing base of $10,500. If the contract requires restoration to the original advance rate, the call is $3,500. Yet selling all 100 tonnes at $150/t with $12/t removal and selling charges realizes $13,800, a $200 principal shortfall. A call amount, current equity and eventual recovery answer three different questions. An actual sale into a thin market may be worse still.

### Futures and risk transfer

A physical forward identifies quantity, quality, destination, tolerance, date and a remedy for short delivery. A grower who cannot deliver may have to buy cover in the spot market. An exchange futures position instead creates a dated stream of settlement movements. For a short position of N contracts, multiplier M and consecutive settlement prices F₀ and F₁, the variation cash flow is N × M × (F₀ − F₁). The opposite position receives its negative before fees. [CME's settlement calculations](https://www.cmegroup.com/clearing/files/CME-Money-Calculations-Futures-and-Options.pdf) explain daily variation. [CME's performance bond guidance](https://www.cmegroup.com/solutions/risk-management/performance-bonds-margins/faq-performance-bonds-margins.html) distinguishes posted initial margin from ongoing maintenance.

Model posted collateral as restricted cash with a return obligation. Variation transfers affect wealth. Do not also credit the cumulative futures gain a second time on close. Specify daily price formation from matched trades or a replayed external settlement series, maintenance threshold, deadline, liquidation rule, commissions and available counterparties. Start with mandatory close before the delivery window. Physical exchange delivery demands a separate registry, grade, location and settlement process. The agent may construct its own price expectations. The environment supplies observed trades and contractual settlement marks only.

### Insurance and reinsurance

A policy needs an insured unit, covered event, exclusions, deductible or coverage level, premium due date, observation source, audit and payment lag. The [USDA Risk Management Agency's Revenue Protection description](https://www.rma.usda.gov/revenue-protection) uses the higher of projected or harvest price in the protection amount and values counted production at the harvest price. Those are externally determined contract references, distinct from a farmer's realized cash bid. A local basis collapse, quality loss or unpaid buyer might leave an economic loss despite full insured revenue. For a drought event, distinguish a planted crop from [prevented planting](https://www.rma.usda.gov/about-crop-insurance/frequently-asked-questions/prevented-planting-coverage). An irrigation amendment by itself never authorizes an automatic payment.

An index policy pays against a named observation at a specified time. [The World Bank's agricultural insurance material](https://documents1.worldbank.org/curated/en/286561468272043976/pdf/922300v20WP0Ka0200Box385354B0OUO090.pdf#page=329) explains the gap between an index-triggered payment and an individual farm's loss. In a simulated district, one gauge can trigger payments to unaffected farms while a localized interruption goes uncovered. Publish the observation and policy formula. Leave forecasts, pricing and coverage selection to participants.

Give the insurer its own liquid funds and claims schedule. A synthetic catastrophe treaty might reimburse 80% of eligible aggregate losses above $100,000, capped at $60,000 recoverable. At $160,000 eligible losses the recovery is $48,000 and net loss is $112,000 before premiums and other costs. If insured payments are due a week before the reinsurance recovery, the insurer still needs $160,000 in available funding. A reinsurer with correlated exposure can fail too. Explicitly fund any public guarantee and record who absorbs the residual.

## 4. Tick by tick, including when no one is watching

The world has no intrinsic objective, ranking, official forecast, tournament horizon or terminal reward. A farm can exist across generations of agents. A household can prioritize stable food access. A carrier can expand, retire or become a lender. An unpaid obligation survives an agent disconnect, a reporting year boundary and a change in who operates the account. At any tick an authorized participant can inspect its current position, issue orders or do nothing. A separate researcher may later evaluate saved histories under a chosen metric. That analysis has no authority to alter live settlements.

A tick is the smallest world time interval. Contracts may use daily fixes, local business days or harvest dates expressed as exact tick rules. Posting dates and effective times are distinct. Each tick advances the following phases even if all agents remain silent.

1. **Apply effective events.** Post realized deliveries, inventory changes, outages, arrivals and signed amendments due at this tick. Record when each party can observe them. Dated obligations continue through operational interruptions unless the contract says otherwise.
2. **Fix published values.** Release scheduled measurements and settlement prices using information available at their specified cutoff. Record the version behind every margin calculation. Price corrections generate new adjustment events.
3. **Accrue and present.** Apply elapsed charges, invoice acceptances, grace-period expiries and calls. State the balance, evidence, due tick and contractual cure options. A call due later gives the agent time to respond.
4. **Admit orders.** Validate standing instructions and new signed commands received before the cutoff. Reserve funds, delivery rights and eligible collateral exactly once. Reject conflicting commitments with an actor-visible explanation. A scheduled automatic payment needs prior authority.
5. **Settle.** Execute permitted transfers under announced priority, honoring restricted funds, cash cutoffs, irrevocability and explicit netting agreements. Paid amounts discharge matching claims. Record shortfalls as arrears, disputed amounts or default events under the applicable terms.
6. **Close and disclose.** Reconcile every journal and physical reference. Publish private receipts and permitted public aggregates. Put later collection actions, scheduled repayments and review deadlines on the calendar. The next tick handles new consequences.

Do not let a same-tick loop repeatedly reuse collateral. A cash sale and release against payment can clear atomically if specified. An ordinary delivery, invoice, assignment, draw and new purchase occupy separate phases or ticks. A missed deadline cannot be repaired by inserting an order into a completed tick. Idle periods can be batched only if the resulting postings, deadlines, accruals, observations and replay are identical to stepping every tick.

### When a payment fails

Separate a failed transfer, contractual default, temporary restructuring and formal resolution. In a stylized resolution, freeze new unsecured draws, return third-party custody assets, reserve restricted proceeds, realize eligible collateral, deduct specified sale expenses, honor assigned priority and allocate the residual among equal-ranking claims. State whether an unpaid secured balance converts to an unsecured claim. A signed extension changes future terms while preserving the old record. A missed payment remains owed unless a formal remedy changes it.

For a group explicitly enrolled in simultaneous proportional settlement, use a bounded clearing calculation. Let d(i,j) be the eligible amount i owes j, D(i) its total, w(i,j) = d(i,j)/D(i) when D(i) is positive and zero otherwise, and e(i) unrestricted cash committed to this batch after senior claims. A feasible proportional payment vector satisfies

> p(i) = min[D(i), e(i) + Σ over j of w(j,i) p(j)].

This follows [Eisenberg and Noe's financial clearing model](https://ms.mcmaster.ca/tom/Research%20Papers/EiseNoe01.pdf). Use a documented clearing convention such as the greatest fixed point for eligible multilateral netting and test disconnected cycles with no external cash. A circular set of obligations may net to zero without any participant acquiring spendable funds. Ordinary invoices outside that agreement require gross payment from available cash. Never manufacture credit by applying simultaneous settlement to unrelated debtors.

Resolve fractional results in a deterministic minor-unit allocation that preserves every cash constraint and total. Check residuals and recompute downstream availability after rounding. For unresolved amounts, carry the remainder forward under the contract. Use explicit iteration limits and an audited fallback. [BIS payment infrastructure principles](https://www.bis.org/committees/cpmi/pfmi/overview) motivate clear finality, collateral, liquidity and participant-default rules, without implying that this virtual market implements a regulated clearinghouse.

## 5. Drought · A hedge can consume cash before the grain is sold

The annual water right is cut 30% from 100,000 to 70,000 m³ after 40,000 have been used. The remaining allocation falls from 60,000 to 30,000 m³. For this financial test, take an independently supplied production realization of 7,000 bushels against a historical quantity of 10,000. The numerical equality of the two percentage reductions is incidental. The financial layer never converts legal water limits directly into yields.

Before the shock, the producer sold one futures contract at $5.00/bu, using the [5,000-bushel conventional corn multiplier](https://www.cmegroup.com/markets/agriculture/grains/corn/specs). Assume a stylized $2,000 performance deposit, replenishment to the full deposit after each loss, cash release of variation gains and no trading fees. The farm has $3,000 free after posting the deposit and paying its insurance premium. A seasonal debt of $41,000 falls due on day 90. A separate $4,000 bridge facility runs through day 120 at 12% simple annual interest on actual days over 365. The dates below denote settlements in a continuously ticking world. Flat intervening marks produce no variation.

| Day and event | Cash movement for farm | Free cash and bridge principal afterward |
| --- | --- | --- |
| 0 · Opening | $2,000 remains restricted | $3,000 free, bridge $0 |
| 30 · Futures settle at $5.90 | Pay $4,500 variation, draw $1,500 | $0 free, bridge $1,500 |
| 60 · Futures settle at $6.40 | Pay $2,500 variation, draw $2,500 | $0 free, bridge $4,000 |
| 90 · Close at $6.00 | Receive $2,000 variation and recover $2,000 deposit | $4,000 free, bridge $4,000 |
| 90 · Buyer pays $5.60/bu, then seasonal debt clears | Receive $39,200 and pay $41,000 | $2,200 free, bridge $4,000 |
| 120 · Valid insurance claim settles, then bridge clears | Receive $6,000 and pay $4,093.70 | $4,106.30 free, bridge $0 |

The peak variation requirement is $7,000 even though the cumulative futures loss is $5,000. Separately, the $2,000 deposit comes back. Interest equals 12% × ($1,500 × 90 + $2,500 × 60) / 365 = $93.70. The day-90 schedule assumes the close and physical sale settle before the seasonal payment. An earlier debit cutoff creates a different outcome.

For the synthetic revenue policy, assume full eligibility, 80% coverage, $5 projected and $6 harvest reference prices, 10,000 historical bushels and 7,000 counted bushels. The guarantee is 0.8 × 10,000 × $6 = $48,000. Counted revenue is 7,000 × $6 = $42,000. The insurer owes $6,000 after verification. The actual buyer pays $0.40 under the reference, leaving $2,800 of basis exposure outside this calculation. No claim is booked solely because the district changed its allocation.

A borrower with only $3,000 of bridge capacity has a $1,000 shortfall at day 60 despite adequate later receipts. The next event follows the broker's stated liquidation and cure rules. If the insurance check arrives on day 121 instead of day 120, the fully funded original case still lacks $1,893.70 on the contractual repayment date. One tick of payment delay can create a default without any change in crop or total insurance proceeds.

For a diagnostic comparison, an otherwise identical unhedged farm keeps the $2,000 deposit liquid. It reaches day 120 with $5,000 + $39,200 + $6,000 − $41,000 = $9,200. This realized rising-price path favors the unhedged farm. In a separate falling-price path with 10,000 bushels, a $4 reference and $3.90 local bid, the same coverage pays zero because counted revenue equals the $40,000 guarantee. The short position gains $5,000. With no interim margin stress and identical starting resources, final free cash is $8,000 hedged versus $3,000 unhedged. These are two realized paths. Their probabilities and preferred exposures are left to the agents or an external experiment.

## 6. Cold chain · A rescue that still breaks the carrier

Use the [enterprise design's 48-hour outage](02-enterprise.md) and keep its physical routing fixed. Six tonnes of A go to backup storage, two of A and two of B to a nearby buyer, four of B to processing and two of B to disposal. As in that case, only verified eligible lots can enter a food channel. The outage duration establishes no safety threshold.

Unbundle the earlier net quotes into actual bills. The ordinary customer owes $7,200 for protected inventory on day 30. The local buyer pays $3,500 by day 1 and the processor $1,800 on day 7. Backup requires $600 activation plus $120/t for six tonnes. Disposal requires $100. Together these cost $1,420 upfront. Gross collections of $12,500 less $1,420 give **$11,080** before opening obligations and financing. Without the backup the business would receive $5,600, spend $400 on disposal and retain $5,200. A rescue can create $5,880 in operating value and still fail for lack of cash.

The aggregator opens with $500 free, a separate confirmed $1,000 invoice due later, and $10,000 owed on day 7 to the growers and carrier. Assume ordinary equal-ranking trade debt in this synthetic case. The carrier itself owes a fuel supplier $1,200 immediately afterward and has $100 free. The following sequence assumes no automatic bank overdraft.

| Tick group | Aggregator event | Result |
| --- | --- | --- |
| Outage detected | Sell the prior $1,000 invoice without recourse for $960 | Cash becomes $1,460. The factor owns that invoice. |
| Before dispatch | Pay backup $1,320 and disposal $100 | Cash falls to $40. The backup provider receives its contractual fee. |
| Day 1 and day 7 | Receive $3,500 and $1,800 | Cash reaches $5,340. A separate $7,200 remains due day 30. |
| Day 7 payout | Obligations are $8,500 to growers and $1,500 to carrier | Immediate deficit is $4,660 despite a larger later receivable. |

With no further financing, proportional payment allocates $4,539 to growers and $801 to the carrier. The aggregator carries $3,961 and $699 in arrears respectively. The carrier can pay only $901 of the $1,200 fuel bill. Thus **$299 is unpaid one business farther away**, though the fuel supplier never owned produce. If the buyer pays the full $7,200 on day 30 and no penalties apply, the aggregator clears $4,660 and retains $2,540. The carrier can clear its remaining fuel bill after receiving the delayed $699. Keep every late event in the history even when final losses are zero.

Alternatively the aggregator assigns the entire $7,200 confirmed invoice at 95% of face before day 7. That brings $6,840, making $12,180 available. Both trade creditors receive full payment and the aggregator keeps $2,180. The $360 difference from waiting is the second financing charge. The first invoice already cost $40 in both rescue paths. If the buyer later pays only $3,600 in final settlement, the second nonrecourse factor loses $3,240 before expenses. With recourse, the seller's exposure depends on the agreement. A working-capital solution for one firm can move concentrated risk to another.

This case is also a priority-rule experiment. If the scenario instead segregates all day-7 cash for grower claims first, growers receive $5,340 and the carrier receives zero. The fuel supplier then faces $1,100 unpaid. Other rules could protect freight or require advance deposits. The simulator should publish the selected rule before contracts are signed and preserve the reason for each payment. These numerical priorities are hypothetical and make no claim about actual legal entitlement.

## 7. Research questions the network can answer

Two mechanisms can transmit a loss. A debtor fails to pay a creditor that relies on the transfer. Or several debtors pledge similar assets, one liquidates and the lower realized price impairs the others' borrowing bases. [The Bank of England's contagion accounting study](https://www.bankofengland.co.uk/working-paper/2020/contagion-accounting) and [BIS research on bank networks](https://www.bis.org/publ/work597.pdf) analyze related mechanisms in finance. Agriculture adds physical deterioration, seasonal peaks, geographically shared weather and limited local outlets. Their transmission strengths have to be estimated separately.

Run historical forks from a common signed snapshot. Keep external physical events the same, permit firms to respond to the altered terms and compare complete journals. Replaying fixed orders measures a mechanical accounting effect. Replaying adaptive agents includes behavioral response. Mark the distinction in every study.

| Question | Change one rule | Evidence to inspect after replay |
| --- | --- | --- |
| Can liquidity substitute for more infrastructure? | Vary bridge capacity with the same crop, trucks and outage | Tonnes rescued, overdue amounts by tick, interest transferred and eventual write-offs |
| Who absorbs correlated losses? | Hold total credit fixed, redistribute loans across buyers and districts | Simultaneous calls, unused commitments, recoveries and interrupted services |
| Does an eligibility threshold amplify a shock? | Compare a step haircut with a gradual one | Timing of collateral calls, liquidation volume, realized prices and second-round calls |
| Is an insurance payment timely enough? | Hold indemnity fixed and move its settlement tick | Which obligations fail before receipt, costs of cure and whether asset sales reverse |
| Does a public guarantee improve access? | Add a funded first-loss tranche and charge its premium | Additional firms financed, changes to advance rates, losses borne by the guarantor and displaced private coverage |
| Does settlement design matter? | Compare gross payments with explicitly agreed netting | Liquidity saved, unpaid balances, delayed routes and incidence by creditor class |

These are optional measurements on chosen intervals. No metric gets converted automatically into a score or a reward signal. A reinforcement-learning researcher may supply a private reward function, termination rule and reset policy to an isolated copy. A live player sees continuing obligations and actual receipts. An agent can also publish its own forecasts or valuations as products with stated dates and provenance. The world does not endorse or generate them.

### Evidence and falsification

Use [USDA's farm income and finance series](https://www.ers.usda.gov/topics/farm-economy/farm-sector-income-finances/charts-and-maps-of-us-farm-income-and-finances-data) for aggregate balance-sheet levels and changing sector leverage. Use [RMA's Summary of Business](https://www.rma.usda.gov/summary-business) to compare insured exposure, premiums and indemnities by available cohort. Use agricultural credit surveys to check directions of change in terms and renewal. Retain report vintage, geography, units and observation period. National totals cannot identify which processor owes which grower, whether a specific invoice is pledged or how often a tenant renegotiates.

For a credible local calibration, seek anonymized payment schedules, invoice aging, rejected deliveries, lien releases, auction realizations, claim dates and collection dates under consent. Until available, construct several possible exposure graphs matching the same sector totals. Compare a concentrated hub, a diversified system and a geography-driven network. Show the range of outcomes instead of presenting one synthetic graph as measured market structure. Hold out entire regions and stress years. A model that matches aggregate bad debt but misses timing and creditor concentration cannot validate an invoice-finance product.

Important failure tests include an assigned invoice paid twice, one warehouse receipt pledged to two lenders, collateral released without payment, a broker returning deposited margin as profit, an insurer recognizing a claim solely from an unverified rumor, and a borrower restarting with a clean identity after default. Reject conflicting claims at the authority that owns the instrument. Preserve successor ownership and explicit debt resolution. Verify separately that a disputed invoice cannot fund an automatic draw, a custody lot survives its warehouse's insolvency under the declared rule and paid arrears stop accruing charges at the correct tick.

## 8. Implementation boundary

Keep the journal deterministic and the financial rules portable. Decode signed commands, identifiers, dates and unit-tagged amounts with [Effect Schema](https://effect.website/docs/v4/schema/getting-started). Use typed outcomes for unavailable funds, conflicting liens, premature release, expired terms and already-settled claims. A denial is a normal economic event. A journal that fails to balance is a simulation integrity failure and should never commit.

For a small market, serialize instrument ownership, reservations, matched postings and the current tick in one SQLite-backed Durable Object behind a Worker. [Cloudflare's storage guidance](https://developers.cloudflare.com/workers/platform/storage-options/) explains why external awaits can permit interleaving. Validate revisions at commit. Persist receipts before dispatching notifications. Handle overdue ticks in bounded batches under the [platform's execution limits](https://developers.cloudflare.com/durable-objects/platform/limits/). Preserve the exact contractual order across retries and catch-up. Larger worlds need a separate settlement authority or escrow protocol across partitions. An asynchronous message between two objects cannot by itself guarantee an atomic debit and credit.

Provide [MCP resources](https://modelcontextprotocol.io/specification/2025-11-25/server/resources) for authorized positions, dated public marks, due items, instrument terms and journal extracts. Provide distinct [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) for quote requests, offer acceptance, assignment, collateral release, draw, payment, challenge and receipt lookup. A caller may inspect its own claims and publicly released evidence. It may not read counterparties' private funding shortfalls or future shocks. Require explicit scope, command ID, current revision and expiry for every mutation. A participant can analyze the ledger locally without receiving a privileged view of the world.

**What would justify this design?** Reproduce the two stress histories with every dollar and physical lot accounted for. Change just one payment deadline and show the resulting funding need. Transfer an invoice and show who absorbs the loss. Continue ticking after resolution with the same institutions, assets and surviving obligations. If those distinctions yield no meaningful difference under plausible local terms, a simpler cash-and-invoice ledger may be sufficient. If they determine whether a crop reaches its buyer, the financial network belongs in the core simulation.
