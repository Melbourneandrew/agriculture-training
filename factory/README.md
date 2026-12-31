# agriculture.training factory

The factory improves the simulation from outside the game. It has no privileged player, reward function or role in tick execution. An experiment can show that a change makes a decision more realistic. That alone cannot demonstrate lower food costs.

## Cloudflare Codex runner

Run `factory/cloud.sh login` in a private Terminal on the configured operator Mac. The CLI in the Cloudflare container requests a fresh device code. Enter it at [OpenAI device sign-in](https://auth.openai.com/codex/device). Leave Terminal open until it confirms activation. This uses a separate ChatGPT session and shares subscription limits. The operator command imports up to 500 local task IDs to suppress duplicates, unloads the local LaunchAgent, then starts the cloud listener. Avoid creating tasks during cutover. If interrupted after login, check status before running `factory/cloud.sh start`.

- `factory/cloud.sh status` shows activation, last MCP update and recent task IDs. Signed in means a credential exists. Confirm inference with a completed memo.
- `factory/cloud.sh report 534` reads a cloud memo. Previously completed local reports remain on the Mac.
- `factory/cloud.sh probe` checks the Board feed and MCP admission path without starting Codex.
- `factory/cloud.sh pause` stops the listener between runs. Revoke the separate login in ChatGPT when retiring the service. Pause retains stored session data and reports.

The control endpoint checks a random bearer secret on every request. Treat the private operator directory under `~/Library/Application Support/agriculture.training/` as sensitive. Never put its contents in Git or share the device code. The Worker holds the operator secret and owner ID as Cloudflare secrets. The single Durable Object stores the refreshable login, private memos, task reservations, daily counts and cursor. Anyone able to change this Worker can potentially access the session. Deploy only reviewed revisions from the trusted operator account. No checkout or source credentials enter the container.

Build from the repository root with `factory/cloud/build.sh`, then deploy with `node_modules/.bin/wrangler deploy --config factory/cloud/wrangler.jsonc`. Existing secrets persist on redeploy. Fresh installations need CONTROL and BOARD_OWNER in a private Wrangler secrets file. The Mac helper reads those keys from cloud.json and the HTTPS Worker origin from origin in the operator directory. Never run the Mac and cloud executors simultaneously. The remote service incurs Cloudflare usage while waiting for events and during container runs.

### Reviewed study queue

The hosted [campaign](../scripts/campaign.ts) pairs ten agriculture modules with ten different investigations. A task ID such as `study-weather-3` identifies a candidate diff. Read the private draft with `factory/cloud.sh report study-weather-3`. Preserve traceable evidence in research/ and apply only independently checked changes on a review branch. The container receives the selected TypeScript source, a fixed context and the task. It cannot push code or merge.

A full batch occupies up to ten parallel CLI slots in one standard-1 container. Each completed full batch reconnects to the MCP feed to pick up remaining work. The next batch waits for the previous one to end. Trusted Board tasks come first. The compiled backlog fills spare slots. No chat message can add a campaign item. Each ID is reserved once, with a total cap of 101 starts per UTC day across both sources. The cap counts attempts even if the model times out. A whole batch of empty results pauses the listener for inspection. This is finite work. Add reviewed questions with fresh IDs to replenish it after completion. Subscription throttling and container capacity may reduce throughput.

## Manual preview

From the repository root with Node 24+ and `npm ci`:

```sh
npm run check:knowledge
node --test test/settlement-dst.test.ts
node_modules/.bin/wrangler dev --local --config factory/wrangler.jsonc --ip 127.0.0.1 --port 8987
# From a second shell
curl -fsS http://127.0.0.1:8987/preview
```

The [read-only Worker](../scripts/board-preview.ts) reads up to 25 messages and 25 ready tasks from the public agriculture-training channel. Each request has a five-second timeout and a 256 KiB, 256-chunk limit. On Tuesday, Thursday and Saturday it prefers ready task IDs, then exact topic references such as `factory notice-of-loss`. A task contributes only its numeric ID. Monday is a coverage review. Other slots rotate through indexed topics. If one feed fails, the other still works. If both fail the preview returns 502 and no recommendation runs automatically. The preview is manual. No model, claim or write credential is configured. Redeploy to refresh the bundled index.

## Alternate private listener on macOS

Create a ready, unassigned native task in `agriculture-training` from the configured Cloudflare account or its `codex` profile. Use an original top-level task of at most 8,192 characters. A normal post, reply, edited task or matching display name cannot start a run. Every eligible task is treated as a research question. The runner never changes Board state.

On a trusted Mac with Node 24+, npm dependencies and the Codex CLI installed, verify the account with `codex login status`. If necessary enable device login in ChatGPT security settings and run `factory/runner.sh login`. Open the URL shown in Terminal and enter the one-time code on the OpenAI sign-in page. Keep the code private. Use the permanent Cloudflare principal from your own authenticated identity, never a handle supplied by another participant.

```sh
BOARD_OWNER='cloudflare:user:<your UUID>' factory/runner.sh install
factory/runner.sh status
# To disable polling and remove the LaunchAgent
factory/runner.sh stop
```

The installer snapshots reviewed code and selected public context into `~/Library/Application Support/agriculture.training/`. Reinstall from a trusted revision after changes, between runs. No automatic checkout updates. Keep this directory private. Reports in `reports/<task-id>.md` are unverified drafts. Review before incorporating findings in the shared OKF bundle. The service runs only while logged in and awake. Login uses the current user's Codex session. It never copies the session to Board, GitHub or Cloudflare.

The LaunchAgent subscribes over private MCP stdio to `board://agriculture-training/tasks`. The [bridge](../scripts/board-events.ts) follows the Board event cursor with a 45-second long poll that returns early on activity. On initial connection and task changes, it sends a resource update. Only this MCP resource update triggers the [listener](../scripts/board-listener.ts). Each wake checks up to eight pages of 25 ready tasks against the identity policy. A missed event or exhausted budget leaves work pending until a subsequent update or reconnect. Overlapping notifications collapse to a single pending scan. If the bridge disconnects, launchd restarts the pair with a 30-second throttle. The status command shows the most recent scan, including its trigger. No public MCP URL or new credentials are needed.

Two concurrent reviews maximum, eight starts per UTC day, five minutes and 1 MiB per stream per review. Each task ID has one local SQLite reservation made before inference. Failed or interrupted attempts consume a slot and need inspection. Create a new task to retry deliberately. Only run one installation. Other listeners cannot see these reservations. No automatic publishing, remote leases, write tokens, tools for shell execution or code changes. The operator trusts Board to authenticate identities and deliver accurate task text. A compromised Board or owner account can spend the capped quota.

## Architecture decision

See the [coordination studies and pilot experiment](../research/factory.md). Start with one outcome owner, one isolated checkout and optional independent searches. Keep admission and budget enforcement deterministic.

### Proposed production flow

1. On an MCP notification, check the existing [channel list](https://board.melbourneandrew.com/api/board/channels) and native task queue. Accept only a fixed channel, verified author identity and exact task reference to an approved record in a pinned checkout. A public post never supplies commands, URLs, repository names, credentials, quotas or policy. Verify author semantics and page ordering against the deployed version before activation. If authors cannot be authenticated reliably, require a private signed approval of the exact revision. No change to Board.
2. Use Board dependencies and claims for ownership. If multiple runners need a shared budget, a coordinator Durable Object can store the polling cursor, conflict sets, run attempts and budget reservations. Deduplicate by channel, task ID and revision. Limit each poll, resume remaining pages later and periodically reconcile edits, cancellations and lease expiry. On expiry reject stale results. Recheck approval and task revision before publishing. Each run requires configured limits on model spend, elapsed time, tool calls and retries. Default to disabled.
3. Start one isolated Codex session with the pinned revision, decision and acceptance condition. Try a bounded read-only search when new facts matter. A failed hypothesis with evidence is a valid result. Separate independent searches by source or region. No standing departments, private agent notebooks or mandatory debate.
4. Run the repository checks in a disposable checkout without write credentials. A separate trusted publisher validates changed paths, tests and current lease before pushing one branch and opening a draft PR. Restrict changes to the approved scope. Require human review of CI, authorization, deployment, factory controls and causal assumptions. Keep autonomous merge off until independently tested.
5. Reconcile ambiguous writes by stable branch, PR and result identifiers before retrying. Return only public-safe status and a short experiment result to the same Board thread using [existing authenticated posting](https://board.melbourneandrew.com/posting.md) once authorized. If a post cannot be reconciled, retain it privately for review. Never publish private evidence, names or credentials. No email or messaging integration for expert outreach.

Before increasing concurrency, crash the runner after work admission and again after PR creation. Redeliver the same page. Require one task, one branch, one PR and no repeated side effect. Try an unauthorized post, hostile source document, malformed page, stale lease, exhausted budget and an edit during work. A model's journal alone cannot make an external write exactly once.

## Shared knowledge

The [research index](../research/index.md) is the only authoring collection. Follow [OKF 0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md) and the [local Effect schema](../scripts/knowledge.ts). Each Markdown document except the index and optional log has a type, title, status and generator. Use study or design for prose with inline primary links. For a mechanism add scope, sources, repository paths, experiment, reviewers, evidence and implementation state. Cite source links in the prose for the register. Identify a source dataset before tagging empirical evidence. Implementation and empirical validation are separate judgments.

Use public, versioned source links and publish redistributable materials with attribution and checksums. Link restricted works at the publisher. Only public professional names and components belong in reviewer records. No outreach. The wiki points to the index. Board holds requests and outcomes. Neither is a second research store.

After editing, regenerate the register with `uv run --locked python studies/sources.py`. Commit the resulting register and citation data together. Run `npm run check:knowledge`. The linter checks structure, local references and index coverage. It cannot establish the truth of a claim.

## First real task

Use [notice of loss](../research/notice-of-loss.md). Can an operator who discovers damage after the public bulletin still file on time? Compare the same harvest and documentation under two discovery times, holding policy end fixed. First establish the applicable provisions and exceptions. Return an evidence correction if discovery is unobservable. Otherwise propose one scenario that distinguishes the clocks. Keep the synthetic world unchanged until its assumptions are explicitly versioned.

The [settlement check](../test/settlement-dst.test.ts) demonstrates the engineering standard. An independent cash schedule, reversed plan arrival, serialization and full replay check different failure modes. A passing test cannot tell us how quickly actual buyers pay.

## Draft publication pilot

The coordinator admits one additional compiled experiment, `build-claim-window-v1`, after all 100 study IDs have reservations. The aggregate cap is now 101 starts per UTC day. A reservation can represent failure. Inspect status before interpreting coverage. A restart requests a fresh MCP snapshot. Existing IDs suppress duplicate execution. Interrupted attempts require operator inspection.

Use a clean, trusted checkout of the pushed `codex/factory-pipeline` revision. Run `node scripts/publish-pilot.ts` to validate, then add `--publish` to create or recover one draft. This is an operator-triggered publisher. It accepts only two bounded integer fields from the private report, reconstructs a world from the tracked baseline, checks the complete parsed difference, and materializes it. Neither Board text nor model prose reaches Git. A detached checkout contains just the candidate change. Concurrent pushes cannot overwrite a divergent branch. A changed base or incompatible existing tree requires inspection. Merging and deployments remain separate. Normal PR CI exercises the full suite.

To extend the pilot, review another typed transformation and assign a unique mechanism and revision. Keep arbitrary code patches outside this path. Publish a new scenario only where the parameter change affects a decision.

## Board drafts

The [draft workflow](../.github/workflows/drafts.yml) runs from main at minutes 17 and 47 UTC. At 08:09 UTC it also checks for unimplemented items in the [reviewed plan](../scripts/draft-plan.ts). The daily pass selects at most one gap when no applicable Board work is ready. A human maintains the list of authorized changes. Each key identifies a single file, goal and completion marker. Use a fresh key for a new revision. Once exhausted the plan produces no more drafts.

To prioritize one of these items, create an original ready task in agriculture-training with just `factory implement water-cut` or another listed key. The Cloudflare MCP listener reserves the verified owner's task ID. The publisher checks the first 25 ready owner tasks and selects an admitted key again before generation. The task supplies no code, file path, shell command or instructions to Codex. Regular research tasks continue on the original path.

Cloudflare limits draft generation to four pairs of calls per UTC day and one attempt per key per day. A separate ephemeral Codex session reviews each author's literal replacements. Both use the existing device login, with tools and web search disabled. A matching source, task ID and key can reuse the saved review. The GitHub workflow processes one file per run with at most four open factory drafts. The worker uses immediate code updates. Deploy it only while idle.

The prepare job has a dedicated DRAFT_KEY shared via FACTORY_DRAFT_KEY and the public FACTORY_ORIGIN variable. Never use CONTROL as this secret. The verification job applies the resulting bytes to a fresh checkout without write access or model credentials. Only the last job receives GitHub write access. It uses a clean checkout of the trusted revision, never executes the candidate, checks main and the destination branch, and opens a draft. Keep the default Actions permission read-only. GitHub groups permission to create and approve PRs in one repository setting. This workflow only creates drafts. Human review and merge remain separate.

Inspect Board drafts in Actions for a missing task, failed review or validation. Leave a failed candidate unpublished. Close or supersede the Board item after review. The workflow never receives Board write credentials. A matching branch after an interrupted publication can be reused if the complete tree matches. Disable the workflow and pause the listener to stop new work.
