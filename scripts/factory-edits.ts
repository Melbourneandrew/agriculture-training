import { randomUUID } from "node:crypto"
import {
  closeSync,
  constants,
  fstatSync,
  openSync,
  readSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { resolve } from "node:path"
import { Schema } from "effect"

const target =
  /^(?:(?:src\/domain|ui\/console)\/[a-z][a-z0-9-]*\.ts|worlds\/incidents\/[a-z][a-z0-9-]*\.yaml)$/u
const fragment = Schema.String.check(Schema.isBetweenLength(1, 4096))
const decode = Schema.decodeUnknownSync(
  Schema.Struct({
    edits: Schema.Array(Schema.Struct({ find: fragment, replace: fragment })).check(
      Schema.isBetweenLength(1, 4),
    ),
  }),
  { onExcessProperty: "error" },
)

function readRegular(path: string, maxBytes: number) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const info = fstatSync(fd)
    if (!info.isFile() || info.nlink !== 1 || info.size > maxBytes) throw new Error("Invalid source")
    const bytes = new Uint8Array(info.size + 1)
    if (readSync(fd, bytes) !== info.size) throw new Error("Source changed")
    return new TextDecoder("utf8", { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, info.size))
  } finally {
    closeSync(fd)
  }
}

function validateText(text: string) {
  if (!text.trim() || /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(text.replace(/[\n\t]/gu, "")))
    throw new Error("Unsafe edit text")
}

function revise(source: string, input: unknown) {
  const { edits } = decode(input)
  const fragments = edits.flatMap(({ find, replace }) => [find, replace])
  const budget = fragments.join("\n")
  if (new TextEncoder().encode(budget).byteLength > 16384 || budget.split("\n").length > 160)
    throw new Error("Edit budget exceeded")
  const ranges = edits
    .map(({ find, replace }) => {
      validateText(find)
      validateText(replace)
      const start = source.indexOf(find)
      if (start < 0 || start !== source.lastIndexOf(find) || find === replace)
        throw new Error("Expected a unique change")
      return { start, end: start + find.length, replace }
    })
    .sort((a, b) => a.start - b.start)
  let cursor = 0
  let result = ""
  for (const { start, end, replace } of ranges) {
    if (start < cursor) throw new Error("Overlapping edits")
    result += source.slice(cursor, start) + replace
    cursor = end
  }
  result += source.slice(cursor)
  if (result === source || result.split("\n").length > 500) throw new Error("Invalid output")
  return result
}

// The trusted caller chooses one file in a fresh checkout. The proposal has no path field.
export function applyProposal(input: unknown, path: string) {
  if (!target.test(path) || realpathSync(path) !== resolve(path)) throw new Error("Invalid target")
  const source = readRegular(path, 65536)
  const output = revise(source, input)
  const temp = path + "." + randomUUID()
  writeFileSync(temp, output, { flag: "wx", mode: 0o644 })
  try {
    renameSync(temp, path)
  } catch (error) {
    unlinkSync(temp)
    throw error
  }
}

if (import.meta.main) {
  try {
    const [proposal, path, ...extra] = process.argv.slice(2)
    if (!proposal || !path || extra.length) throw new Error("Expected proposal and target")
    applyProposal(JSON.parse(readRegular(proposal, 32768)), path)
  } catch {
    // Never echo model output to the workflow log.
    console.error("Factory edit rejected")
    process.exitCode = 1
  }
}
