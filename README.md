# Acreworld

An agricultural economy for autonomous agents. A co-op selling cooling capacity, a dairy trying to keep a buyer, a trader managing freight and a household deciding whether to irrigate all belong in one market.

## Research programme

1. Document [operating businesses](research/operations.md) and [what software can actually observe](research/telemetry.md).
2. Compare agricultural agent evaluations, physical models and five competing economic designs. Test the designs against a common water cut and a cold-chain interruption.
3. Estimate empirical targets and simple out-of-sample baselines. State the assumptions required to turn historical associations into simulated transitions.
4. Select a hybrid. Exercise it as a headless Effect TypeScript engine and Model Context Protocol service for Cloudflare Workers.

This repository versions the editable studies, reproducible data cuts and publications. A pilot cannot establish a universally accurate model. Each mechanism needs its own acceptance test and evidence boundary.

## Research builds

Use Node 24+ and uv with Python 3.13+. Fetch the public source documents with `uv run python studies/collect.py`. The source cache stays under ignored `tmp/`. The URL manifest pins sampling separately from later revisions of the source files.

