# Authoring an agricultural exchange

[Harvest](harvest.yaml) is an executable example for `acreworld/0.6.0`. Everything in its price path, timing, size and stress parameters is illustrative. Run `npm run harvest` after `npm ci`. Each row gives one firm's free cash, collateral, unpaid sale proceeds, position and both grain bids. Compare three branches from the same opening state.

## One crop, several prices

A grower with 50 grain units can sell some locally, pay to ship grain to the port, hold a perishable lot, hedge a future price or combine these. The mill on the other side of a hedge still has to procure its grain. A supplier can sell a fertilizer lot without owning a farm. No controller or guaranteed futures counterparty runs inside the world.

| Quantity | Who determines it | What it can change |
|---|---|---|
| Regional reference | World definition and elapsed tick | Outside quotes for that product and financial fixings |
| Outside bid, ask and depth | Site premium, spread, flow pressure and depth draw | Limits and quantities in this tick's local auction |
| Spot execution | Crossing limit orders, including any outside quotes | Physical ownership, buyers' cash, sellers' funded claims |
| Futures execution | Crossing participant orders in a named series | Net exposures and restricted cash |
| Official mark | The reference at the last daily boundary, clipped to the series bounds | Posted equity and cash paid at expiry |

Local grain prices can diverge from the wider reference when growers all sell at harvest. [Iowa State's explanation of basis](https://www.extension.iastate.edu/AGDM/crops/html/a2-43.html) motivates keeping that effect local. [USDA AMS state grain reports](https://www.ams.usda.gov/market-news/state-grain-reports) are candidate evidence for comparing bids across locations. A posted bid alone cannot identify trade volume or the impact coefficient. [CME's daily marking procedure](https://www.cmegroup.com/education/courses/introduction-to-futures/mark-to-market) motivates the common fixing. Here the reference is synthetic and independent of player trades. Real contracts can use traded prices, delivery rules and different settlement sources. See [the design and derivation](../architecture/clearing-design.md).

## Configure the public reference

These fragments belong under `setup`. Use the [full file](harvest.yaml) for a runnable definition.

```yaml
indices:
  - {good: fertilizer, mode: fixed, anchorCents: 100}
  - {good: grain, mode: schedule, anchorCents: 200, stepTicks: 4, cycleBps: [10000, 11500, 7000]}
  - {good: feed, mode: seeded, anchorCents: 170, stepTicks: 1, cycleBps: [9500, 10500], volatilityBps: 700}
```

Choose at most one index per product. Anchors are 10–2,500 integer cents per unit. Scheduled and seeded indices use elapsed time from tick zero. Each cycle entry lasts 1–1,460 ticks, then the next begins. The 1–366 entries each range from 5,000 to 15,000 basis points. After the final entry the cycle repeats. This makes the demonstration a short repeating stress scenario. To create a 365-day seasonal pattern use 365 daily entries and four ticks per entry.

- **Fixed** holds the reference constant. Local prices can still change. For a stationary outside quote set both impact and depth noise to zero.
- **Schedule** multiplies the anchor by the current cycle factor. The grain fixture publishes 200, 230 and 140 at ticks 0, 4 and 8.
- **Seeded** adds a uniform integer shock between ±`volatilityBps` (0–3,000), keyed to the world seed, product and elapsed period. Multiply the scheduled value by this factor before rounding once to the nearest cent. A single cycle value of 10,000 removes seasonality. This is independent noise around the cycle and has no estimated persistence or cross-product correlation.
- **Fresh draw per run** uses `npm run open -- worlds/harvest.yaml --random-seed` against the local Worker. The operator draws one 32-bit seed before creation. It changes all seeded systems, including weather, depths and priority. The privileged log stores the realized seed. Use identical seeds when comparing actions. The simulation never asks the host for fresh randomness during a transition.

Without an explicit reference the outside market uses the catalog base and a shared product draw from 90% to 110% each tick. This fallback cannot settle a future. `observe.indices` and public `indices` events report explicitly configured references. The initial observation covers tick zero. Neither the seed nor future path is sent to a seat. Publicly sharing a fixture makes its path reproducible by anyone.

## Configure saturation and access

```yaml
sites:
  - id: farm
    market:
      priceBps: 10000
      goods: [grain, fertilizer]
      buys: 10
      sells: 0
      books:
        - {good: grain, depthNoiseBps: 0, impactBpsPerUnit: 100, recoveryBps: 5000, pressureCapBps: 2500}
        - {good: fertilizer, buys: 0, sells: 5, spreadBps: 1000, depthNoiseBps: 0}
```

Omit a site's market entirely to allow only peers. The outside party buys from firms at its bid and supplies them at its ask. A zero depth makes the displayed price on that side unavailable. Peer trading works independently of the outside product list. All submitted orders expire after this auction. A limit is the worst acceptable price, and the single clearing price is the floored midpoint of the final matched limits. A seller wanting exactly a displayed bid can submit that limit. A very low sell limit can lower the execution price.

| Book setting | Default | Meaning |
|---|---:|---|
| `buys`, `sells` | Site values | 0–10,000 units of base depth per tick on each side |
| `depthNoiseBps` | 5,000 | 0–5,000. One signed site/product draw increases one base depth and reduces the other. Floor to units. |
| `spreadBps` | 800 | 1–2,000. Half-spread on each side of the adjusted center |
| `impactBpsPerUnit` | 12 | 0–5,000 per net unit crossing the outside boundary |
| `recoveryBps` | 1,000 | 0–10,000 of existing pressure dissipates per interval |
| `pressureCapBps` | Half-spread if two-sided, otherwise 3,000 | 0–5,000. A two-sided book rejects caps above the half-spread. |

For local pressure p in basis points and net imports q (units purchased from outside minus units sold outside), apply this transition once after fills.

```text
center[t] = reference[t] × (site.market.priceBps / 10000) × (1 + p[t] / 10000)
p[t+1] = clip(trunc(p[t] × (10000 − recoveryBps) / 10000) + q × impactBpsPerUnit,
              −pressureCapBps, pressureCapBps)
```

The location multiplier is `site.market.priceBps`. Bid rounds down with a one-cent minimum. Ask rounds up and exceeds bid by at least one cent. Quantities reset each interval while price memory persists. No pressure comes from offers, expired volume or peer-to-peer transfers. An idle book recovers. The two-sided constraint prevents a trader at a single unchanged reference from manufacturing a profitable round trip by pumping the next outside quote. Cross-site transport opportunities are deliberately possible. This model still lacks a finite outside warehouse and multiple price levels in one tick.

## Inputs and contracts

Set `fertilizerSource: inventory` to require physical procurement. One abstract 400 g unit carries 100 g of nitrogen. Whole units must be on hand at the correct depot before application. The `fertilize` command uses grams of N in multiples of 100 up to 5,000. At application the full package leaves tradable stock and its nitrogen enters the soil. The carrier material exits the modeled goods ledger. Fertilizer ages at four quarter-ticks per step, outside refrigeration. Purchased or delivered inputs become usable at the next boundary. Inventory worlds include fertilizer in the default outside product list. In default `direct` worlds a service supplies N at two cents per gram and inventory cannot substitute for that service. A direct world must list fertilizer explicitly to offer outside trade in it. Feed and grain already serve as tradable recipe inputs. Fuel remains a site service.

```yaml
futures:
  - {id: grain-d2, good: grain, expiryTick: 8, floorCents: 100, capCents: 300, positionLimit: 20}
```

A world can list up to 24 series. Choose a unique site-style ID, explicit underlying index, expiry boundary divisible by four (4–1,000,000), distinct ascending bounds (1–100,000 cents) and net position limit per firm (1–100,000 units). Multiple maturities may reference one good. The price range bounds both executable limits and settlement. Firms cannot change the reference through orders. Units are product units. There is no physical delivery, automatic counterparty, interest on collateral or margin borrowing. See the [wire protocol](../PROTOCOL.md#markets-and-clearing).

## Reproduce the counterfactuals

| Measurement in Harvest | With sale and hedge | Without sale | Without hedge |
|---|---:|---:|---:|
| Farm bid at tick 1 | 165 | 184 | 165 |
| Port bid at tick 1 | 184 | 184 | 184 |
| Farm bid at tick 2 | 174 | 184 | 174 |
| Restricted cash at tick 4 | 700 | 700 | 0 |
| Free cash after tick 8 | 11,890 | 10,050 | 11,290 |

The grower offers 12 units, sells 10 for 1,840 cents, spends 550 on five fertilizer units, and applies all five. Starting from 10,000 cents, the short hedge adds 10 × (200 − 140) = 600 at expiry. The other seat loses exactly that amount. These are cash comparisons. The no-sale firm still owns additional grain. A rising final price would hurt the short, and a local price collapse alone would leave this hedge unchanged.

Run `node scripts/clearing-study.ts` to replay 60 additional deterministic scenarios with three firms, a wide seeded path and crossing orders. It reconciles each final cash balance directly against signed trade quantities times the difference between the final settlement and fill prices. The initial run covered 2,228 fills. This checks internal settlement consistency. Empirical calibration requires independently observed data.
