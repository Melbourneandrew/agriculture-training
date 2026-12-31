// A shared rendering shape. Each issuer decides identity, scope and retention.
export function document(id: string, title: string, issuer: string, tick: number, body: string) {
  const heading = ["# " + title, issuer + " · " + id + " · Tick " + String(tick)].join("\n\n")
  return { id, title, issuer, tick, markdown: heading + "\n\n" + body }
}
export type Document = ReturnType<typeof document>
