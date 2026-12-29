---
type: study
title: "What historical aggregates constrain"
status: draft
generated: {by: "process:codex"}
---
# What historical aggregates constrain

## Abstract

Can a simulator safely generate production, selling prices, farm scale and cash settlement independently? Two descriptive studies indicate where that shortcut changes the world. In 600 annual histories, decoupling price and output growth changes the average uncovered share of a hypothetical fixed obligation. The direction differs across markets. In 358 US county profiles, the separate farm size and sales distributions allow a median interval width of 43 farms for the joint large-acreage and high-sales category. We can reproduce the published margins without knowing which businesses operate the larger holdings. An agent environment should make these choices explicit, provide several plausible initial states and preserve the economic identities under every one.

These are offline analyses. No participant has to predict a series, conform to an optimum, maximize a metric or follow a particular strategy. The accompanying atlases are a library of possible starting conditions and shocks. The rules of a simulation instance determine what happens next.

## International market atlas

The [FAOSTAT producer price domain](https://www.fao.org/faostat/en/#data/PP) gives annual national values. We joined the [PP extract](https://bulks-faostat.fao.org/production/Prices_E_All_Data_(Normalized).zip) with the [production domain](https://www.fao.org/faostat/en/#data/QCL) using its [QCL extract](https://bulks-faostat.fao.org/production/Production_Crops_Livestock_E_All_Data_(Normalized).zip). Our transformations and interpretations are our own. The [FAO terms](https://www.fao.org/contact-us/terms/en/) apply to the original material. The figures are derived, rounded, reformatted and subsetted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). No endorsement is implied.

For each area code and item code, retain strictly positive production in tonnes and nominal producer prices in USD per tonne for every year 2003 through 2023. Reject duplicate key-years. This leaves 2,182 complete pairs. The sampling algorithm repeatedly selects the pair with the smallest combined number of already selected occurrences of that area and product. Ties prefer the less represented product and then the lexicographically smaller SHA-256 digest of the Python integer tuple representation. Stop at 600. The sample spans 76 areas and 150 goods. A common product in a small region has the same weight in this study as a major national staple. This design maximizes variety subject to coverage. It does not estimate a global volume-weighted average.

The data contain 12,600 price-output observations. Of 25,200 individual flags, 24,312 are A, 8 B, 375 E, 362 I and 143 X. Preserve the flags in simulation imports. A indicates an official value, B a break, E an estimate, I an imputation and X an external organization. Continuous positive records select against intermittently produced goods, series with missing prices and catastrophic zeros. Even complete series can change reporting method or quality mix. An official flag does not eliminate that uncertainty. There are 454 pairs with only A flags. Analysts can select those from the same extract without re-running the selection algorithm.

### Decomposition

For annual price P and output Q, set V = PQ. Value growth is p + q + pq, where p and q are the simple growth rates of price and output. The interaction term belongs in the accounting. It is large when both move sharply. For each historical pair, the atlas reports the frequency and mean size of four joint directions, the lowest-growth year and a decomposition for that transition. Each chart has its own scale. The shaded years only locate the recent part of the series. Means describe past transitions and have no role as deterministic future drifts.

Consider a stylized obligation equal to 0.8 times last period's value. The normalized uncovered amount is max(0, 0.8 − V[t]/V[t−1]). One experiment gives equal mass to each of the 20 recorded transitions. A second preserves the two empirical marginal distributions but combines every annual price change with every output change. The second computes the expectation over 400 equally weighted pairs exactly. No random sampling error enters that contrast.

Averaged over series the first construction leaves 2.944 percent of prior value uncovered. Independent recombination leaves 3.257 percent. For 233 histories, the paired construction has greater uncovered obligations. Thus imposing independent price and quantity shocks can increase aggregate stress while understating it for specific products. The 80 percent obligation is a hypothetical accounting stress. It estimates neither debt prevalence nor actual default rates. Changing the threshold changes which combinations matter.

### Worked interpretation

In the Canadian dry-pea series, the 2022 to 2023 transition combines a roughly 17.9 percent lower USD price with 24.1 percent less output. Multiplying the two ratios gives a value decline of about 37.7 percent. A buyer with a fixed local price, a merchant with an export contract in another currency and an irrigated farm may see very different cash changes. Countrywide production valued at a national price is an exposure proxy. A simulator still needs lot grade, basis, contracted quantity, processing conversion and payment timing to turn exposure into receipts.

For history-conditioned experiments, draw the occurrence of a common disturbance once for its affected region, then draw conditional local effects. Keep the national pair outside the endogenous trading region or use it to set boundary conditions. Injecting the same shock into both local yield and final price while also clearing a scarcity market can count the scarcity twice. Use nominal USD only when an instance has a coherent exchange-rate and price-level convention. A nominal jump alone cannot identify local physical scarcity.

## County atlas

The [2022 USDA NASS profiles](https://www.nass.usda.gov/publications/agcensus/2022/online-resources/county-profiles) supply a different view. The registered sample contains up to eight county or county-equivalent publications per state, ordered by SHA-256 of the linked relative PDF path. Statewide summaries are excluded. Each individual publication has its own source link and digest. These are 358 distinct retained publications from one Census programme, not independent experiments. The two atlases use different units and provide no farm-to-national record linkage.

Of 385 selected documents, 27 lacked a usable required field. Fourteen were omitted for government payments, six for acreage, five for related income, one for net cash income and one for sales, classified by first failing field. County exclusions and their reasons remain in the repository. We preserve withheld irrigation and product rows as missing. A dash is represented as zero in count tables. A withheld product is never allocated to an individual firm. Of 1,288 product cells without an exact figure, 1,285 were withheld (D). Three were below half the reporting unit (Z), a positive amount below $500. These are Huntington County aquaculture, Okfuskee County tree crops and Douglas County cow milk. Retain that interval if expanding those cases. State coverage is complete across the 50 states. There are too few sampled areas within a state to estimate state totals without further design work.

Two count identities must hold separately. The acreage brackets sum to the number of operations, and so do the sales brackets. Product sales plus related income plus government payments less production expenses must reconcile with published net cash income within $3,000. The largest absolute residual retained is $2,000. We use that residual only to document rounding. Our separate transition examples start from the component sum. Source totals are in dollars while the industry breakdown on page two is in thousands. Failing to make that conversion creates a thousandfold error in sector exposure.

### How the same population margins generate different worlds

Let A farms report at least 500 acres and B farms report $100,000 or more of sales among N operations. The count in both categories lies between max(0, A+B−N) and min(A,B). This follows by inclusion-exclusion and containment. Both endpoints can be attained by arranging the smaller group as far outside or inside the other as the margins permit. Independent assignment gives AB/N in expectation and supplies no information about actual dependence. In the Middlesex County, Connecticut example, six large-acreage farms and 43 high-sales farms among 374 allow any overlap from zero to six. The independent expectation is about 0.69.

This matters for contracting. If machinery ownership depends on high sales and the need for harvesting depends on acreage, moving that overlap changes demand for custom work without changing a single published bracket. An honest generator can sample admissible tables or offer named low- and high-overlap configurations. It should avoid claiming that their frequency is known. A plausible average farm can conceal a very implausible distribution of customers for service firms.

### Cash timing

The sample contains $67.22637 billion of product sales and $18.127148 billion in reported net cash farm income. The median county income-to-sales ratio is 23.53 percent. This ratio includes other receipts and excludes some economic costs. It should not be used as a profit margin on an arbitrary product. In 42 counties reported net cash income is negative. In 103, product sales alone fail to cover production expenses. If precisely 15 percent of sales move one period later, 61 counties with nonnegative reported income have reported income below the delayed amount. The cash change calculation on each sheet uses the component sum, so a small reporting residual can matter close to the boundary.

The transition exercise sets opening cash to zero and holds all other flows constant. When a buyer pays late, the seller has a claim and the buyer has a liability. When expenses rise, no such claim appears. Even the same end-of-period cash can require different next-tick behavior. No conclusion about actual borrowing, farm exits or liquidity within the period follows from annual totals. The simulator must preserve maturity dates and enforce physical delivery separately from collection.

## Reproduction and scope

The frozen data cuts are sufficient for both publications. In the project directory, run `uv run python studies/markets.py` and `uv run python studies/counties.py`. For a fresh extraction, `studies/collect.py` obtains both archives and profile documents, `studies/panel.py` constructs the international panel and `studies/profiles.py` extracts and checks county records. The two FAO zip files have SHA-256 fingerprints in the data notes. The vendor can revise the files at the same URL. A mismatch requires a new release and a fresh comparison with the archived cut.

The sample is too coarse to identify hourly production, individual farm profitability, inventories, pass-through, seller conduct or credit supply. Holding other entries fixed is a bookkeeping intervention. Claims about behavioral response need independent evidence. The defensible use of these pages is to bound assumptions, find incompatible combinations of marginals and create specific worlds in which users can ask their own questions.
