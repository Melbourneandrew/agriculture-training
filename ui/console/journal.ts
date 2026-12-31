import { icon } from "./icons.ts"
import { eventRow } from "./panels.ts"
import type { Snapshot } from "./simulation.ts"

type Entry = Snapshot["log"][number]
type Page = { entries: Entry[]; before: number; truncated: boolean; version: string }
const filters = ["Highlights", "Operations", "Markets", "Weather", "All"]
const markets = new Set(["indices", "fill", "settlement", "marginCall", "default", "trade"])
const climate = new Set(["weather", "waterCut", "outage", "hail"])
function matches(e: Entry, index: number) {
  switch (index) {
    case 1:
      return !markets.has(e.kind) && !climate.has(e.kind)
    case 2:
      return markets.has(e.kind)
    case 3:
      return climate.has(e.kind)
    case 4:
      return true
    default:
      if (e.kind === "weather")
        return Boolean(e["heat"] || e["outage"] || e["episode"] || e["roadDelay"])
      return !["indices", "executed", "cooling", "drive", "interest", "maintenance"].includes(e.kind)
  }
}

let selected = 0
let initial: Snapshot
let entries: Entry[] = []
let pending: Entry[] = []
let before = 0
let truncated = false
let observer: IntersectionObserver | undefined
let request: AbortController | undefined
let busy = false

function close() {
  observer?.disconnect()
  request?.abort()
  request = undefined
  entries = []
  pending = []
}
function open(s: Snapshot) {
  initial = s
  queueMicrotask(() => {
    filter(selected)
  })
  return `<section class="box journal"><h2>${icon("BookOpen", 20)}Journal<button data-do="latest" hidden></button></h2>
 <div class="journal-filters" role="group" aria-label="Event category">${filters.map((name, i) => `<button data-do="filter:${String(i)}">${name}</button>`).join("")}</div>
 <div class="records"></div><button class="link older" data-do="older">Load older events</button></section>`
}
function notify() {
  const latest = document.querySelector<HTMLButtonElement>(".journal h2 button")
  if (!latest) return
  latest.hidden = false
  latest.textContent = "Show latest ↑"
}
function filter(index: number) {
  const root = document.querySelector(".journal")
  if (!root) return
  close()
  selected = index
  busy = false
  truncated = false
  root.querySelectorAll(".journal-filters button").forEach((b, i) => {
    b.setAttribute("aria-pressed", String(i === selected))
  })
  root.querySelector(".records")?.replaceChildren()
  // The oldest tick in the snapshot may be partial. Fetch it whole via the cursor.
  before = Math.min(initial.tick, (initial.log[0]?.tick ?? initial.tick - 1) + 1)
  pending = initial.log.filter((e) => e.tick >= before && matches(e, index)).reverse()
  observer = new IntersectionObserver(
    ([item]) => {
      if (item?.isIntersecting) more()
    },
    { rootMargin: "280px" },
  )
  more()
}
async function older(signal: AbortSignal) {
  const result = await fetch("/api/journal?before=" + String(before), {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!result.ok) throw new Error("Journal unavailable")
  const page = (await result.json()) as Page
  if (signal.aborted) return
  if (page.version !== initial.version || page.before >= before) throw new Error("Timeline changed")
  pending.push(...page.entries.filter((e) => matches(e, selected)))
  before = page.before
  truncated = page.truncated
}
async function append(button: HTMLButtonElement, signal: AbortSignal) {
  try {
    // Empty categories must never scan the entire archive in one wake.
    for (let i = 0; i < 3 && pending.length < 24 && before > 0; i++) {
      await older(signal)
      if (signal.aborted) return
    }
    displayPage(button)
  } catch {
    if (signal.aborted) return
    button.disabled = false
    button.textContent = "Couldn’t load events · Retry"
  } finally {
    if (!signal.aborted) busy = false
  }
}
function displayPage(button: HTMLButtonElement) {
  const batch = pending.splice(0, 24)
  const html = batch.map((e) => eventRow(e, entries.push(e) - 1, "entry")).join("")
  document.querySelector(".records")?.insertAdjacentHTML("beforeend", html)
  const end = !before && !pending.length
  button.disabled = end
  button.textContent = end ? endLabel() : "Load older events"
  if (!end && batch.length) observer?.observe(button)
  if (!end && !batch.length) button.textContent = "No matches in this range · Search older events"
}
function endLabel() {
  if (!entries.length) return "No matching events in retained history"
  return truncated ? "Start of retained history" : "Start of simulation"
}
function more() {
  const button = document.querySelector<HTMLButtonElement>(".older")
  if (busy || !button) return
  busy = true
  observer?.disconnect()
  button.disabled = true
  button.textContent = "Loading…"
  request = new AbortController()
  void append(button, request.signal)
}
export const journal = { open, close, filter, more, notify, entry: (i: number) => entries[i] }
