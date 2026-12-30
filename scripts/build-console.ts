import { cpSync, rmSync } from "node:fs"
import { build } from "esbuild"
const outdir = "dist/console"
rmSync(outdir, { recursive: true, force: true })
cpSync("ui/console/public", outdir, { recursive: true })
await build({
  entryPoints: ["ui/console/main.ts", "ui/console/style.css"],
  outdir,
  bundle: true,
  minify: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  external: ["/*.woff2", "/*.webp"],
  logLevel: "info",
})
