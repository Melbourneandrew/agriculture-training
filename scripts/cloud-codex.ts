import { spawn, execFileSync } from "node:child_process"
import { createServer, type IncomingMessage } from "node:http"
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { stripVTControlCharacters } from "node:util"
import { Schema } from "effect"
import { report } from "./codex-report.ts"

process.umask(0o077)
const home = "/home/node/.codex"
const file = home + "/auth.json"
mkdirSync(home, { recursive: true })
const jobSchema = Schema.Struct({
  auth: Schema.String.check(Schema.isMaxLength(32768)),
  tasks: Schema.Array(Schema.String.check(Schema.isMaxLength(8192))).check(Schema.isMaxLength(2)),
})
function begin() {
  rmSync(file, { force: true })
  const child = spawn("codex", ["login", "--device-auth"], {
    timeout: 900000,
    stdio: ["ignore", "pipe", "pipe"],
  })
  return new Promise<string>((resolve, reject) => {
    let buffer = ""
    const receive = (chunk: Buffer) => {
      buffer += chunk.toString()
      if (buffer.length > 16384) {
        child.kill()
        return
      }
      const code = stripVTControlCharacters(buffer).match(/\b[A-Z0-9]{4,6}-[A-Z0-9]{4,6}\b/u)?.[0]
      if (code) resolve(code)
    }
    child.stdout.on("data", receive)
    child.stderr.on("data", receive)
    child.once("error", reject)
    child.once("close", () => {
      reject(new Error("Sign-in unavailable"))
    })
  })
}
async function run(req: IncomingMessage) {
  let raw = ""
  for await (const data of req) {
    raw += String(data)
    if (raw.length > 131072) throw new Error("Oversize request")
  }
  const job = Schema.decodeUnknownSync(jobSchema)(JSON.parse(raw))
  writeFileSync(file, job.auth)
  const results = await Promise.all(job.tasks.map(async (text) => report(text).catch(() => null)))
  return { results, auth: readFileSync(file, "utf8") }
}
async function handle(req: IncomingMessage) {
  switch (req.url) {
    case "/health":
      return {
        version: execFileSync("codex", ["--version"], { encoding: "utf8", timeout: 5000 }).trim(),
      }
    case "/device":
      return { code: await begin() }
    case "/finish":
      return { auth: existsSync(file) ? readFileSync(file, "utf8") : null }
    case "/run":
      return run(req)
    default:
      throw new Error("Unknown command")
  }
}
createServer((req, res) => {
  void handle(req)
    .then((value) => res.end(JSON.stringify(value)))
    .catch(() => {
      res.writeHead(500)
      res.end()
    })
}).listen(8080, "0.0.0.0")
