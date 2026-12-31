// Reviewed by humans on main. A public post may select a key, never a path or prompt.
export const work = [
  {
    key: "water-cut",
    path: "ui/console/panels.ts",
    title: "Show the amount removed by a water cut in the Journal",
    task: 'In operationsEntry, show a waterCut event as Water cut with the number of units removed from e["removed"]. Use an existing icon and safe formatting. Keep complexity <=10 and lines <=100 characters.',
    marker: 'case "waterCut":',
  },
  {
    key: "claim-alert",
    path: "ui/console/panels.ts",
    title: "Describe cold storage alerts in event details",
    task: "Describe monitorAlert in the Journal with the site and an outage or temperature reading. peakDeciC is number or null, outage is boolean. Never coerce null to zero, escape dynamic text. Keep complexity <=10 per function.",
    marker: 'case "monitorAlert":',
  },
  {
    key: "journal-count",
    path: "ui/console/journal.ts",
    title: "Show the number of Journal records loaded for the selected filter",
    task: "Add a small visible count of loaded rows by the Journal title. Reset for each filter, update on page append, label as loaded, keep the latest button and scroll stable. No new styles or dependencies.",
    marker: "records loaded",
  },
  {
    key: "backup-expiry",
    path: "src/domain/incident.ts",
    title: "Report remaining emergency cooling time to the covered firm",
    task: "Expose backupTicksRemaining on the private incidentView projection only. Use the existing exclusive backupUntil and current world tick. Clamp at zero. No change to transitions, receipts, or access rules.",
    marker: "backupTicksRemaining",
  },
  {
    key: "monitor-expiry",
    path: "src/domain/incident.ts",
    title: "Expose remaining monitoring time on the insured seat",
    task: "Expose monitorTicksRemaining on the private incidentView projection only. Use the existing exclusive monitorUntil and world tick. Clamp at zero. Leave all simulation state unchanged.",
    marker: "monitorTicksRemaining",
  },
]
export type WorkItem = (typeof work)[number]
