# Local Board research on macOS

The listener is optional and starts only after you install it. Run implementation, verification and PR creation from a local checkout.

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

## Shared knowledge

The [research index](../research/index.md) is the only authoring collection. Follow [OKF 0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md) and the [local Effect schema](../scripts/knowledge.ts). Each Markdown document except the index and optional log has a type, title, status and generator. Use study or design for prose with inline primary links. For a mechanism add scope, sources, repository paths, experiment, reviewers, evidence and implementation state. Cite source links in the prose for the register. Identify a source dataset before tagging empirical evidence. Implementation and empirical validation are separate judgments.

Use public, versioned source links and publish redistributable materials with attribution and checksums. Link restricted works at the publisher. Only public professional names and components belong in reviewer records. No outreach. The wiki points to the index. Board holds requests and outcomes. Neither is a second research store.

After editing, regenerate the register with `uv run --locked python studies/sources.py`. Commit the resulting register and citation data together. Run `npm run check:knowledge`. The linter checks structure, local references and index coverage. It cannot establish the truth of a claim.

## First real task

Use [notice of loss](../research/notice-of-loss.md). Can an operator who discovers damage after the public bulletin still file on time? Compare the same harvest and documentation under two discovery times, holding policy end fixed. First establish the applicable provisions and exceptions. Return an evidence correction if discovery is unobservable. Otherwise propose one scenario that distinguishes the clocks. Keep the synthetic world unchanged until its assumptions are explicitly versioned.

The [settlement check](../test/settlement-dst.test.ts) demonstrates the engineering standard. An independent cash schedule, reversed plan arrival, serialization and full replay check different failure modes. A passing test cannot tell us how quickly actual buyers pay.
