# Publish the public console

[The console](https://agriculture-training.melbourneandrew.com) uses the
`agriculture-training` Worker and one SQLite-backed Durable Object. The
[site configuration](wrangler.jsonc) serves public assets from `dist/console/`.
GET `/api/observer` returns a read-only view of the demonstration seat.
POST `/mcp` requires the Riverbend participant bearer token. There are no
public world creation, step, fork, reset or privileged log routes. Keep
private worlds on the separate root Worker.

## Verify locally

Run with Node 24 or newer.

```sh
npm ci
npm run build:console
node_modules/.bin/wrangler deploy --config site/wrangler.jsonc --dry-run
umask 077
printf 'RIVERBEND_TOKEN=%s\n' "$(openssl rand -hex 32)" > site/.dev.vars.local-test
node_modules/.bin/wrangler dev --local --config site/wrangler.jsonc --port 8858 --env-file "$PWD/site/.dev.vars.local-test"
# In another shell
node --env-file=site/.dev.vars.local-test scripts/smoke-observer.ts
```

## Enable GitHub delivery

1. Have a Cloudflare administrator create the Worker and attach its
   [custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
   once. Verify the hostname is free in the intended zone first. From a
   trusted build, the bootstrap command is
   `node_modules/.bin/wrangler deploy --config site/wrangler.jsonc --domain agriculture-training.melbourneandrew.com`.
   Keep routes out of the regular release so it never needs DNS privileges.
   This command publishes immediately.
2. Protect `main` with required reviews and successful engine, studies and
   console checks. Restrict the GitHub environment `console-production` to
   the `main` branch. Review changes to this workflow and the deploy config
   before merging.
3. Store a dedicated, expiring `CLOUDFLARE_API_TOKEN` as a secret in that
   environment. Grant [Editor only on this existing Worker](https://developers.cloudflare.com/workers/authorization/workers/).
   Route changes need separate zone permissions and should stay with an
   administrator. Keep local Wrangler OAuth credentials off CI.
4. Set the repository Actions variable `CLOUDFLARE_ACCOUNT_ID` last. This
   enables publishing on the next push to `main`. Remove it to disable
   future automatic releases. Cancel any in-flight release separately.

[GitHub Actions](../.github/workflows/check.yml) builds and dry-runs on PRs.
Only canonical main pushes can publish, after all three jobs pass. A fresh
runner downloads the same workflow's static artifact and installs pinned
dependencies with lifecycle scripts disabled. The publish step alone gets
the token. A stale revision skips publication if main has advanced.
To roll back, revert the change on main through a reviewed PR.

## Operator notes

The production environment accepts main only. Rotate its 90-day token before expiry
in the Worker settings and GitHub environment. Select Individual Workers Editor
on agriculture-training only and remove the zone from the token scope.

## Shared Riverbend clock

Set `RIVERBEND_TOKEN` as a Worker secret for the single public demonstration
seat. Use a separate random credential for each environment. Missing credentials
disable MCP. All farm decisions, receipts and measurements on this seat may
become public. Never submit private records. The credential belongs only
on the authenticated client and Worker. Browser downloads are observations.

The first request initializes the named world once with 24 scripted ticks.
After that the server schedules alarms using [clock.yaml](clock.yaml).
The default target is 500 ms per six simulated hours. Redeploy to change it
(125–60000 ms, or null for a static observation). Alarm delivery can lag.
One wake processes at most 16 due steps and recovers at most eight seconds
of missed wall time. Simulation tick numbers remain contiguous.
The world consumes Cloudflare resources even with no connected viewers.
No ambient policy submits plans after warmup. A connected client must read
the current tick and submit before it closes. A browser neither runs the
engine nor uploads old local saves.

The latest 4096 transitions and current boundary are retained for MCP history. If the cursor predates retention, `gap.fromTick` and `gap.throughTick` identify the missing inclusive interval before the first returned frame.
Committed plans remain in SQLite. The public view shows 96 metric samples,
300 recent events and up to 100 receipts per plot. A receipt stamped at
tick T records the transition to T + 1, when harvest enters plot history.
The SVG map uses schematic positions, crop status and active trips.
Inter and IBM Plex Mono are distributed under OFL terms and Lucide icons under
the licenses bundled in the public directory.

## 3D scene

The default Riverbend camera uses Three.js for WebGL, instancing, shadows and
orbit controls. The geometry is original. The 2D map remains available when
WebGL is unavailable. Drag to orbit, pinch or scroll to zoom. Select a plot
to inspect it at ground level. The truck camera follows the first active trip.

The renderer reads participant observations. It never advances a simulation,
changes a plan or consumes simulation entropy. It interpolates between ticks
and reconstructs crop stage from job due dates and catalog durations. Distance
between sites is compressed. The ten-row tillage pass illustrates the first
20 ticks of a field job. Its implement is visual equipment attached to that
job, with no separate tractor purchase, fuel or plowing action. Mill operation
tracks milling or blending jobs. Rewinding restores the corresponding scene.

The immersive view opens with a 15-second orbit per subject. Its director runs
on visible browser time, independent of the simulation clock. Drag, zoom or
select a shot to take control. Resume restarts the countdown. Hold and Next
affect only the camera. Reduced-motion preferences start the director on hold.
Console or Escape returns to the dashboard.

### Ruleset changes

Riverbend uses a separate Durable Object per ruleset. Deploying a new ruleset starts a new public demonstration from its warmup at tick 24. The URL stays the same. Retired objects stop scheduling alarms and retain their old data. There is no automatic conversion of the previous run. Archive any needed operator data before rollout. Older browser builds may need a refresh if they ignore a lower tick. Subsequent builds accept a new version even when its tick is lower.

### Journal

Highlights hides routine quotes, ordinary weather and recurring machinery activity. Select All for the complete retained feed. The Journal pins its list when opened while the clock continues. Show latest refreshes that list. The browser adds 24 events at a time and offers a manual continuation after sparse ranges or a failed request.

`GET /api/journal?before=120` reads up to 64 completed intervals with action ticks strictly below 120, newest first, for public Riverbend seat 0. Use the returned `before` for the next page. Zero ends the scan. A truncated page means older frames expired from the rolling 4,096-interval history. A ruleset change starts a separate history.
