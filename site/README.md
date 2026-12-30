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
   `node_modules/.bin/wrangler deploy --config site/wrangler.jsonc`.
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

## Alternative with Cloudflare Git integration

Choose one publisher. Leave the GitHub variable unset when using
[Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/).
Under the existing Worker's Settings → Builds, connect only the intended
repository via the Cloudflare GitHub App. Use `site` as root so the Worker
name matches, Node 24, production branch `main` and disable nonproduction
branch builds. Require CI before merging because this path runs separately.

- Build command — `cd .. && npm ci && npm run build:console && test -s dist/console/index.html`
- Deploy command — `cd .. && node_modules/.bin/wrangler deploy --config site/wrangler.jsonc`

Use a dedicated Cloudflare build token. No personal OAuth file or GitHub
deployment secret needs to be transferred.
