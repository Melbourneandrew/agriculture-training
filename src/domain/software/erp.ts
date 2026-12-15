import { assets, catalog, goods } from "../catalog.ts"
import { desk, operation, reports, siteField, table, type View } from "./contract.ts"

const order = {
  site: siteField,
  good: { label: "Product", options: goods },
  quantity: "Product units (1–1,000)",
  limit: "Limit per unit (cents)",
}
const pages = {
  desk: desk(
    "Operations",
    "Reconcile physical units, production and funded receipts. Reports reflect the current tick. Open history for past fills, expirations and rejected orders.",
  ),
  purchase: operation(
    "buy",
    "Purchase",
    "Check offers, storage location and cash. Reserve quantity × limit. Unfilled units expire at this boundary.",
    order,
  ),
  sale: operation(
    "sell",
    "Sell stock",
    "Check local stock and bids. Orders can fill partially. A filled sale creates a receivable before settlement.",
    order,
  ),
  work: operation(
    "start",
    "Work order",
    "Choose an installed asset by site and recipe. The game assigns an available slot and applies the default water requirement.",
    { site: siteField, recipe: { label: "Recipe", options: Object.keys(catalog.processes) } },
  ),
  service: operation(
    "service",
    "Maintenance",
    "Service an idle machine. Check its condition and slot in the equipment register. Use Dispatch for truck repairs.",
    {
      site: siteField,
      asset: { label: "Equipment", options: assets.filter((a) => a !== "truck") },
      slot: "Slot (0–3)",
    },
  ),
}

function stock(v: View) {
  const rows = Object.entries(v.firm.depots).flatMap(([site, d]) =>
    d.stock.map((l) => [site, l.good, l.quantity, l.remaining / 4, l.originJob ?? "—"]),
  )
  const transit = v.cargo
    .filter((s) => s.owner === v.seat)
    .flatMap((s) => s.cargo.map((l) => [s.from, s.to, s.due, l.good, l.quantity, l.remaining / 4]))
  return [
    "On hand. Remaining life is in ambient ticks.",
    table(["Site", "Good", "Units", "Life", "Job"], rows),
    "Owned in transit. Excludes goods carried for customers.",
    table(["From", "To", "Due", "Good", "Units", "Life"], transit),
  ].join("\n\n")
}
function accounts(v: View) {
  const f = v.firm
  const total = f.receipts.reduce((sum, r) => sum + r.cents, 0)
  return [
    "Amounts in cents. Every row is a separate obligation, even when two amounts and maturities match.",
    table(["Available", "Principal", "Funded but pending"], [[f.cash, f.debt, total]]),
    table(
      ["Due tick", "Cents"],
      f.receipts.map((r) => [r.due, r.cents]),
    ),
  ].join("\n\n")
}
function equipment(v: View) {
  const rows = Object.entries(v.firm.depots).flatMap(([site, d]) =>
    Object.entries(d.machines).flatMap(([asset, machines]) =>
      machines.map((m, i) => [site, asset, i, m.conditionBps, m.readyTick]),
    ),
  )
  return [
    table(["Site", "Asset", "Slot", "Condition bps", "Service release"], rows),
    "Active production",
    table(
      ["Job", "Site", "Recipe", "Slot", "Due"],
      v.jobs.map((j) => [j.id, j.site, j.recipe, j.slot, j.due]),
    ),
  ].join("\n\n")
}
function offers(v: View) {
  return [
    "Outside quotes. Quantities describe outside demand and supply. Participant orders clear at the boundary.",
    table(
      ["Site", "Product", "Bid ¢", "Buys", "Ask ¢", "Sells"],
      v.bidsAndAsks.map((q) => [q.site, q.good, q.bid, q.buys, q.ask, q.sells]),
    ),
  ].join("\n\n")
}
function trades(v: View) {
  const rows = v.events
    .filter((e) => e.kind === "fill" && e.seat === v.seat)
    .map((e) => [e.site, e.side, e.good, e.units, e.price, e.cents, e.due ?? "immediate"].map(String))
  return table(["Site", "Side", "Good", "Units", "Price ¢", "Amount ¢", "Due"], rows)
}
export const erp = reports("erp", "Farm ERP", pages, (v) => ({
  status: v.jobs.length === 1 ? "1 active job" : String(v.jobs.length) + " active jobs",
  reports: [
    { name: "offers", title: "Supplier and buyer quotes", body: offers(v) },
    { name: "fills", title: "Last clearing", body: trades(v) },
    { name: "equipment", title: "Equipment and work orders", body: equipment(v) },
    { name: "cash", title: "Treasury and receivables", body: accounts(v) },
    { name: "stock", title: "Inventory by location", body: stock(v) },
  ],
}))
