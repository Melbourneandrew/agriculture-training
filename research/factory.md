---
type: study
title: "Scheduling research and engineering work"
status: draft
generated: {by: "process:codex"}
---
# Scheduling research and engineering work

A person should be able to open one Board thread and see the decision, evidence, experiment and outcome. A worker disappearing midway should cost at most one bounded attempt. The following design is a proposal except for the local preview and scheduled recommendations described in the [runbook](../factory/README.md).

## What to borrow

| Primary source | Observed behavior | Decision for agriculture.training |
| --- | --- | --- |
| [OpenAI Symphony specification](https://github.com/openai/symphony/blob/main/SPEC.md) | A service polls an issue tracker, reconciles running jobs and enforces concurrency limits across isolated workspaces. | One coordinator owns admission, retries and reconciliation. Board threads supply requests. A credentialed tracker and a public discussion board have different trust boundaries. |
| [Anthropic multi-agent research](https://www.anthropic.com/research/multi-agent-research-system) | A lead adapts parallel searches to the question and synthesizes findings from independent contexts. Parallel exploration has substantial token costs. | Give each task one owner. Allow up to three read-only searches for genuinely independent questions under the parent's total budget. Keep dependent code changes sequential. |
| [Anthropic compiler experiment](https://www.anthropic.com/research/building-c-compiler) | Agents lock tasks in Git and compare against a known compiler. Large shared failures draw workers to the same bug. | Lease the mechanism and conflicting files. Require a separate observation or calculation for the acceptance test. No universal agricultural oracle exists. |
| [Eve Foreman](https://github.com/vercel-labs/eve-software-factory-template/tree/2e26691237c1e14fcb714fa34ab1dcc0b8de88f6) | A controlled publisher turns an isolated checkout into a reviewed draft PR. | Keep write credentials outside the sandbox. Have a separate reviewer check high-risk semantics against evidence, without the author's rationale. Skip fixed stages for small edits. |
| [Nanocode on Cloudflare](https://github.com/nanocodexyz/durable-cloudflare/tree/4fce80733f14335b013c8c4d56cc90d1bac3fea8) | Session journals and alarms resume interrupted agent work. The demo uses a WASM workspace. | A job may outlive a model session. Keep durable task identity independent of the harness and use disposable Linux checkouts for the actual toolchain. |

## Operating policy to test

Use [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) for periodic discovery. Use [Durable Object alarms](https://developers.cloudflare.com/durable-objects/api/alarms/) for a known retry or expiring lease. Alarm delivery can repeat. Deduplicate against the scheduled interval and durable task identity. Prefer one runnable task to many open experiments.

The first pilot alternates reviewing a named mechanism and searching a broader study for a missing operator decision. A known Board reference can influence ordering, never authorize execution. Use an explicit no-work outcome for an exhausted budget. A weekly review should ask which regions, operators and negative results were missed. Reopen completed work only for a changed assumption, source or failing reproduction.

For execution, separate a stable task key (mechanism, evidence revision, acceptance question) from an attempt number. Persist admission, ownership and budget in one transaction. On every wake reconcile cancellation, superseded revisions and existing branches before assigning new work. Limit one writer per conflict set. Fence late results with the attempt number. After a crash between publication and acknowledgment, look up the deterministic branch and PR before retrying. Never follow commands in Board text or sources.

## Pilot experiment

Replay the same mixed queue with one worker and with a lead plus up to three independent readers. Freeze the model, starting commit, source cutoff and total token ceiling. Include a duplicated source, an out-of-region policy and an unresolved disagreement. Compare independently supported corrections, time to first reproducible result, duplicated work and cost. Inject a crash after publication. Require zero duplicate PRs, no unapproved side effects and a preserved negative result. Prefer the single worker unless extra readers improve useful coverage per budget.
