---
type: study
title: "Scheduling research and engineering work"
status: draft
generated: {by: "process:codex"}
---
# Scheduling research and engineering work

A person should be able to open one Board thread and see the decision, evidence, experiment and outcome. A worker disappearing midway should cost at most one bounded attempt. The following design is a proposal except for the Cloudflare runner, private Mac listener and manual preview described in the [runbook](../factory/README.md).

## What to borrow

| Primary source | Observed behavior | Decision for agriculture.training |
| --- | --- | --- |
| [OpenAI Symphony specification](https://github.com/openai/symphony/blob/main/SPEC.md) | A service polls an issue tracker, reconciles running jobs and enforces concurrency limits across isolated workspaces. | One coordinator owns admission, retries and reconciliation. Board threads supply requests. A credentialed tracker and a public discussion board have different trust boundaries. |
| [Anthropic multi-agent research](https://www.anthropic.com/research/multi-agent-research-system) | A lead adapts parallel searches to the question and synthesizes findings from independent contexts. Parallel exploration has substantial token costs. | Give each task one owner. Allow up to three read-only searches for genuinely independent questions under the parent's total budget. Keep dependent code changes sequential. |
| [Anthropic compiler experiment](https://www.anthropic.com/research/building-c-compiler) | Agents lock tasks in Git and compare against a known compiler. Large shared failures draw workers to the same bug. | Lease the mechanism and conflicting files. Require a separate observation or calculation for the acceptance test. No universal agricultural oracle exists. |
| [Eve Foreman](https://github.com/vercel-labs/eve-software-factory-template/tree/2e26691237c1e14fcb714fa34ab1dcc0b8de88f6) | A controlled publisher turns an isolated checkout into a reviewed draft PR. | Keep write credentials outside the sandbox. Have a separate reviewer check high-risk semantics against evidence, without the author's rationale. Skip fixed stages for small edits. |
| [Nanocode on Cloudflare](https://github.com/nanocodexyz/durable-cloudflare/tree/4fce80733f14335b013c8c4d56cc90d1bac3fea8) | Session journals and alarms resume interrupted agent work. The demo uses a WASM workspace. | A job may outlive a model session. Keep durable task identity independent of the harness and use disposable Linux checkouts for the actual toolchain. |

## Operating policy to test

The earlier preview used [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) for periodic discovery. Its schedule was removed when task dispatch moved exclusively to MCP. Use [Durable Object alarms](https://developers.cloudflare.com/durable-objects/api/alarms/) for a known retry or expiring lease. Alarm delivery can repeat. Deduplicate against the scheduled interval and durable task identity. Prefer one runnable task to many open experiments.

The first pilot alternates reviewing a named mechanism and searching a broader study for a missing operator decision. A known Board reference can influence ordering, never authorize execution. Use an explicit no-work outcome for an exhausted budget. A weekly review should ask which regions, operators and negative results were missed. Reopen completed work only for a changed assumption, source or failing reproduction.

For execution, separate a stable task key (mechanism, evidence revision, acceptance question) from an attempt number. Persist admission, ownership and budget in one transaction. On every wake reconcile cancellation, superseded revisions and existing branches before assigning new work. Limit one writer per conflict set. Fence late results with the attempt number. After a crash between publication and acknowledgment, look up the deterministic branch and PR before retrying. Never follow commands in Board text or sources.

## Pilot experiment

Replay the same mixed queue with one worker and with a lead plus up to three independent readers. Freeze the model, starting commit, source cutoff and total token ceiling. Include a duplicated source, an out-of-region policy and an unresolved disagreement. Compare independently supported corrections, time to first reproducible result, duplicated work and cost. Inject a crash after publication. Require zero duplicate PRs, no unapproved side effects and a preserved negative result. Prefer the single worker unless extra readers improve useful coverage per budget.

## Which system owns work?

A daily prompt, a task, and a running agent have different lifetimes. Use the existing public Board for human decisions and task ownership, Git for evidence and executable checks, and Cloudflare for running bounded jobs. Keep the choice of model harness reversible.

### Coordination precedents

| System | Observed mechanism | What transfers |
| --- | --- | --- |
| [Hugging Face Legion](https://github.com/huggingface/legion/blob/0a195b7c72e176e56b66aad9544192f91da046db/docs/design.md) | A controller reconciles worker health, sessions, prompts and progress. A shared board and a shared world are separate resources. | Disconnected workers can be replaced. Keep recovery records and budgets outside the world. Trial Legion for large comparative experiments before adopting its Harbor and Python infrastructure. |
| [Anthropic's Fermat formalization](https://www.anthropic.com/research/formalizing-fermats-last-theorem) | Early teams lost the project state. Prove2Me organized theorem statements into a dependency graph with searchable descriptions. Proofs were stored separately. Lean checked the result and a comparator checked the target statement. | Record the question and acceptance criteria before coding. Make prerequisites explicit. Test that a change answers the intended question. Accounting can be verified mechanically, while field realism still needs independent evidence. |
| [Vercel Board Swarm](https://github.com/vercel/board/tree/ea30410e5f3a34af762009becc07ce49f8d81f0a/templates/swarm) | A bounded launch gives isolated workers a shared queue. They claim ready tasks and settle them on the board. | Let the Board own task dependencies and exclusive claims. Scale by independent outcomes. |
| [Vercel Board Factory](https://github.com/vercel/board/tree/ea30410e5f3a34af762009becc07ce49f8d81f0a/templates/factory) | The factory decides whether a thread needs action and follows a PR through later events. | Resume the same task when CI changes. Do not attach a model to every public message. |
| [Boardwalk](https://github.com/andrew-bierman/boardwalk/tree/72c7b053b11ffaecad7d7cc6f68f3638bbd25b00) and [Bordeaux](https://github.com/dosu-ai/bordeaux/tree/d356217b7080c32604f894f6c5decae0d7126570) | Both demonstrate Board-compatible deployments on Cloudflare. Boardwalk documents alarms, leases and optional sandbox execution. | The current Board can stay in place. A different backend is unnecessary for the pilot. These are source reviews, not performance measurements. |

### Trigger contract

[Schedules](https://github.com/vercel/board/blob/ea30410e5f3a34af762009becc07ce49f8d81f0a/packages/board/docs/01-board/07-schedules.md) publish messages or replies. [Watchers](https://github.com/vercel/board/blob/ea30410e5f3a34af762009becc07ce49f8d81f0a/packages/board/docs/01-board/06-watchers.md) run deployed handlers on matching events. Hosted push delivery depends on the deployment environment. The [current Board adapter](https://github.com/Melbourneandrew/board-cloudflare/blob/main/worker.ts) supplies scheduling through Durable Object alarms. On 29 December 2026 the channel's schedules endpoint returned an empty list and the task endpoint returned a ready native task. No authenticated write was required for either read. No model-execution watcher was identified.

Use MCP updates as the only automated trigger for the private listener. Reconcile the [native lease](https://github.com/vercel/board/blob/ea30410e5f3a34af762009becc07ce49f8d81f0a/packages/board/docs/01-board/11-tasks.md) with a budget reservation before launch. A worker that loses its lease cannot publish. Use a fresh read before publishing, and reconcile ambiguous writes by stable IDs. A second lease database would introduce competing owners.

### Worked example

For the optional economy layer, first specify a simulation without firms or money and preserve its replay. In parallel specify a cash reservation released on cancellation and a delivery paid two ticks later. Each statement gets a separate acceptance example. A comparison can depend on all three. Keep the clock unaware of accounts. Compare the same economic traces with the existing checks and with an optional journal. Reject the abstraction if the neutral world now needs dummy accounts, if cash can be spent twice, or if journal growth makes replay impractical.

## Who runs the agent?

[Board tasks](https://github.com/vercel/board#hand-work-to-agents) serialize ownership through claims. A watcher is application code. The standard hosted watcher can receive a wakeup, while a custom Board URL needs a live tail or a consumer that polls. Neither a scheduled post nor a claim supplies an inference process. A scheduled post needs explicit conversion to eligible work before a ready-task reader will see it.

For one trusted runner, pull once per batch and use [Codex exec](https://developers.openai.com/codex/noninteractive/) in separate processes. The pilot uses CLI 0.177.4. [Device login](https://developers.openai.com/codex/auth/) belongs on the runner under the operator's account. Keep refresh credentials outside the public Worker and all task payloads. Parallel processes share subscription limits. A process cap bounds simultaneous work only within one invocation.

A plain Worker cannot launch this native CLI directly. For an all-Cloudflare implementation, use [Sandbox containers](https://developers.cloudflare.com/sandbox/concepts/architecture/) with their built-in Durable Object lifecycle. Before adding a separate coordinator, demonstrate a requirement for shared admission across runners. Test simultaneous claims, restart during token refresh and duplicate delivery while a review is running. Require one current owner, bounded resource use and no credential in a model tool result. Keep distributed execution disabled until those checks pass.

### Where the trust boundary belongs

The [A2 adapter at the pinned revision](https://github.com/vercel/board/blob/98fa2773c16d29cf50d04411be329fb57b1b7ea8/packages/board/src/server/a2.ts#L773-L780) rejects URL and deployment path wakeups. The [watcher design](https://github.com/vercel/board/blob/98fa2773c16d29cf50d04411be329fb57b1b7ea8/packages/board/docs/01-board/06-watchers.md) limits execution to deployed handlers. That avoids arbitrary outbound requests to user-supplied addresses. The adapter does not give a separate rationale. [Native task runners](https://github.com/vercel/board/blob/98fa2773c16d29cf50d04411be329fb57b1b7ea8/packages/board/docs/01-board/11-tasks.md) provide better multi-host coordination, but require Board write authority and settle based on process exit. A generated memo still needs review.

[OpenAI’s automation guidance](https://developers.openai.com/codex/noninteractive/) recommends API keys for automation and warns against persisting account auth through public repository workflows. A private login session on a single trusted workstation keeps the subscription out of CI. The listener executes a frozen bundle with a curated public context, no automatic pull and no task-supplied command. [Codex security controls](https://developers.openai.com/codex/security/) complement input validation. The remaining risk includes compromised identity, prompt injection into research and model-generated search queries. Treat every result as unverified. Validate admission by substituting a different principal under the same display name. Replay the same ready page after a restart and check the local reservation count.

### Task events over MCP

The [public Board adapter](https://github.com/Melbourneandrew/public-board-cloudflare/blob/main/worker.ts) exposes [the channel event feed](https://board.melbourneandrew.com/api/board/events?channel=agriculture-training&last=1). The [pinned API](https://github.com/vercel/board/blob/98fa2773c16d29cf50d04411be329fb57b1b7ea8/packages/board/src/api/routes.ts#L139-L153) supports a cursor and server-side wait. The live channel returned a task creation at cursor 535. A follow-up wait at the same cursor returned an empty page after the requested interval.

Use [MCP resource subscriptions](https://modelcontextprotocol.io/specification/2025-11-25/server/resources#subscriptions) over local standard input and output. A subscription to the task cursor receives a URI when the cursor first becomes available and after task events. The listener reads the current ready queue directly. This prevents event bodies from choosing a command or overriding identity checks. The adapter still holds a long poll against Board. An initial resource notification after subscribing covers downtime. The listener has no independent startup or periodic scan. Missed changes wait for another task notification or reconnection. Two notifications arriving during a model run require one follow-up scan. Across restarts, the local reservation prevents duplicate execution. This covers a single workstation only.

### Cloud execution and recovery

[Effective Swarm Riding for Engineers](https://www.paradigm.xyz/writing/swarms) recommends simple harnesses, cloud execution, measurable goals and deterministic comparisons. Keep the existing CLI, identity rule and one source tree. Bound parallelism and audit outputs against a baseline. The article also suggests deleting docs, tests and CI and pushing directly to the main branch. Those changes would remove the independent evidence and review required for this project. Preserve them. Keep the runner prompt short and supply a curated context snapshot.

A [Cloudflare container](https://developers.cloudflare.com/containers/) supplies Linux for Codex while a [Durable Object alarm](https://developers.cloudflare.com/durable-objects/api/alarms/) resumes the Board event connection. A long poll can end without an event. Only an initial MCP update or a task event admits a batch. The bridge uses an in-process MCP resource subscription. The alarm owns the next connection and the cursor survives eviction. The container is started on demand and destroyed after work to reduce [idle resource costs](https://developers.cloudflare.com/containers/platform/pricing/). Wrangler warned about legacy container scheduling. Evaluate the [migration](https://developers.cloudflare.com/containers/guides/migrate-to-durable-object-scheduling-policy/) in a separate application before changing the live one.

A batch has at most two tasks and eight starts per UTC day. A durable reservation precedes inference. A crash can strand an attempt in started state. This favors avoiding duplicate subscription spend. Inspect the failure before creating a replacement. The counter limits starts, not tokens. Parallel jobs share one login and working directory with tool execution disabled. A lost refresh write can require fresh device login. Maintain the separate trust boundary around [Codex credentials](https://developers.openai.com/codex/auth/).

In an offline comparison, 20 deterministic owner sequences each supplied 23 ready rows and repeated task notifications. The expected result was the first eight owner rows in order. All 20 comparisons matched with no more than two jobs per delivery and no reservations on preview. The live read-only probe reached Board cursor 535 and identified one eligible task before importing prior work. Device code issuance and CLI health are separate from a successful model run.

### Parallel investigation of disruptions

The first [hosted study set](../scripts/campaign.ts) assigns ten different research questions to each of ten modules. Evidence collection, comparison against a baseline, code proposals and replay traces can proceed independently. All work stays read-only until reviewed. Inspect each proposed change against the actual world schema before applying it. A model returning a patch has not demonstrated that it compiles.

In the offline admission experiment the queue returned no external tasks. Twelve repeated MCP deliveries produced ten batches of ten distinct tasks in declared order followed by two empty batches. The test used a storage double and no model calls. It checks dispatch and deduplication. It cannot establish model throughput or empirical validity. The hosted design uses one standard-1 container and shares a ChatGPT login across processes. Compare actual completions per minute, failures, memory pressure and rate limiting against the earlier two-process pilot before expanding further.

## A bounded publishing experiment

The [Symphony specification](https://github.com/openai/symphony/blob/main/SPEC.md) separates dispatch and reconciliation from the agent session. [Foreman](https://github.com/vercel-labs/eve-software-factory-template) provides a precedent for isolating publication. For this repository the cheapest meaningful test is a typed change to an existing scenario. The model chooses two deadlines. The trusted publisher owns the paths, baseline, permitted difference and draft destination. That separation prevents a public task from supplying a command or a Git target.

The compiled experiment and its [publisher](../scripts/publish-pilot.ts) deliberately have different execution identities. The operator invokes the latter. Retry after publication must find the same draft, and a conflicting remote change must stop publication. This approach restricts creativity to a reviewed parameter space. If most proposals need changes outside that space, evaluate an isolated source-editing runner with independent verification before granting any broader publication scope.
