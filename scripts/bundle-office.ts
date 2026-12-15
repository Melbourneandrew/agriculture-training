import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { build } from "esbuild"

// One self-contained MCP App resource, no host credentials or CDN requests.
const bundle = await build({
  entryPoints: ["ui/office.ts"],
  platform: "browser",
  format: "iife",
  target: "es2022",
  write: false,
  bundle: true,
  minify: true,
})
const script = bundle.outputFiles[0]?.text
const html = readFileSync("ui/office.html", "utf8")
if (!script || !html.includes("<!--SCRIPT-->")) throw new Error("Missing office bundle or script slot")
mkdirSync("tmp", { recursive: true })
writeFileSync(
  "tmp/office.html",
  html.replace(
    "<!--SCRIPT-->",
    () => "<script>" + script.replace(/<\/script/gi, "<\\/script") + "</script>",
  ),
)
