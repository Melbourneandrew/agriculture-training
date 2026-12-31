import type { Setup } from "../setup.ts"
import { desk, operation, reports, table, type Application, type View } from "./contract.ts"

type Incident = NonNullable<View["incident"]>
type Report = Parameters<typeof reports>[3]

function incidentApp(
  id: string,
  title: string,
  pages: Application["pages"],
  read: (incident: Incident, view: View) => ReturnType<Report>,
) {
  const app = reports(id, title, pages, (view) => {
    if (!view.incident) return { status: "Unavailable", reports: [] }
    return read(view.incident, view)
  })
  return {
    ...app,
    available(setup: Setup, seat?: number) {
      const chain = setup.commerce?.coldChain
      return !!chain?.incident && (seat === undefined || chain.cover?.seat === seat)
    },
  }
}

function term(tick: number, until: number) {
  return until > tick ? "Active through tick " + String(until - 1) : "Inactive"
}

function readings(i: Incident, view: View) {
  const { terms, thresholdDeciC, monitorUntil } = i
  const status = term(view.tick, monitorUntil)
  const trigger =
    monitorUntil <= view.tick || thresholdDeciC === undefined
      ? "Unarmed"
      : String(thresholdDeciC / 10) + " °C or grid outage"
  const body = [
    table(["Depot", "Product", "Subscription", "Alert"], [[i.site, i.good, status, trigger]]),
    table(["Fee (¢)", "Duration (ticks)"], [[terms.subscriptionCents, terms.subscriptionTicks]]),
    "Up to 32 monitored readings. Missing temperatures are unknown. An alert during the loss interval supplies evidence.",
    table(
      ["Tick", "Grid", "Peak (°C)", "Alert"],
      i.readings.map((r) => [
        r.tick,
        r.outage ? "Outage" : "Online",
        r.peakDeciC === null ? "—" : r.peakDeciC / 10,
        r.alert ? "Yes" : "No",
      ]),
    ),
  ].join("\n\n")
  return { status, reports: [{ name: "readings", title: "Monitor plan and readings", body }] }
}

const monitoring = incidentApp(
  "monitoring",
  "Monitoring",
  {
    desk: desk(
      "Cold storage",
      "Check the plan and readings. A subscription records measurements. Arm the monitor for alerts and loss evidence.",
    ),
    subscribe: operation(
      "subscribe_monitor",
      "Subscribe",
      "Review the fee and duration in the monitor plan. The subscription starts immediately. Set an alert each time you subscribe.",
      { maxCents: "Maximum subscription fee (cents)" },
    ),
    arm: operation(
      "arm_monitor",
      "Set alert",
      "Requires an active subscription. Enter tenths of a degree Celsius. For example, 65 means 6.5 °C. An outage also triggers the alarm.",
      { thresholdDeciC: "Temperature threshold (tenths of °C)" },
    ),
  },
  readings,
)

const response = incidentApp(
  "response",
  "Emergency response",
  {
    desk: desk(
      "Emergency cooling",
      "Check rental capacity and compare freight offers in Dispatch. A rental cannot recover stock already lost.",
    ),
    backup: operation(
      "rent_backup",
      "Rent backup cooling",
      "Review the offer before booking. The rental starts immediately. Independent backup cooling runs during outages only.",
      { maxCents: "Maximum rental fee (cents)" },
    ),
  },
  (i, view) => {
    const { terms, backupUntil } = i
    const status = term(view.tick, backupUntil)
    const body = [
      table(["Depot", "Product", "Rental"], [[i.site, i.good, status]]),
      table(
        ["Fee (¢)", "Duration (ticks)", "Capacity (units)"],
        [[terms.backupCents, terms.backupTicks, terms.backupUnits]],
      ),
      "Review inventory in Farm ERP. Confirm a booked rental here after the tick advances.",
    ].join("\n\n")
    return { status, reports: [{ name: "rental", title: "Backup cooling offer and rental", body }] }
  },
)

function caseFile(i: Incident, view: View) {
  const { loss, terms } = i
  const cover = view.coldCover
  const sections = [
    table(
      ["Depot", "Product", "Inspection (¢)", "Claim window (ticks)"],
      [[i.site, i.good, terms.inspectionCents, terms.claimTicks]],
    ),
  ]
  if (cover)
    sections.push(
      table(
        ["Per unit (¢)", "Deductible (¢)", "Limit (¢)", "Settlement (ticks)"],
        [[cover.unitCents, cover.deductibleCents, cover.limitCents, cover.settlementTicks]],
      ),
    )
  if (loss)
    sections.push(
      table(
        ["Loss ID", "Frame", "Units", "Last filing tick"],
        [[loss.lossId, loss.frame, loss.lostUnits, loss.deadline]],
      ),
      table(["Case", "Evidence ID"], [[loss.status, loss.evidenceId ?? "Missing"]]),
    )
  if (cover && "cents" in cover)
    sections.push(table(["Award (¢)", "Due tick", "Payment"], [[cover.cents, cover.due, cover.status]]))
  const status = loss?.status ?? "No loss on record"
  return {
    status,
    reports: [{ name: "case", title: "Policy and claim file", body: sections.join("\n\n") }],
  }
}

const claims = incidentApp(
  "claims",
  "Stock claims",
  {
    desk: desk(
      "Inventory loss",
      "Only the first eligible loss is covered. Read the claim file for terms, evidence and the filing deadline. A receivable remains unavailable until settlement.",
    ),
    inspect: operation(
      "inspect_loss",
      "Request inspection",
      "If the claim file lacks an evidence ID, check the fee and remaining filing window before ordering an inspection.",
      { maxCents: "Maximum inspection fee (cents)" },
    ),
    file: operation(
      "file_loss",
      "File claim",
      "Copy both IDs and the affected quantity from the claim file. Check for a rejection after the tick advances and correct errors by the last filing tick.",
      {
        lossId: { label: "Loss ID" },
        evidenceId: { label: "Evidence ID" },
        units: "Lost units",
      },
    ),
  },
  caseFile,
)

export const incidentApps = [monitoring, response, claims]
