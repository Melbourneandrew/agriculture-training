# Clearing agricultural price risk in Acreworld

**Decision record and rollout proposal.** The baseline is [Acreworld 0.4](review.md). This revisits the sequencing in [the earlier contract design](contracts-finance.md). The [protocol](../PROTOCOL.md) is authoritative for executable actions. Examples below use invented cents per simulation unit, six-hour intervals, no fees and no interest unless specified. They are accounting examples, with no empirical claim about a farm's returns.

## What a business can actually secure

A mill wants grain on Tuesday, a grower wants a stable price next season and a hauler wants fuel en route. A single type of order cannot give each of them what they need.

| Agreement | Result of a successful match | Risk remaining |
|---|---|---|
| Spot at a named depot | Title transfers now. Seller receives funded proceeds on the scheduled boundary. | Depth, remaining shelf life, hauling and delay until cash is available |
| Physical forward | Buyer and seller commit to future tender and payment at a place, quality and time. | Shortfall, inspection, replacement cost, default and working capital |
| Bounded financial future | Participants hold opposite price exposures. Trading can reduce or reverse a position. A public reference determines final cash settlement. | Local basis, volume mismatch, limits on payoff, capital tied up and ability to find an offsetting order |
| Insurance | A premium purchases a contingent claim under a specified trigger. | Uncovered losses, evidence and insurer funding |

**Open the financial book independently of physical forwards.** This is a narrower experiment than a deliverable grain exchange. It works even in a two-firm world with no trusted local price history. It still requires willing counterparties. An exchange with no bids has no open interest until participants trade. A reference price creates neither inventory nor liquidity.

[CME Class III milk](https://www.cmegroup.com/markets/agriculture/dairy/class-iii-milk/specs) and [UAN fertilizer](https://www.cmegroup.com/markets/agriculture/fertilizer/uan-fob-nola/specs) both have financial settlement. A [historical milk settlement procedure](https://www.cmegroup.com/notices/ser/2018/10/SER-8268.pdf#page=2) specifies the first published USDA value for final settlement. By contrast, [CME grain delivery](https://www.cmegroup.com/education/courses/introduction-to-grains-and-oilseeds/understanding-the-grain-delivery-process) relies on delivery instruments, eligible facilities and transfer rules. That distinction makes a cash contract plausible for inputs as well as outputs. A fertilizer hedge never adds nitrogen to a field. That requires actual application from an available source.

## Two prices that should be allowed to disagree

A grower selling repeatedly into a shallow local market can depress its next bid. A farmer on another road may face little change. A reference for settling both farms' futures can share an underlying commodity shock while excluding local capacity, order pressure and participant fills. This leaves local scarcity economically consequential and prevents two small accounts from moving a large derivative payout with one cross-trade.

Define basis for an executed sale as local cents per unit minus the comparable benchmark. [CME's grain examples](https://www.cmegroup.com/education/courses/introduction-to-grains-and-oilseeds/learn-about-basis-grains) illustrate the sensitivity to local basis. For a short hedge of q units entered at F, a later sale of y units at S and effective final reference M, the following identity holds before fees, freight and financing.

```text
sale proceeds plus hedge gain = y S + q (F − M)
                              = y F + y (S − M) + (q − y) (F − M)
```

If F is 200, q is 10, the final reference is 260 and a disrupted harvest yields only seven saleable units at 240, the grower receives 1,680 from the crop and loses 600 on the hedge. The resulting 1,080 falls short of 1,400 by 140 from basis and 180 from excess exposure. The funded sale may still be unavailable when the hedge settles. Above the payoff cap, separate ordinary basis against the raw reference from the residual due to clipping.

A useful paired experiment holds the seed, reference, position, delivery tick and final sale quantity constant. Introduce an earlier independent seller at the same depot. Compare actual executed prices, remainder and claims due. Repeat with pressure disabled, allowing exactly the same physical flows and outside depth. If price differences persist, check actual fills and quote availability before attributing them to saturation. Reference marks and payouts for the unchanged position should match exactly across worlds.

### A pressure rule that pays for its own manipulation

Consider a hypothetical two-sided outside book with a fixed 200-cent benchmark, no location premium, 8% half-spread, 30 units on each side each interval, impact of 100 basis points per unit and an unconstrained 30% pressure cap. Buying 30 units at the opening ask of 216 moves pressure to +30%. The next bid is floor(200 × 1.30 × 0.92) = 239. A trader selling back the same 30 would earn 690 cents before other costs without weather, transport or external price movement. A settlement delay changes when those funds are available. It does not remove the gain. This is a counterexample to the *uncapped-by-spread alternative*. [Gatheral's work on market impact](https://www.tandfonline.com/doi/full/10.1080/14697680903373692) motivates scrutinizing cash generated by a round trip. The discrete example and guard below are our own.

Let B be a fixed positive benchmark inclusive of the site multiplier, s the fractional half-spread and c the absolute pressure bound. Require c ≤ s on a two-sided outside book. Then

```text
largest possible outside bid ≤ B (1 + c) (1 − s)
                             ≤ B (1 − c) (1 + s) ≤ smallest possible outside ask
```

The middle inequality follows by subtracting the expressions and obtaining 2B(s − c) ≥ 0. Rounding bids down and asks up preserves the ordering. With a one-cent bid floor and an ask at least one cent above its bid, extremely small prices still cannot invert the ordering. At c = s = 8% above, the highest bid is 198 and the lowest ask is 199. This guard works regardless of trade size and recovery time at a fixed B. One-way outlets can saturate more deeply because they lack a reverse quote at that same outlet.

This says nothing about peer quotes, trading across two outlets, back-to-back purchases over a changing reference or a linked credit facility. Check for same-good directed loops using actual executable quantities, fuel, dwell time, spoilage, title and receipt delays. A profitable route may be intentional. A recurring positive transfer from the outside account with identical restored physical and financial conditions except cash deserves investigation. If two-sided impacts larger than the spread are essential, first model marginal depth at execution and finite replenishment. Charging every unit a stale pre-trade quote and moving the price only afterward is what makes the example possible.

### Reference and timing contract

- Give each series immutable identity, underlying, unit, settlement source, first and last trading boundaries, fix schedule, payoff floor L, ceiling U and expiry. Two expiries of the same good carry separate positions. Use integer cents and whole units. Reject a series whose possible product or aggregate exceeds safe ledger bounds.
- Publish an opening reference. For the four-tick mark interval, fix at boundaries 4, 8 and so on from tick zero and require aligned expiries at setup. An idle world still fixes and expires. An expiry coincident with a routine mark makes one final transfer.
- Keep the current quote, execution price, last official mark, raw fixing and clipped effective fixing distinct. The last price at which two participants traded can differ from the official mark. A synthetic spot-linked daily benchmark omits a real exchange's term structure. Store the reference method with the ruleset. Reveal each realized value only at its release boundary. A publicly shared seed or full future path makes shocks predictable by design.
- For future historical inputs, preserve source, units, observation time, release time, vintage and digest. Match the final trading cutoff to the release schedule. Define a stale-data policy before listing. One possible policy freezes new trades, carries the last valid mark for one interval and settles there if no release arrives by a specified deadline. Emit the fallback reason. Never treat an absent observation as a zero price. Replaying a prior world must require no data fetch.

[CME's daily mark description](https://www.cmegroup.com/education/courses/introduction-to-futures/mark-to-market) documents common settlement prices. Its [money calculation note](https://www.cmegroup.com/clearing/files/CME-Money-Calculations-Futures-and-Options.pdf#page=1) separates carried exposure from new trades. The synthetic instrument below deliberately keeps all remaining risk covered. The [CFTC's 2020 definition of full collateralization](https://www.cftc.gov/LawRegulation/FederalRegister/finalrules/2020-01065.html) motivates maximum-loss funding. Our permanent payoff bounds differ from [exchange daily price limits](https://www.cmegroup.com/education/courses/introduction-to-futures/price-limits-price-banding), which constrain trading during a session.

## Net positions and a proof of funding

For each seat and series store signed units x, positive for a long and negative for a short. At public mark M within [L,U], restricted cash H covers the largest remaining loss. The signed fill d trades at F. The mark remains unchanged during a fill.

```text
H(x,p) = max(x,0) (p − L) + max(−x,0) (U − p)
change in free cash = H(x,F) − H(x+d,F)
change in restricted cash = H(x+d,M) − H(x,M)
change in total wealth from the fill = d (M − F)
```

The last line follows because H(x,M) − H(x,F) = x(M − F) even when the trade changes sign. This lets the position close in part without storing every entry price in the live snapshot. Preserve signed fills in the journal for historical cost reports.

For a full signed order D at limit K, the maximum extra cash needed is `max(0, H(x+D,K) − H(x,K))`. The debit increases with trade price for buys and decreases for sells. At the limit the debit is convex in filled quantity, so its maximum over a partial fill occurs at zero or full quantity. This bound assumes one order per seat per series at the boundary, no fees and no intervening changes to x. Reserve from the same available cash used by spot and operational spending. Never finance a second order with the hoped-for proceeds of an unfilled offset. The proposed serial priority is operating payments, then completed spot purchases, then each series in declaration order. Only an executed offset in an earlier series makes cash available to the next.

As a finite arithmetic check, evaluate x in {−10,−3,0,3,10}, every integer D from −10 to 10, every same-direction partial d including zero and full, both K and F from 100 through 300 in tens, and M in {100,140,200,230,300}. Set L = 100 and U = 300. Discard d(F − K) > 0. Across 866,775 tuples the debit never exceeded the bound and the wealth change always equaled d(M − F). This local enumeration exercised the formulas independently of the engine. It does not establish that matching or posting implements them correctly.

At a new fixing M′, H changes by x(M′ − M). The two sides transfer value inside the restricted accounts. Interim gains remain encumbered against reversals. At maturity release the resulting H once to free cash and remove x. Crediting the cumulative gain again would duplicate the payoff. With no offsetting trade, no interest on collateral and no eligibility to borrow against it, marking alone does not alter spendable cash before expiry. Liquidity pressure from variation calls requires another model.

### Worked partial exit

Take L = 100, U = 300. The mill, grower and merchant open with 2,000 cents each. Each entry below is **free / restricted** in cents.

| Event | Mill | Grower | Merchant | Signed positions |
|---|---:|---:|---:|---|
| Mill buys 10 from grower at 200, mark 200 | 1,000 / 1,000 | 1,000 / 1,000 | 2,000 / 0 | +10, −10, 0 |
| Mark 230 | 1,000 / 1,300 | 1,000 / 700 | 2,000 / 0 | +10, −10, 0 |
| Mill sells four to merchant at 240, mark still 230 | 1,560 / 780 | 1,000 / 700 | 1,440 / 520 | +6, −10, +4 |
| Final mark 140, then release | 1,800 / 0 | 2,600 / 0 | 1,600 / 0 | 0, 0, 0 |

Open interest remains ten after the partial exit. The merchant takes the mill's place for four units. Before expiry, total restricted cash is always 2,000. After expiry the mill's loss of 200 equals the 160 gain on four units closed early less 360 on the remaining six. Across the three seats, wealth always sums to 6,000. No matching trade or mark changes physical holdings.

For the merchant the first 40 cents of loss arise at execution, four times the difference between the standing mark of 230 and the fill of 240. The next mark contributes −360. Summing only price changes between fixings would understate the loss. A participant-side statement must reconcile trade-to-mark adjustments as well as mark-to-mark variation.

### Acceptance checks

1. Per series the signed position sum is zero. Open interest equals both total longs and absolute total shorts. Restricted cash sums to open interest times (U − L). Verify per seat as well. Swapping two balances can preserve the global total.
2. Per fill the signed changes sum to zero and participants differ. Reject wrong series, price outside either limit, fractional units and trading after cutoff. Open two different expiries at the same site and offset one. The other must remain unchanged.
3. For each seat reconcile opening free cash, ordinary postings, funded claims by maturity and the trading formula. Add restricted balances once to [money](../src/domain/world.ts) and to an optional [accounting statement](../scripts/nev.ts). The accounting mark can differ from a feasible liquidation value. Neither the notional amount nor previously booked gains are additional assets.
4. Reverse a long of three into a short of two by selling five at 120. The long releases 60 and the short requires 360. With only 299 free cents this order cannot be fully funded. Repeat at 300. Test a reversal following a large mark change as well.
5. Push the reference from floor to ceiling and back, with a partially filled order at the intervening boundary. Check commitment and checkpoint replay immediately before and after maturity. Same-tick retries must never release funds twice. Compare publicly visible aggregates against another seat's private history, including empty ticks.

## Further releases and decision gates

### 1. Physical performance and inventory collateral

Once the experiment needs a guaranteed delivery commitment, add bilateral fixed-price offers before adding physically delivered futures. [Iowa State's grain contract comparison](https://www.extension.iastate.edu/agdm/crops/pdf/a2-73.pdf#page=1) connects price terms to shortfall risk. Specify eligible grade and remaining lifetime, lot identity, title, exact delivery site and window, carrier, evidence deadline and maximum remedy. The buyer funds the purchase and the seller funds a bond. A promise of future production is an obligation, never a reserve of nonexistent grain.

At acceptance assign each tendered quantity to only one contract. For partial performance move the accepted amount of buyer funds to dated seller proceeds, transfer title and release that portion of the bond. Return unused purchase funds when the window closes, execute the bounded remedy once and prevent expired goods from qualifying. Reuse the [worked physical trace](contracts-finance.md#worked-delivery-and-accounting-trace). Test the same consignment offered twice, a spoilage event on the deadline and a late evidence record proving timely delivery.

Collateralized working credit then needs a unique claim priority per lot. Define loan value from eligible remaining units, an independent conservative price, an explicit valuation discount and recoverable freight or disposal costs. Revalue on spoilage, transfer or arrival. Selling pledged inventory requires an atomic release or redirection of sale proceeds. A firm's own high ask cannot improve its borrowing capacity. A future sale commitment and a lender's lien must disclose their relative priority.

### 2. Debt servicing before leverage

The [0.4 ledger](../src/domain/finance.ts) capitalizes interest, permits balances above the draw limit and waives accrual above 10¹⁵ cents. It lacks a payment calendar. Even with precise integer arithmetic, the ceiling creates an economic concession. To quantify the edge, use opening principal P, annual basis points b, no cash events and the current fractional carry rule. Start with `z = P × 14,600,000`. Repeat `z += floor(z / 14,600,000) × b` in integer arithmetic until z first exceeds `10¹⁵ × 14,600,000`. These are calculated stress cases, with 1,460 ticks per year.

| P in cents | b | First tick with waived accrual | Elapsed simulated years |
|---:|---:|---:|---:|
| 100,000,000 | 10,000 | 23,541 | 16.12 |
| 100,000,000 | 1,000 | 235,333 | 161.19 |
| 120,000 | 1,000 | 333,528 | 228.44 |

The first case uses both [configuration maxima](../src/domain/setup.ts). The third assumes an opening balance equal to the default credit line. A ceiling reached in 16 years matters to a perennial experiment. Also, twelve balances at the individual cap exceed JavaScript's safe integer range in aggregate. Use checked integer arithmetic for grouped totals and decimal strings for any persisted wider quantities. Keep the existing waiver rule for historical replays.

For a new credit regime, author the payment calendar, principal schedule, contractual accrual, grace interval, recovery rights and loss limit. Distinguish **over limit** from **past due**. At the cutoff consume only authorized available funds, record any deficiency and freeze new draws while delinquent. During grace permit explicit cure or restructuring. At default, freeze the old claim under stated terms, settle enforceable collateral rights, debit lender losses for any agreed write-down and preserve the original claim history. A concession reduces a claim and a liability by the same amount. It creates no cash. [USDA FSA's loan servicing handbook](https://www.fsa.usda.gov/Internet/FSA_File/5-flp_r00_a57.pdf#page=76) motivates treating servicing and write-down as distinct choices.

Require a finite path for unresolved distress before enabling this mode. A named simulated outside creditor may absorb a loss if its recorded claim decreases. A participant creditor must lose that claim and retain the liquidity consequences. Keep lending decisions outside the clock. Test whether two borrowers with the same debt but different payment dates can carry different statuses. Test whether a receivable maturing just after a cutoff affects delinquency without any change in nominal asset value.

### 3. Margin calls and default propagation

Add fractional margin only for experiments requiring forced deleveraging. That mode needs a funded clearing account, initial and maintenance requirements, a liquidation interval, replenishment cutoff and explicit allocation of uncovered losses. [CME's safeguards](https://www.cmegroup.com/solutions/risk-management/financial-safeguards.html) and the [CPMI-IOSCO principles](https://www.bis.org/committees/cpmi/pfmi/overview) identify distinct credit, liquidity, collateral and default risks. The following simplified order is an experiment.

1. Compute each participant's signed variation at the same mark. Collect from available margin and authorized cash. Record unpaid amounts separately. A missing payment from one side can make the other side's gain unavailable as cash.
2. If an account is below maintenance, issue a dated call to restore initial margin. Restrict exposure increases. A participant whose profitable crop sale settles after the deadline may still default.
3. At a missed cutoff, freeze the position and attempt a risk-reducing auction. If it fails, apply the published emergency closeout rule across balanced quantities on both sides. Never erase only the failed side.
4. Use the defaulter's remaining pledged resources, then named prefunded reserves. Allocate any residual shortfall pro rata across unpaid gains, with a stable largest-remainder tie break for whole cents. Any remaining claim must identify its debtor and recovery terms. A later recovery reduces the same open claim.

Example after all previously posted transfers, a 1,000-cent loss has 600 of remaining defaulter collateral and 150 of prefunded reserve. Two winners owed 600 and 400 receive 450 and 300 in cash. The remaining 150 and 100 are unpaid claims if recovery rights survive. The clearing entity cannot report those same 250 cents as spendable funds or grant automatic credit. Stress two correlated defaults and a halted liquidation market before allowing this mode in shared worlds.

### 4. Insurance with observable failure modes

Start with a fixed-window area rainfall index after introducing weather regions. [USDA RMA's pasture and forage guidance](https://www.rma.usda.gov/about-crop-insurance/frequently-asked-questions/pasture-rangeland-forage) illustrates why an index can diverge from a particular operation's losses. Bind a region, coverage interval, baseline rainfall, premium, limit, insured fraction and unique insured interest before realization. For an illustrative positive trigger T and observed index I, pay `floor(limit × clamp(T − I, 0, T) / T)` once. Fund maximum exposure in advance or model the insurer's own insolvency. Drought claims across neighboring farms can coincide.

Then consider yield or revenue coverage. [USDA's revenue protection description](https://www.rma.usda.gov/revenue-protection) relies on projected and harvest prices and harvested plus appraised production. In Acreworld this requires a dated expected yield, documented planted area, independent price releases and an appraisal of recoverable output. A producer withholding sales should not trigger a payment. An operating loss due to saturated local demand can coexist with strong benchmark revenue. Test paired fields with identical index values but different irrigation and production. Compare a weather payout, a revenue payment and a price hedge separately, including premium timing and funds still locked.

## What would make the scenarios credible?

- Match a crop, reporting region, delivery convention and futures month to [USDA AMS daily grain reports](https://mymarketnews.ams.usda.gov/viewReport/3046). Align report availability and futures close before estimating seasonal basis and its persistence. A posted bid gives no evidence of executable depth or the causal effect of an additional sale.
- Compare contract participation and open interest distributions with [CFTC disaggregated reports](https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm). Aggregate classifications cannot identify individual strategies, pending orders or a unique price impact law.
- Use [USDA ERS commodity cost documentation](https://www.ers.usda.gov/data-products/commodity-costs-and-returns/documentation) to define expenditure units and [Kansas City Fed farm loan reports](https://www.kansascityfed.org/center-for-agriculture-and-the-economy/agricultural-finance/further-strength-in-farm-loan-growth-and-agricultural-bank-financial-performance/) to separate loan types and delinquency measures. Annual budgets do not determine six-hour cash flows. An aggregate bank delinquency fraction is not an individual farm hazard.
- Estimate only quantities the evidence identifies. Keep unmeasured auction depth, pressure decay, trigger levels and recovery discounts explicit in scenario assumptions. Hold out whole seasons and regions, and report ranges for unfilled volume, basis, days of restricted liquidity, collateral shortfall, delivery failure and loss given default. These diagnostics belong to an external study. They do not rank participants or decide their next action.
