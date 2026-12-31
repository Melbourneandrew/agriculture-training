# Inspect and resume a world

The operator's JSON log contains the opening manifest, resolved seed, ruleset and one array of admitted plans per committed tick. Treat it like an administrator backup. It reveals every seat's choices and may reveal future shocks. Private tokens, pending plans, transport failures and duplicate retries stay out of the log. Use the matching engine revision. See [compatibility](../PROTOCOL.md#clock-and-replay).

## Local operator

Start a [local Worker](../README.md#run-mcp-locally) and open a world. From the repository root, export its committed prefix and generate a line-oriented inspection report. Choose new output filenames each time. The CLI creates them with permissions 0600 and refuses overwrites.

```sh
npm run operator -- export tmp/run.json
npm run operator -- journal tmp/run.json tmp/run.ndjson
jq -c 'select(.kind == "action") | {tick,seat,index,action,receipt}' tmp/run.ndjson
```

The JSON is the importable action log. The NDJSON report is a derived view. It begins with the manifest. Action rows use the engine's dispatch order, which can differ from seat number, storage order and network arrival. Each row includes the input and its indexed receipt, including a rejection reason when applicable. A commit row names the resulting boundary, seats that submitted even empty plans, and events such as fills, weather and settlement. Empty ticks still get a commit row.

Admission records an intention. Dispatch can reject it. A successful market order can expire unfilled. A filled sale can still be waiting for payment. Keep these observations separate when attributing an outcome.

### Pick a boundary

All coordinates start at zero. For example, for a log extending past tick 12 with a second action by seat 2 at tick 12, choose one of these alternatives.

| Command after `npm run operator --` | Result |
|---|---|
| `import tmp/run.json` | Rebuild the full run as a new Worker world. |
| `import tmp/run.json 12` | Stop at tick 12, before any plan for tick 12. |
| `fork 12` | Reconstruct that boundary directly from the currently selected Worker world. |
| `fork 12:2:1` | Retain all commands through seat 2's second action at tick 12. Close the shortened tick once and resume at tick 13. |
| `prefix tmp/run.json tmp/branch.json 12:2:1` | Produce the equivalent importable JSON branch offline. |

An action cut is a counterfactual. For example, suppose a seller's order was followed by a matching buyer. Cutting immediately after the sell order removes the buyer. The auction clears again and the sale may disappear. The engine never exposes a partially advanced world. To replace the selected action or change earlier commands, start at the preceding tick boundary and submit replacement plans for that tick.

Worker import and fork use the [operator routes](../PROTOCOL.md#clock-and-replay) and require the corresponding Worker revision. Each selects a new world with fresh seat credentials. Keep the source ID if you want to return to it. `WORLD_ID` overrides the local current-world pointer for export, fork and clock. Unset it to target a newly created child with `npm run clock`. Stop external drivers before switching worlds.

The Worker accepts at most 1 MiB of import JSON and 1,024 source ticks. For direct forks the selected prefix counts. The CLI caps streamed export at 1 GiB, one million chunks and 120 seconds. Local reads accept regular JSON files up to 64 MiB and hold the parsed document in memory. When a source exceeds import limits, try an earlier direct fork or extract a shorter offline prefix. Keep outputs under the ignored `tmp/` directory.

## Headless TypeScript

```ts
import { Effect } from "effect"
import { actionFrame, advance, resume } from "../src/engine.ts"

const { world, log } = Effect.runSync(
  resume(input, { tick: 12, seat: 2, index: 1 }, (committed, plans) => {
    if (committed.tick > 0) console.log(actionFrame(committed, plans))
  }),
)
const next = Effect.runSync(advance(world, []))
```

The optional observer receives a detached opening snapshot and each committed frame reconstructed so far. Stage output privately and publish only after successful return. A later malformed action cursor can still invalidate the operation. `log` contains exactly the retained inputs through `world.tick`. To persist subsequent ticks, append each successful batch, including empty batches, and update the log tick after verification.

## Compare two financing decisions in the same storm

With [local Wrangler running](../README.md#run-mcp-locally), run `node --env-file=.dev.vars scripts/storm-branch.ts`.
The experiment imports [the storm scenario](../worlds/storm.yaml) with a grain shipment and loan at tick 1,
forks after shipment but before borrowing, then advances the child to tick 13. Both exports must reproduce the
same weather, delayed delivery date and reservoir overflow. Compare the cash and debt balances in cents and
inspect the two replay files (`.json`) and receipt journals (`.jsonl`) in the printed private directory.
The experiment leaves the operator's current world selection unchanged.
