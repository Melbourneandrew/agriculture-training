# agriculture.training

A simulation platform for training AI agents to operate agricultural businesses. The goal is to help people produce more food at lower cost. The clock runs even when nobody acts. Each tick changes the world and produces receipts. The experimenter supplies any objective, reward or stopping rule.

Try the [Riverbend Valley console](https://agriculture-training.melbourneandrew.com) or [run the browser sandbox locally](site/README.md).

Browse the [public research index](research/index.md) or the [local Board research guide](factory/README.md).

**Start with [the combined design](research/synthesis.md)** or run the three-firm example below. The headless engine and embedded Farm Office are research prototypes using Effect TypeScript, Cloudflare Workers, a SQLite-backed Durable Object per world and MCP over HTTP. All economic and physical coefficients in the pilot are synthetic. The historical studies inform design and scenarios. No model has been fit to those data.

## Operate the farm office

Try the [16 cold chain scenarios](worlds/incidents/README.md). In Valley Dairy, monitor the cooler, dispatch milk, sell it, rent emergency refrigeration and file a claim. Run `npm run study:incidents` for three strategies under the same outage.

Use `office_open` on the main MCP connection. [Farm ERP](research/interface/office-erp.png) and [Dispatch](research/interface/office-dispatch.png) work in every current world. For example, open [Harvest](worlds/harvest.yaml) to sell grain through ERP, verify the receivable and dispatch remaining stock. The apps share the participant's inventory, cash and single plan per tick. [Adding business software](architecture/business-software.md) includes a worked extension. The [opportunity map](research/business-software.md) compares 37 workflows.

Open [Claim](worlds/claim.yaml) with `npm run open -- worlds/claim.yaml` after [starting the local Worker](#run-mcp-locally). Call `office_open` through the same MCP connection used for planting and trade. Review the terms, calibrate and program a yield monitor, buy cover, report a loss, correct a scale ticket and reconcile production. The office provides an embedded form in MCP Apps hosts and structured fields plus Markdown records in text clients.

To compare three filing histories without a server, run `npm ci` and `npm run office`. The [walkthrough](worlds/farm-office.md) explains how an identical harvest leads to three different bank balances. See the [equipment and insurance research](research/harvest-instruments.md) and [interface atlas](research/interface/atlas.md) for sources and design decisions.

## Run a market experiment

Run `npm ci` and `npm run harvest` on Node 24 or newer. [Harvest](worlds/harvest.yaml) has a local grain buyer, a port, a fertilizer supplier and a two-day cash-settled grain future. Compare the [three runs](worlds/markets.md#reproduce-the-counterfactuals) with and without a local sale or a hedge. Ten grain units fill from an offer of twelve. The next local bid drops from 184 to 165 cents while the port stays at 184. The regional benchmark later declines, moving 600 cents from the long to the short. Both parties still have to obtain or sell physical goods separately.

Read [how to configure markets](worlds/markets.md) and the [clearing protocol](PROTOCOL.md#markets-and-clearing). The [design studies](architecture/README.md#design-studies-after-04) cover financing, default, insurance, supply chains, weather, autonomous equipment, animal cohorts, scaling and replay. `npm run profile` measures five local workloads.

## Design a starting economy

Read the [architecture decisions](architecture/README.md) and the [world authoring guide](worlds/README.md). Copy [Commons](worlds/commons.yaml) to start with two firms and no external market, [Creamery](worlds/creamery.yaml) to see how a late payment affects milk spoilage, or [Estuary](worlds/estuary.yaml) for a harvest in progress with a mill, a freight business and a port. An editor can use the [generated schema](worlds/world.schema.json). Validate locally after installing dependencies with Node 24 or newer and `npm ci`.

```sh
npm run world -- worlds/estuary.yaml
```

The core reads a versioned document. Agricultural rules check its contents before tick zero. A separate [valuation helper](scripts/nev.ts) can report net economic value from a participant observation if the caller supplies an appraisal for every holding. Valuation never changes a world.

## Run three seasons on the same land

Run `npm run rotation` to advance [two fields and two orchards](worlds/rotation.yaml) through 4,380 six-hour ticks. The script prints private operator data once per plot per year. The two fields open with the same water and nitrogen. One grows cereal every year. The other starts with pulses. In year two the first field produces 23 cereal units and the second produces 128. A control that equalizes the stored resources before year two gives both fields 23. No bonus depends on the name of the previous crop.

The younger orchard cannot bear fruit at opening. Its next two harvests produce 10 and 25 units. The established orchard produces 38, 39 and 40. This deliberately wet scenario isolates carryover. The numbers illustrate the rules and have no calibrated yield interpretation. See the [starting parameters](worlds/README.md#plots-and-perennial-stands), [model rationale](architecture/biological-precedents.md) and [architecture review](architecture/review.md).

## Follow a physical delivery

```sh
node scripts/roundtrip.ts
```

[Round Trip](worlds/roundtrip.yaml) opens with a worn mill and one truck. The seven-tick [walkthrough](architecture/physical-ledgers.md) follows the grain, flour, residue, cash, truck and fuel. The new checks account for material by title and location, reconcile water use and reject impossible changes in machine condition. All parameters remain synthetic.

## Watch a supply chain

Use Node 24 or newer, npm and a local checkout.

```sh
npm ci
npm run simulate
npm run simulate -- 32
```

One path prints JSON receipts and a final observation summary. Multiple paths print one row per seed. In the [example](scripts/simulate.ts), a producer sells grain to a mill. The mill hires another firm to deliver flour, then sells in the city. The producer inspects an outdoor crop and can pump more water. These three policies belong to the example. The engine has no required roles.

With seed 73, ten units of grain changed hands at 162 cents each. Milling produced eight units of flour at tick 3. Freight cost the shipper 128 cents, with a 74-cent operating charge to the carrier. The truck used 60 litres from its opening tank and ended at the city. The flour arrived at tick 5. A city buyer paid 2,680 cents and the merchant collected at tick 7. Those are cash flows. They omit the cost of building and owning the facilities. Run the same world with different actions and the chain may never form.

## Run MCP locally

In the first terminal create a local admin secret once. Keep the file private.

```sh
umask 077
test -f .dev.vars || printf 'ADMIN_KEY=%s\n' "$(openssl rand -hex 32)" > .dev.vars
npm run dev
```

In the second terminal, create three seats with seed 73. The helper returns an MCP URL and writes one bearer credential per seat to a private, ignored directory. It also selects this world for the local clock.

```sh
npm run open -- 3 73
```

Alternatively, use `npm run open -- worlds/estuary.yaml` to create a world from a file. Each invocation selects a fresh world. Existing worlds on rulesets 0.1.0, 0.2.0, 0.3.0, 0.4.0 and 0.5.0 remain pinned to their original engines. See [replay and compatibility](PROTOCOL.md#clock-and-replay).

Supply the printed URL and one seat's token to a Streamable HTTP MCP client. Keep the admin credential out of agents. [Connection instructions, actions and tick order](PROTOCOL.md) include a Codex example. Use `catalog`, `observe`, `submit_plan` and `history`. After submitting a plan, run one step or a sequence of 96 steps spaced 2,500 milliseconds apart.

```sh
npm run clock
npm run clock -- 96 2500
```

Clock requests do not wait for every seat. Stopping the driver pauses this instance. To change local port, set `BASE_URL` for open, clock and smoke. `WORLD_ID` overrides the current-world pointer for the clock. The tools restrict these helpers to loopback addresses.

[Inspect and resume a world](architecture/action-journal.md) explains private export, action receipts, replay from a tick and branching after a selected command.

## Use the local environment directly

```ts
import { Effect } from "effect"
import { advance, initialize, observe } from "./src/engine.ts"

const start = initialize(73, 2, [
  { type: "waterCut", tick: 200, percent: 30 },
  { type: "outage", tick: 240, duration: 8 },
])
const first = Effect.runSync(advance(start, [
  { tick: 0, seat: 0, actions: [
    { type: "build", site: "valley", asset: "field" },
    { type: "start", site: "valley", recipe: "cereal" },
  ] },
]))
const observation = observe(first, 0)
const idleBranch = Effect.runSync(advance(start, []))
```

Keep the world private to the environment. Pass only `observe` results to a participant. Use stored states to branch trajectories or replay the same actions under different seeds. Training code may consume metrics, choose a utility function and set a horizon independently. There is no model inference in the tick loop.

## Research edition 1

The three volumes total **1,073 pages** in this edition. The first is the written study. The remaining pages are generated empirical case sheets with charts, local calculations and source links. The [source register](research/sources.md) tracks the evolving collection, including 358 county reports. They include manuals, papers, datasets, technical documentation and preprints. The county reports share one Census programme.

| Volume | Pages | Contents |
|---|---:|---|
| [Research and five designs](output/pdf/01-research.pdf) | 115 | Synthesis, operating models, software, evidence review, alternative designs and validation |
| [International markets](output/pdf/02-market-atlas.pdf) | 600 | Annual prices and production for 600 area-product pairs, joint transitions and exposure decompositions |
| [County economies](output/pdf/03-county-atlas.pdf) | 358 | Published farm structure, sector mix, cash reconciliation and delayed-settlement branches |

Read [Space Race design lessons](research/precedent.md), [business models](research/operations.md), [telemetry and software](research/telemetry.md), [agent evaluations](research/agent-evaluations.md), [physical models and RL environments](research/models.md), [empirical methods](research/empirical.md) and [validation limits](research/validation.md). Forecasting or scoring discussed in benchmark reviews belongs to those external experiments.

1. [Biophysical processes](research/designs/01-process.md) govern production and losses.
2. [Constrained enterprises](research/designs/02-enterprise.md) govern capacity and feasible commitments.
3. [Spatial markets](research/designs/03-spatial.md) link local orders, storage and transport.
4. [Financial networks](research/designs/04-finance.md) carry debt and payments across time.
5. [Business networks](research/designs/05-network.md) determine what firms can observe and arrange.

[Data provenance and reproduction](data/README.md) covers the versioned extracts, upstream sources, analysis scripts, build order and limitations. Each research chapter is editable Markdown.

## Verification and Cloudflare target

```sh
npm run check    # types, lint, Effect, dependency boundaries, skills and formatting
npm test
npm run smoke    # requires local wrangler dev
npm run build    # Wrangler deployment dry run
npm run research # requires uv
```

The Worker uses the [binding and migration](wrangler.jsonc) for a fresh SQLite-backed Durable Object namespace. A hosted release requires a private `ADMIN_KEY` Worker secret. Local files are never production secrets. No deployment is performed by the build. Before exposing a shared service, add credential rotation, request quotas, retention controls and a tested state migration policy. The Worker streams the journal in 128-tick pages. The local replay client still needs the full document in memory. Snapshot size and time per step bound a single world.

### Scope of the prototype

Each world has 1–12 businesses, 1–32 locations, up to 256 directed routes, eleven goods, up to 24 cash-settled futures series, ten asset types and ten production recipes. Goods carry remaining life. Facilities, trucks, shared water, delayed settlement, noisy paid readings, spoilage, outside demand and interest can constrain operations. A mill, merchant or hauler can operate without growing anything. More detailed research proposals such as leases, crop-specific phenology, household labor, multi-season insurance, default cascades, bilateral forward contracts and calibrated infrastructure networks remain outside this version. Real farm decisions need independent evidence at the appropriate scale.

