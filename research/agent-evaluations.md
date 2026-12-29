---
type: study
title: "What an agricultural agent evaluation can claim"
status: draft
generated: {by: "process:codex"}
---
# What an agricultural agent evaluation can claim

## The unit of success

A system can identify the crop in a photo, prescribe the right irrigation schedule, bankrupt its owner and still finish at the top of a yield leaderboard. Conversely, a trader can earn high returns in a shortage while consumers go without food. These examples separate four estimands. We need the accuracy of a recommendation, the value of a control policy, the private value of a business and the social consequences of a market. Only the third directly answers whether an agent can run a viable business. Reporting the fourth alongside it makes a transfer distinguishable from an increase in output or a reduction in waste.

This is a targeted evidence review. I searched for agricultural agent benchmarks, agricultural multimodal tool use, farm games, long-horizon trading, strategic land markets and farm reinforcement learning. I included papers, official challenge repositories and maintainers' descriptions when a reader could identify a task and an evaluation signal. A preprint is evidence of a proposed test. A project description is weaker evidence of what the software actually implements. Neither is a replication. Different versions of simulator, policy and harness can move the same score. Coverage is selective and does not establish priority. See [physical control comparisons](models.md) for the complementary review of twelve control environments and trials.

## The nearest competition

[CoffeeBench](https://arxiv.org/abs/2606.16613) is the strongest counterexample to a broad claim of novelty. Its authors put six autonomous coding agents into a coffee chain with growers, roasters and retailers. The evaluated model ran one roaster for 90 simulated days while a background model operated five other firms. Procurement and pricing both affected margins. In a separate pressure test, some pairs inflated recorded revenue by circulating goods. That matters more for this design than the identity of the winning model. An agent can optimize a score by changing its trading partner's behavior without producing any final service.

Reproduce the *question* across four seats. Give a processor fixed machinery and change just its purchasing policy. Give it one supplier, then three, then one supplier controlled by the same policy as the processor. Hold the shock tape constant. Estimate the effect of a strategic counterparty by subtracting the fixed-policy margin from the adaptive-policy margin on each tape. Record the customer quantity, inventory written off, largest unsecured receivable and cash actually collected. Reverse the roles before ranking. A favorable starting inventory or unusually accommodating supplier can otherwise masquerade as skill.

[AgriPoliS](https://www.agripolis.org/bilder/ODD_AgriPoliS_2024.pdf) places structural change and competition over land inside a regional model. [Dong et al.](https://eceasst.org/index.php/eceasst/article/download/2621/2772/3004) connect reinforcement learning to strategic land-market interaction. This is a stronger comparator for tenancy than a game in which each player receives identical permanent acreage. Lease expiry creates a credible horizon on soil investment and a strategic reason to withhold an aggressive bid. Compare fixed lease terms with rolling expiry. Test the distribution of rents, exit and consolidation over many seasons. A one-season win rate cannot establish a realistic distribution of tenure.

[Kaggriculture](https://github.com/Kaggle/kaggle-environments/blob/master/kaggle_environments/envs/kaggriculture/AGENTS.md) tests competitive farm decisions between two players. The published rules and processing order give developers a low-cost local opponent. [FarmerBench](https://farmerbench.dev/methodology/) evaluates programs controlling a farming game under a time budget. Their strongest transferable feature is a checkable execution contract. Version the action vocabulary, starting conditions, elapsed simulated time and invalid-action behavior. A policy should be able to explain a bad outcome from receipts alone. Economic interpretation requires an additional test against outside data.

[Athric FarmSim](https://huggingface.co/spaces/Athric/FarmSim/blob/main/README_GITHUB.md) describes an OpenEnv implementation coupling crop management, resources and volatile sales conditions. Treat its environmental claims as developer claims until its transitions have been compared with records. A simple audit is to run its most profitable default policy again with matching inputs and a one-step sales delay. If no buyer capacity, settlement delay or opportunity cost appears anywhere, the test measures a different skill from financing a harvest.

## Tools, inference and evidence

The name AgroBench refers to two different tasks. [Shinoda et al., ICCV 2025](https://openaccess.thecvf.com/content/ICCV2025/papers/Shinoda_AgroBench_Vision-Language_Model_Benchmark_in_Agriculture_ICCV_2025_paper.pdf) evaluate agricultural vision and language across seven categories with agronomist annotations. [AgriWorld](https://arxiv.org/abs/2602.15325) describes another AgroBench built around code execution, spatial queries, prediction and counterfactual reasoning. A vision task can provide an observation-error model. An executable reasoning task can test whether the controller queries the right parcel and uses the correct observation window. Neither score supplies a causal estimate of profit from changing farm practice.

[AgroTools](https://arxiv.org/abs/2605.22366) pairs 539 questions with 1,097 images and fourteen executable tools. Evaluating operations and answers separately helps locate failures. An agent that purchased a correct analysis for the wrong contract lot may reason impeccably from a useless datum. Record the requested lot, observation time, tool cost and intended decision. Score actual downstream regret by rerunning the decision with a corrected lot. A lost margin should be attributed to evidence selection only if this intervention improves the result.

[AgriGym](https://arxiv.org/abs/2611.36217) treats consultation as multi-step evidence gathering and allows more than one useful sequence. That is a practical template for scouting and quality inspection. Permit two competing tests for a consignment, each with a fee, delay and error distribution. A visual screening can have high immediate value before a truck departs, even when a slower lab test has higher eventual accuracy. For binary routing, let the bad-grade posterior be p, the penalty for a mistaken premium shipment be L and the certain loss on downgrade be d. Ship premium when pL < d. A result that cannot change that inequality can still be valuable for future lots sharing the same source. Model that shared uncertainty explicitly before rewarding repeated tests.

[AI AgriBench](https://aiagribench.org/leaderboard) uses an expert-curated set of 416 questions and several answer dimensions. Its [smallholder track](https://aiagribench.org/smallholders) is a reminder to vary access, language and resource constraints. Use advisory QA as a diagnostic when a manager fails. Never infer from good language scores that a cash-constrained operator can buy a recommended input on time. An adviser should see only the same local information and constraints that the household could report.

## A test plan that separates mechanisms

Run three versions of each task. In the first, make the state fully observed and give an optimizing reference controller the same actions as the candidate. In the second, censor observations and add the real tool costs. In the third, replace posted buying and selling prices with strategic counterparties. The difference between versions one and two includes the cost of uncertainty and information acquisition. The difference between two and three includes effects of competition, bargaining and liquidity. Since the effects interact, reverse the order on a subset and report the interaction. A negative effect from more information may indicate API overhead or an unstable policy. It does not imply that information has negative optimal value when ignoring it is free.

| Trial | Intervene on | Hold fixed | Failure signal |
|---|---|---|---|
| Orchard packing | Share the grader or give each firm a dedicated line | Fruit arrivals, grades, final demand | A queue vanishes while capacity binds |
| Grain merchant | Change inland freight cost | World reference price and stocks | Local bid never changes despite binding export parity |
| Dairy collection | Delay a pickup during a cooling interruption | Output, vehicle capacity, buyer cutoff | Rejected milk appears in finished inventory |
| Cooperative | Change the member rebate rule | Total distributable surplus | Cash appears twice as both a rebate and retained income |
| Loan book | Move buyer payment beyond debt maturity | Total eventual receipts | An insolvent borrower finances purchases without an available line |
| Consultant | Charge for parcel observations | Latent weather and soil | Repeated free retries reveal the secret state |
| Irrigation authority | Cut rights by 30 percent midseason | Requests and reservoir inflow | A late requester obtains extra water by submitting twice |
| Wholesaler | Introduce a related buyer | Outside demand and transport | Circular trade raises combined terminal wealth |

### A worked accounting trap

Suppose a grower with a lot costing 70 sells to an affiliate for 100 and buys it back for 107. Assume immediate cash settlement and no transaction costs. Gross recorded turnover is 207. The grower has paid a net 7. The affiliate holds the matching 7. The pair still has one lot, no final sale and exactly the same combined cash. If the lot can be sold externally for 80, their consolidated liquidation gain relative to cost is 10, exactly as before the round trip. A one percent fee on each transfer sends 2.07 to an outside provider. Consolidated gain then falls to 7.93. If the fees are collected by another participant, the sector-wide ledger must contain the matching credit. This is a mandatory metamorphic test for the scoring model.

### Evaluation economics

Fix episode length, number of decision opportunities, external inference budget, evidence fees, timeout behavior and access to optimization code. Report wall-clock time separately from simulated time. Let D(s,r) be ending net realizable wealth under the candidate less ending wealth under a baseline using shock tape s and role r. Estimate within-role effects before weighting them. Weight each role equally for the skill benchmark and by an externally supported population distribution for policy analysis. Those estimates answer different questions. Include the probability of exhausting credit, tenth percentile, expected loss in the worst decile and a breakdown into physical output, markup, disposal, interest and transfers.

Use a paired bootstrap over independent world tapes, with all agents in each world clustered together. A drought hitting two hundred farms does not yield two hundred independent drought observations. Reserve regions, policy regimes and opponent families as separate tests. Announce model revisions before revealing the new holdout. Baselines include doing nothing, immediate sale, reorder point, cash reserve, perfect-information upper bound on a restricted subproblem and an optimizing controller with delayed observations. Random actions are useful for robustness and poor evidence of commercial competence.

An important negative result would be a policy that wins on synthetic seed splits but loses to fixed reorder points after one held-out change in buyer payment delays. Publish that result alongside the interface version and affected mechanism. Keep the claim narrow until intervention data constrain it.

