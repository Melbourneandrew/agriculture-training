# Publish the public console

[The console](https://agriculture-training.melbourneandrew.com) uses the
`agriculture-training` static Worker. Its [Wrangler config](wrangler.jsonc)
uploads only `dist/console/` and exposes no API, secrets, world storage or
preview URLs. Everything in that directory is public. Keep private journals,
credentials and source maps out of the build. Always select the site config
explicitly from the repository root. The root config targets the simulation.

## Verify locally

Run with Node 24 or newer.

```sh
npm ci
npm run build:console
node_modules/.bin/wrangler deploy --config site/wrangler.jsonc --dry-run
node_modules/.bin/wrangler dev --local --config site/wrangler.jsonc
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

## Sandbox clock

Edit [clock.yaml](clock.yaml) and rebuild the console to change the cadence.
The default is 500 ms per tick after 24 scripted ticks. Set `tickIntervalMs`
to an integer from 125 to 60000 or `null` for a static observation.
Each tick represents six simulated hours. Hidden tabs suspend automatic
ticks without catching up. Inspecting records leaves the clock running.

The console is a read-only observer of a local simulation. It can read a
previous checkpoint on this device but never overwrites it. The field
monitor shows participant-visible readings and up to 100 receipts per plot,
independently of the 300-event journal. A receipt stamped at tick T records
the transition to T + 1, when the harvest enters plot history.
Use the headless API for actions and replay. A downloaded local log contains
initial conditions and actions for all seats. Keep it private.
The generated aerial image illustrates the example plots. It is not a surveyed map.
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
