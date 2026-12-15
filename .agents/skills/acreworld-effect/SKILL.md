---
name: acreworld-effect
description: Implement or review Acreworld simulation rules, world schemas and Cloudflare MCP adapters in Effect TypeScript. Use when a change affects tick ordering, replay, persistence or participant visibility.
---

# Acreworld Effect

## Start from the installed version

Read `node_modules/effect/AGENTS.md` and the relevant examples under `node_modules/effect/ai-docs/`. Check exact APIs in `node_modules/effect/src/`. The lockfile determines the version. A local upstream mirror is a read-only reference and may target a different release. Keep it outside application imports, tooling discovery and commits.

Use `Effect.gen` inline and named `Effect.fn` for reusable operations that benefit from tracing. Keep deterministic arithmetic in small synchronous functions. For dependencies that need interchangeable implementations, use `Context.Service` and compose Layers at the runtime boundary. Keep request credentials and world handles scoped to their request or instance.

## Follow one action through the system

1. **Decode.** Derive types from Effect Schema. Decode untrusted input with `Schema.decodeUnknownEffect` and reject excess keys. Enforce cross-references in the domain after decoding. An MCP envelope may validate SDK arguments, but the authoritative action schema must also run for local and replayed plans.
2. **Admit.** Use a yieldable `Schema.TaggedError` for expected boundary failures. An invalid batch fails before the draft changes. An admitted action may become infeasible during execution. Check its prerequisites before committing any mutation, record a private rejection, then continue the batch.
3. **Execute.** Change only the draft in the declared phase. Use the seeded draw with a stable purpose and entity key. Keep I/O, wall time, agent calls and concurrent mutations outside the tick. Record ownership, units and counterparty when a resource changes hands.
4. **Verify.** Reconcile stocks and flows across the boundary, including in-flight goods and unfinished work. Reject an inconsistent transition before committing the snapshot and receipts. Keep the Durable Object transaction synchronous. Run effects only at adapters, command entrypoints and tests.
5. **Project.** Return only the acting seat's permitted observations and public facts. Check both live reads and history from another seat. Keep latent state, future shocks, raw errors and the privileged replay log private.

## Preserve existing worlds

A change to transition order, random draws or defaults can alter history. Decide whether it needs a ruleset change, keep old logs exportable and document replay compatibility. For a refactor, compare the same starting definition and plans at each affected boundary. Identical final cash can hide a changed delivery time or a leaked observation.
