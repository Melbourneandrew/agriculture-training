import { spawn, execFileSync } from "node:child_process"
import { createServer, type IncomingMessage } from "node:http"
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { stripVTControlCharacters } from "node:util"
import { Schema } from "effect"
import { slots, themes } from "./campaign.ts"
import { implement, report } from "./codex-report.ts"

process.umask(0o077)
const home = "/home/node/.codex"
const file = home + "/auth.json"
mkdirSync(home, { recursive: true })
const jobSchema = Schema.Struct({
  auth: Schema.String.check(Schema.isMaxLength(32768)),
  tasks: Schema.Array(
    Schema.Struct({
      text: Schema.String.check(Schema.isMaxLength(8192)),
      module: Schema.optional(Schema.String),
    }),
  ).check(Schema.isMaxLength(slots)),
})
let loginState = "idle"
function begin() {
  loginState = "pending"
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
    child.once("close", (exit) => {
      loginState = exit === 0 ? "ready" : "expired"
      reject(new Error("Sign-in unavailable"))
    })
  })
}
async function body(req: IncomingMessage): Promise<unknown> {
  req.setEncoding("utf8")
  let raw = ""
  for await (const data of req) {
    raw += String(data)
    if (raw.length > 256000) throw new Error("Oversize request")
  }
  return JSON.parse(raw) as unknown
}

const implementation = Schema.Struct({
  auth: Schema.String.check(Schema.isBetweenLength(1, 32768)),
  path: Schema.String.check(Schema.isBetweenLength(1, 256)),
  task: Schema.String.check(Schema.isBetweenLength(1, 1500)),
  source: Schema.String.check(Schema.isBetweenLength(1, 24000)),
})

async function propose(req: IncomingMessage) {
  if (req.method !== "POST") throw new Error("Expected POST")
  const { auth, task, source, path } = Schema.decodeUnknownSync(implementation, {
    onExcessProperty: "error",
  })(await body(req))
  writeFileSync(file, auth)
  // Preserve a refreshed credential even if the reviewer fails or times out.
  const result = await implement({ task, source, path }).catch(() => ({ approved: false, proposal: "" }))
  return { ...result, auth: readFileSync(file, "utf8") }
}

async function run(req: IncomingMessage) {
  const job = Schema.decodeUnknownSync(jobSchema)(await body(req))
  writeFileSync(file, job.auth)
  const results = await Promise.all(
    job.tasks.map(async ({ text, module }) => {
      const file = themes.find(([name]) => name === module)?.[0]
      return report(text, file ? readFileSync(file + ".ts", "utf8") : "").catch(() => null)
    }),
  )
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
      return { state: loginState, auth: existsSync(file) ? readFileSync(file, "utf8") : null }
    case "/implement":
      return propose(req)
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
