import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync } from "node:fs"
import { build } from "esbuild"
const outdir = "dist/console"
rmSync(outdir, { recursive: true, force: true })
cpSync("ui/console/public", outdir, { recursive: true })
await build({
  entryPoints: ["ui/console/main.ts", "ui/console/style.css"],
  outdir,
  entryNames: "[name]-[hash]",
  bundle: true,
  minify: true,
  platform: "browser",
  format: "esm",
  target: "es2022",
  external: ["/*.woff2", "/*.webp"],
  logLevel: "info",
})

const html = outdir + "/index.html"
let page = readFileSync(html, "utf8")
for (const asset of ["main.js", "style.css"]) {
  const [name, ext] = asset.split(".")
  const built = readdirSync(outdir).find(
    (f) => f.startsWith(String(name) + "-") && f.endsWith("." + String(ext)),
  )
  if (!built || !page.includes("/" + asset)) throw new Error("Missing console asset " + asset)
  page = page.replace("/" + asset, "/" + built)
}
writeFileSync(html, page)
