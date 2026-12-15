# What survives a harvest?

A plot should retain every state variable that can change a later decision or outcome. A crop job has a shorter life. This distinction matters even if no one issues a command for a year. A season boundary can change the weather regime while leaving a field depleted and an orchard young.

## What the precedents support

| Evidence | Design implication for Acreworld | Limit of the analogy |
|---|---|---|
| [DSSAT's sequence experiments](https://dssat.net/wp-content/uploads/2011/10/DSSAT-vol3.pdf#page=81) carry soil water and nutrients between crops. Its [long-term guidance](https://dssat.net/models-overview/how-to-use-the-model/) specifies conditions by soil horizon, including residues and organic matter. | Initialize the plot once. End a crop without resetting the next crop's starting conditions. Keep an idle interval in the same timeline. | An initial condition for a plot cannot be recovered uniquely from last year's crop name. |
| [DSSAT's water balance](https://dssat.net/soil-water/) accounts for soil evaporation, plant transpiration, runoff and drainage. | Include rain and losses between jobs. Count retained water exactly once through the switch between a living crop and idle land. | A single water store cannot reproduce access to different soil depths. A six-hour simulation needs its own rates. |
| [APSIM's Nutrient model, sections 1.1–1.2](https://apsimdev.apsim.info/ApsimX/Releases/2021.8.25.6741/Nutrient.description.pdf) represents organic and mineral pools separately and accounts for transfers and losses. | Record each nutrient source and sink. Returning a nutrient to a slow pool and releasing it later are separate events. Release changes availability without creating a second input. | A scalar fertility index cannot be interpreted as a measured nitrogen mass. A pulse harvest alone does not identify the net balance. |
| [CLM5-FruitTree, sections 2.2.1–2.2.2](https://gmd.copernicus.org/articles/15/5167/2022/) uses stored reserves from a previous season, allocates newly assimilated carbon after harvest and distinguishes tree replacement from fruit removal. [A ten-year apple trial](https://www.sciencedirect.com/science/article/pii/0304423885901062) reports increasing production per tree with age within the observed window. | Keep tree age, recent stress, reserves and elapsed recovery separate from equipment condition. Replacing a pump cannot mature a tree. | Neither source identifies a universal age curve, fixed recovery timer or yield multiplier for a generic orchard. Yield per tree and yield per hectare are different outcomes. |

These precedents motivate state variables. They do not calibrate the simulator. Any assumed pool sizes, thresholds, carryover rates and recovery curves remain synthetic. Where an explicit previous-crop effect also changes yield, document the mechanism it approximates and check for double counting a benefit already represented by nutrients.

## Paired experiments for the engine

These are proposed diagnostics. They impose no reward or preferred farming strategy. Clone an operator snapshot, hold future weather, calendar, equipment, available funds and resource access fixed, and compare the same subsequent actions. In a shared basin, isolate the plots or control withdrawals. A different water allocation can otherwise mimic a soil effect.

| Pair | What to compare |
|---|---|
| **Harvest boundary.** Branch with wet and dry plots, then leave each idle through the same dry interval. | Reconcile water immediately before harvest, immediately after, and just before replanting. An idle interval can deplete a store. A boundary alone cannot. A later saturating rain may erase the difference. |
| **Rotation.** Compare continuous cereal with a different preceding crop. Align the second planting by calendar, using fallow time if needed. | Compare nutrient stocks, uptake, losses, input purchases and second-crop yield. Repeat after equalizing moisture and nutrient pools. The residual difference isolates other encoded history effects. An unconditional rotation premium would confound attribution. |
| **Perennials.** Hold age fixed and vary reserve depletion. Then hold reserves fixed and vary age. | Track the first eligible harvest, quantity and subsequent recovery separately. Attempt a second immediate pick and repeat after mechanical service. Service must leave biological age and recovery intact. |
| **Replay.** Stop a trajectory on the last active crop tick and restore its full private state. | Run across harvest, an idle interval and the next planting. Compare every state and receipt with an uninterrupted run. Also check that a participant cannot infer exact hidden stores directly from another firm's receipts. |

## What empirical validation would require

Use longitudinal plot records with weather and management aligned to dates. Fit on complete earlier sequences and evaluate on held-out later years and separate sites. Compare water and nutrient trajectories alongside yields. Two erroneous fluxes can cancel in a harvest total. Compare with a deliberately reset-at-harvest baseline under identical forcing to isolate what persistent state explains.

[Malone et al.'s Nashua study, section 2.1](https://www.ars.usda.gov/ARSUserFiles/3495/65.%20regression%20nashua.pdf#page=3) describes 14 years of weather, yields, drainage volumes and nitrogen concentrations on 36 Iowa plots. It illustrates the measurements needed for annual rotations. The [South Tyrol orchard evaluation](https://gmd.copernicus.org/articles/15/5167/2022/) illustrates a separate perennial comparison. Neither study validates Acreworld. Before comparing numerical residuals, specify plot area, crop identity, physical units, management history and which observed flows the engine actually represents.
