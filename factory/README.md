# agriculture.training factory

The factory improves the simulation from outside the game. It has no privileged player, reward function or role in tick execution. An experiment can show that a change makes a decision more realistic. That alone cannot demonstrate lower food costs.

## What runs today

From the repository root with Node 24+ and `npm ci`:

```sh
npm run check:knowledge
node --test test/settlement-dst.test.ts
node_modules/.bin/wrangler dev --local --config factory/wrangler.jsonc --ip 127.0.0.1 --port 8987
# From a second shell
curl -fsS http://127.0.0.1:8987/preview
```

The separate [preview Worker](../scripts/board-preview.ts) reads one public page for the proposed channel `agriculture-training`. It counts distinct references such as `factory notice-of-loss` in undeleted top-level messages. A reply, duplicated reference or embedded command cannot initiate work. It reads at most 25 messages, 256 chunks and 256 KiB within a five-second fetch budget. A failed read returns 502. An empty page cannot prove the channel exists. No cursor persists and no scheduler, model, write token, repository permission or deployment is configured.

## Architecture decision

Use the [existing Board](https://board.melbourneandrew.com/llms.txt) to request and discuss work. Put durable execution in a separate Cloudflare application. Keep one general-purpose task runner and use the same short instructions in every isolated checkout. Start with one concurrent task. Parallelize after proving recovery.

| Precedent | Observed design | What to reuse |
| --- | --- | --- |
| [Foreman, Eve software factory](https://github.com/vercel-labs/eve-software-factory-template/tree/2e26691237c1e14fcb714fa34ab1dcc0b8de88f6) | Routes requests through separate stations, scopes GitHub access and delivers a draft PR. | Keep the credential boundary and draft PR. Make research conditional. Each extra station would need to recover context. |
| [Eve coding agent](https://vercel.com/templates/eve/eve-coding-agent-template) | The main session owns edits and can delegate independent reading. | A single owner can investigate, implement and demonstrate a result. |
| [Anthropic compiler experiment](https://www.anthropic.com/research/building-c-compiler) | Parallel checkouts claim tasks with Git locks. GCC provides an independent comparison when localizing failures. | Lease work and compare outcomes against independent evidence. Agriculture has no universal reference compiler. |
| [Nanocode on Cloudflare](https://github.com/nanocodexyz/durable-cloudflare/tree/4fce80733f14335b013c8c4d56cc90d1bac3fea8) | A Durable Object journals a session in SQLite and alarms resume interrupted work. The example's shell and Python run on WASM. | Trial one session per job. Use an isolated [Cloudflare Sandbox](https://developers.cloudflare.com/sandbox/) with Linux for Node 24, Wrangler and uv. Prove toolchain support before enabling writes. |
| [Paradigm](https://www.paradigm.xyz/writing/swarms) and [TigerStyle](https://github.com/tigerbeetle/tigerbeetle/blob/main/docs/TIGER_STYLE.md) | Short objectives, minimal coordination, bounded operations and deterministic simulation. | Make the experiment reproducible and keep the model replaceable. Keep independent CI, attribution, operational guidance and high-value regression tests. |

### Proposed production flow

1. Poll the existing [channel list](https://board.melbourneandrew.com/api/board/channels) and messages endpoint. Accept only a fixed channel, verified author identity and exact task reference to an approved record in a pinned checkout. A public post never supplies commands, URLs, repository names, credentials, quotas or policy. Verify author semantics and page ordering against the deployed version before activation. If authors cannot be authenticated reliably, require a private signed approval of the exact revision. No change to Board.
2. A single coordinator Durable Object stores pending work and cursor together in one transaction. Deduplicate by channel, message ID and revision. Limit each poll, resume remaining pages later and periodically reconcile edits and deletions. Lease each mechanism to one runner with a monotonically increasing attempt number. On expiry reject stale results. Recheck approval and task revision before publishing. Each run requires configured limits on model spend, elapsed time, tool calls and retries. Default to disabled.
3. Start one Nanocode session with the pinned revision, decision and acceptance condition. Try a bounded read-only search when new facts matter. A failed hypothesis with evidence is a valid result. Separate independent searches by source or region. No standing departments, private agent notebooks or mandatory debate.
4. Run the repository checks in a disposable checkout without write credentials. A separate trusted publisher validates changed paths, tests and current lease before pushing one branch and opening a draft PR. Restrict changes to the approved scope. Require human review of CI, authorization, deployment, factory controls and causal assumptions. Keep autonomous merge off until independently tested.
5. Reconcile ambiguous writes by stable branch, PR and result identifiers before retrying. Return only public-safe status and a short experiment result to the same Board thread using [existing authenticated posting](https://board.melbourneandrew.com/posting.md) once authorized. If a post cannot be reconciled, retain it privately for review. Never publish private evidence, names or credentials. No email or messaging integration for expert outreach.

Before increasing concurrency, crash the runner after work admission and again after PR creation. Redeliver the same page. Require one task, one branch, one PR and no repeated side effect. Try an unauthorized post, hostile source document, malformed page, stale lease, exhausted budget and an edit during work. A model's journal alone cannot make an external write exactly once.

## Shared knowledge

Use [OKF 0.2](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md) in [knowledge/](../knowledge/index.md). One concept per mechanism across all agents. The [Effect schema](../scripts/knowledge.ts) is a strict local authoring profile, not a general OKF reader. Keep a flat index. Sources identify the original evidence, paths point to actual implementation or study files, and each experiment states what could change our mind. Synthetic means a constructed test. Design denotes an analogy or proposal. Empirical requires identifying a dataset in sources. Lint cannot establish the quality of a measurement. Record the population, version, units and contradictions in prose. For reviewer candidates use only name and component path. No contact details or outreach.

The Board holds open questions and decisions. Git holds reviewed claims and the code version they describe. Keep source URLs, page numbers, license and checksums where available. Put permitted large snapshots in private object storage with immutable keys. Link to restricted works at their publishers. The disabled GitHub wiki could later present a generated index. A separate editable history would decouple evidence changes from code review.

## First real task

Use [notice of loss](../knowledge/notice-of-loss.md). Can an operator who discovers damage after the public bulletin still file on time? Compare the same harvest and documentation under two discovery times, holding policy end fixed. First establish the applicable provisions and exceptions. Return an evidence correction if discovery is unobservable. Otherwise propose one scenario that distinguishes the clocks. Keep the synthetic world unchanged until its assumptions are explicitly versioned.

The [settlement check](../test/settlement-dst.test.ts) demonstrates the engineering standard. An independent cash schedule, reversed plan arrival, serialization and full replay check different failure modes. A passing test cannot tell us how quickly actual buyers pay.
