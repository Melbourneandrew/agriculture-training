import { Effect, Schema } from "effect"
import { parseDocument, visit } from "yaml"

// Operator adapter only. Neither the runtime nor remote participants interpret YAML.
function parse(source: string): unknown {
  if (new TextEncoder().encode(source).length > 64 * 1024) throw new Error("Maximum YAML size is 64 KiB")
  const doc = parseDocument(source, {
    schema: "core",
    version: "1.2",
    strict: true,
    uniqueKeys: true,
    stringKeys: true,
    merge: false,
  })
  const error = doc.errors[0] ?? doc.warnings[0]
  if (error) throw new Error(error.message)
  if (doc.directives.yaml.explicit && doc.directives.yaml.version !== "1.2")
    throw new Error("Use YAML 1.2")
  visit(doc, (_, node, path) => {
    if (path.length > 20) throw new Error("Too many levels of nesting")
    if (
      node &&
      typeof node === "object" &&
      (("tag" in node && node.tag) || ("anchor" in node && node.anchor))
    )
      throw new Error("Tags and anchors are disabled")
  })
  return doc.toJS({ maxAliasCount: 0 }) as unknown
}

export class InvalidYaml extends Schema.TaggedError<InvalidYaml>()("InvalidYaml", {
  message: Schema.String,
}) {}

export function loadYaml<A, E>(source: string, decode: (input: unknown) => Effect.Effect<A, E>) {
  return Effect.try({
    try: () => parse(source),
    catch: (cause) =>
      new InvalidYaml({ message: cause instanceof Error ? cause.message : "Invalid YAML" }),
  }).pipe(Effect.flatMap(decode))
}
