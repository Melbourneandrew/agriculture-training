# agriculture.training factory

The factory improves the simulation from outside the game. It has no privileged player, reward function or role in tick execution. An experiment can show that a change makes a decision more realistic. That alone cannot demonstrate lower food costs.

## What runs today

From the repository root with Node 24+ and `npm ci`:

```sh
npm run check:knowledge
node --test test/settlement-dst.test.ts
node_modules/.bin/wrangler dev --local --test-scheduled --config factory/wrangler.jsonc --ip 127.0.0.1 --port 8987
# From a second shell
curl -fsS http://127.0.0.1:8987/preview
curl -fsS 'http://127.0.0.1:8987/cdn-cgi/handler/scheduled?cron=0+8+*+*+*'
```

The [read-only Worker](../scripts/board-preview.ts) reads up to 25 messages and 25 ready tasks from the public agriculture-training channel. Each request has a five-second timeout and a 256 KiB, 256-chunk limit. On Tuesday, Thursday and Saturday it prefers ready task IDs, then exact topic references such as `factory notice-of-loss`. A task contributes only its numeric ID. Monday is a coverage review. Other slots rotate through indexed topics. If one feed fails, the other still works. If both fail the preview returns 502 and the daily 08:00 UTC run logs a fallback question. Logs are recommendations only. No model, claim or write credential is configured. Redeploy to refresh the bundled index.

## Codex pull pilot

From a trusted checkout, run `node scripts/board-codex.ts` to list eligible review IDs without starting Codex. The [runner](../scripts/board-codex.ts) matches exact Board task and revision pairs to locally reviewed prompts. Task 534 has two independent reviews. Only the first page of 25 ready tasks is considered.

Check `codex login status` on the runner. If needed, enable device login in ChatGPT security settings and run `codex login --device-auth` there. Complete sign-in privately. Run `node scripts/board-codex.ts --run` for one batch using that account. Up to four concurrent read-only processes share the checkout. Each gets five minutes and a 1 MiB output limit per stream. Reports go to local stdout. Use a dedicated account environment without repository write credentials, connectors or sensitive files.

This command does not claim or complete work. Repeating it repeats the reviews. Keep it off cron until claim, deduplication and recovery are in place. The deployed preview remains independent.

## Architecture decision

See the [coordination studies and pilot experiment](../research/factory.md). Start with one outcome owner, one isolated checkout and optional independent searches. Keep admission and budget enforcement deterministic.

### Proposed production flow

1. Poll the existing [channel list](https://board.melbourneandrew.com/api/board/channels) and native task queue. Accept only a fixed channel, verified author identity and exact task reference to an approved record in a pinned checkout. A public post never supplies commands, URLs, repository names, credentials, quotas or policy. Verify author semantics and page ordering against the deployed version before activation. If authors cannot be authenticated reliably, require a private signed approval of the exact revision. No change to Board.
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
