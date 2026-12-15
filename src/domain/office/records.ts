import type { Office, Terms } from "./types.ts"

export const ref = (o: Office, name: string) => "s" + String(o.seat) + "-" + name
export function issue(
  o: Office,
  tick: number,
  name: string,
  title: string,
  issuer: string,
  body: string,
) {
  const id = ref(o, name)
  if (o.documents.some((d) => d.id === id)) throw new Error("Duplicate filing")
  const heading = ["# " + title, issuer + " · " + id + " · Tick " + String(tick)].join("\n\n")
  o.documents.push({ id, title, issuer, tick, markdown: heading + "\n\n" + body })
}

export function openOffice(t: Terms, seat: number): Office {
  const o: Office = { seat, documents: [], device: null, cover: null }
  issue(
    o,
    0,
    "terms",
    "Cereal yield cover",
    "Prairie Mutual",
    [
      `One field, one new cereal crop. Premium ${String(t.premiumCents)} cents. Sign by tick ${String(t.enrollThrough)}. Plant on a later tick, by tick ${String(t.plantThrough)}. Report within four ticks of planting.`,
      `For a field hit by the regional hail event, cover pays ${String(t.priceCents)} cents per kg below ${String(t.guaranteeKg)} kg. Count all harvested grain, including unsold inventory. The policy covers the total shortfall after a qualifying event.`,
      `Give notice by the damage bulletin deadline. Submit within ${String(t.claimTicks)} ticks of harvest. Attach the current scale ticket, bin record and verified logger file or inspection. A missing field tag requires an issuer correction.`,
      `Inspection costs ${String(t.inspectionCents)} cents and takes two ticks. An approved payment clears three ticks after filing. Deadlines include the named tick. All terms are fictional.`,
    ].join("\n\n"),
  )
  issue(
    o,
    0,
    "bench",
    "Monitor test stand",
    "Equipment cooperative",
    [
      "Compare each raw flow reading with the reference scale. Enter separate low and high gains in basis points (5000–15000). Corrected grams = round(raw grams × gain / 10000). Each test must be within 3%.",
      "| Flow | Raw g | Scale g |\n|---|---:|---:|\n| Low | 11000 | 10000 |\n| High | 18000 | 20000 |",
      "Each load runs your program left to right. read samples the flow meter. correct applies its gain. tag reads the field ID. store appends a record if the buffer has space. send flushes buffered records over the radio. The link is down for load 1 and available on load 2. Two uniquely tagged, corrected records are required. No post-harvest edits.",
      "Choose 1–4 buffer slots and up to 12 space-separated instructions. Up to four installations before the first matching cereal harvest. That harvest seals the export. Install on the same site and slot as the crop.",
    ].join("\n\n"),
  )
  return o
}

export function state(o: Office) {
  const c = o.cover
  if (!c) return "uninsured"
  if (c.closed) return c.closed
  if (c.award) return "payment pending"
  if (c.job === null) return "awaiting planting"
  if (!c.reported) return "report planting"
  if (!c.damaged) return "growing"
  if (!c.notified) return "notice required"
  return c.harvest ? "claim open" : "notice received"
}
