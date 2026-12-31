import { journal } from "./journal.ts"
import { openPicker } from "./scene/picker.ts"
import { createView, supported, window3d } from "./scene/view.ts"
import type { Snapshot } from "./simulation.ts"
import { icon, type Icon } from "./icons.ts"
import { control, heading, metrics, fields, mapView, plotInfo, safe, title, money } from "./dashboard.ts"
import { operations, markets, activity, eventDetail } from "./panels.ts"
import { fieldRecord, fieldStats } from "./field-record.ts"

function get<T extends HTMLElement>(selector: string, ctor: new () => T): T {
  const el = document.querySelector(selector)
  if (!(el instanceof ctor)) throw new Error("Missing " + selector)
  return el
}
let s: Snapshot
const interval = 500
let page = "Overview",
  expanded = true
const dialog = get("dialog", HTMLDialogElement)
const main = get("main", HTMLElement)
let inspected: number | undefined
let toastTimer = 0
function toast(message: string) {
  get("[role=status]", HTMLElement).textContent = message
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    get("[role=status]", HTMLElement).textContent = ""
  }, 4500)
}
const pages: [string, Icon][] = [
  ["Overview", "LayoutDashboard"],
  ["Operations", "Tractor"],
  ["Markets", "ChartLine"],
  ["Journal", "BookOpen"],
]
function header() {
  get("header", HTMLElement).innerHTML =
    `<div class="bar"><a href="/" class="brand"><img src="/mark.svg" width="32" height="32" alt="">agriculture<span>.training</span></a><nav>${pages.map(([p, g]) => `<button data-do="page:${p}" class="${page === p ? "active" : ""}">${icon(g, 17)}${p}</button>`).join("")}</nav>
<div class="tools">${control("settings", "Settings", "Simulation information")}</div></div>`
}
let three = true,
  camera = "Valley"
let viewer: ReturnType<typeof createView> | undefined
function world() {
  if (!three || !supported(s)) {
    if (!supported(s)) expanded = false
    return mapView(s, expanded)
  }
  try {
    viewer ??= createView((name) => {
      camera = name
    })
    return window3d(s, expanded, camera)
  } catch {
    expanded = false
    three = false
    toast("3D unavailable. Showing farm map.")
    return mapView(s, expanded)
  }
}
function content() {
  if (page === "Markets") return markets(s)
  if (page === "Operations") return operations(s)
  if (page === "Journal") return journal.open(s)
  return metrics(s) + '<div class="overview">' + world() + fields(s) + "</div>" + activity(s)
}
function render() {
  const key = document.activeElement?.getAttribute("data-do")
  journal.close()
  header()
  main.innerHTML = heading(s) + content()
  if (key && !dialog.open)
    document.querySelector<HTMLElement>(`[data-do="${CSS.escape(key)}"]`)?.focus({ preventScroll: true })
  viewer?.mount(s, camera, interval)
  position()
}
let connected = false
function reconnecting() {
  const waiting = main.querySelector(".link-state")
  if (waiting) {
    if (!waiting.hasAttribute("data-offline")) {
      waiting.setAttribute("data-offline", "true")
      waiting.textContent = "Connection delayed · Retrying…"
    }
  } else {
    toast("Waiting for Riverbend · Reconnecting…")
    get("[role=status]", HTMLElement).setAttribute("data-offline", "true")
  }
}
async function follow() {
  let delay = interval
  try {
    if (document.hidden) return
    const response = await fetch("/api/observer", {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    })
    if (!response.ok) throw new Error("Observer unavailable")
    const next = (await response.json()) as Snapshot
    if (!Number.isSafeInteger(next.tick) || !Array.isArray(next.plots))
      throw new Error("Invalid observation")
    if (!connected || next.version !== s.version) {
      dialog.close()
      inspected = undefined
      s = next
      render()
      connected = true
    } else if (next.tick > s.tick) update(next)
    const status = get("[role=status]", HTMLElement)
    if (status.hasAttribute("data-offline")) status.textContent = ""
    status.removeAttribute("data-offline")
  } catch {
    delay = 3000
    reconnecting()
  } finally {
    window.setTimeout(() => {
      void follow()
    }, delay)
  }
}
function unchangedMap(a: Snapshot, b: Snapshot) {
  if (a.trucks.some((t) => t.trip) || b.trucks.some((t) => t.trip)) return false
  return (
    a.plots.length === b.plots.length &&
    b.plots.every((_, i) => {
      const old = plotInfo(a, i),
        next = plotInfo(b, i)
      return old.crop === next.crop && old.status === next.status
    })
  )
}
function update(next: Snapshot) {
  const previous = s
  s = next
  if (dialog.open && inspected !== undefined) refreshPlot(inspected, previous)
  if (page === "Journal") {
    get(".heading", HTMLElement).outerHTML = heading(s)
    journal.notify()
    return
  }
  const mapTick = document.querySelector(".vector.expanded .identity span")
  if (mapTick && unchangedMap(previous, next)) {
    mapTick.textContent = "Tick " + String(s.tick)
    return
  }
  const tick = document.querySelector(".world.expanded .identity span")
  if (tick && viewer && supported(s)) {
    tick.textContent = "Tick " + String(s.tick)
    viewer.advance(s, interval)
  } else render()
}
function show(label: string, body: string) {
  inspected = undefined
  dialog.innerHTML = `<h2>${label}${control("close", "X", "Close")}</h2><article>${body}</article>`
  if (!dialog.open) dialog.showModal()
}
function settings() {
  show(
    "Simulation information",
    `<p>Riverbend runs on Cloudflare. Everyone sees the same public farm. One tick advances six simulated hours. The map is schematic.</p><p>${safe(s.version)} · Observed at tick ${String(s.tick)}</p>
 <button data-do="export">${icon("Download")}Download public snapshot</button>`,
  )
}
function download() {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: "application/json" }))
  a.download = "valley-" + String(s.tick) + ".json"
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(a.href)
  }, 2000)
}
function record(i: number) {
  return fieldRecord(s, i, s.receipts[i] ?? [], supported(s))
}
function plot(i: number) {
  show(plotInfo(s, i).name, record(i))
  inspected = i
}
function refreshPlot(i: number, previous: Snapshot) {
  if (JSON.stringify(previous.receipts[i]) === JSON.stringify(s.receipts[i])) {
    get(".field-stats", HTMLElement).innerHTML = fieldStats(s, i)
    return
  }
  const article = get("dialog article", HTMLElement)
  const opened = new Set(
    Array.from(article.querySelectorAll<HTMLElement>("details[open]"), (d) => d.dataset["receipt"]),
  )
  article.innerHTML = record(i)
  for (const d of article.querySelectorAll("details")) d.open = opened.has(d.dataset["receipt"])
}
function metric(key: string) {
  const summary: Record<string, string> = {
    cash: "Available cash after cleared payments. Outstanding debt totals " + money(s.firm.debt) + ".",
    revenue: "Gross sales since tick zero, including fills awaiting settlement.",
    water:
      "Shared basin storage in simulated water units. Rain adds water and production draws it down.",
    inventory: "Stock across all depots in product units, excluding shipments in transit.",
  }
  const rows = s.history
    .slice(-32)
    .reverse()
    .map(
      (h) =>
        `<tr><td>${String(h.tick)}</td><td>${money(h.cash)}</td><td>${money(h.revenue)}</td><td>${String(h.inventory)}</td><td>${String(h.water)}</td></tr>`,
    )
    .join("")
  show(
    title(key),
    `<p>${safe(summary[key] ?? "")}</p><div class="scroll"><table><tr><th>Tick</th><th>Cash</th><th>Sales</th><th>Stock</th><th>Water</th></tr>${rows}</table></div>`,
  )
}
function attempt(fn: () => void) {
  try {
    fn()
  } catch (e) {
    show(
      "Could not complete request",
      "<p>" + safe(e instanceof Error ? e.message.slice(0, 320) : "Invalid request") + "</p>",
    )
  }
}
const commands: Record<string, (i: number, v: string) => void> = {
  page: (_, v) => {
    page = v
    render()
    window.scrollTo(0, 0)
  },
  settings,
  plot,
  metric: (_, v) => {
    metric(v)
  },
  event: (i) => {
    show("Event details", eventDetail(s.log[i]))
  },
  entry: (i) => {
    show("Event details", eventDetail(journal.entry(i)))
  },
  filter: (i) => {
    journal.filter(i)
  },
  older: () => {
    journal.more()
  },
  latest: () => {
    render()
    window.scrollTo(0, 0)
  },
  export: download,
  close: () => {
    dialog.close()
  },
  field: (i) => {
    dialog.close()
    three = true
    viewer?.tour.hold()
    camera = "Field" + String(i)
    render()
    viewer?.focus(camera)
    document.querySelector(".map")?.scrollIntoView({ block: "nearest" })
  },
  dimension: () => {
    three = !three
    render()
  },
  view: (_, value) => {
    viewer?.select(value)
  },
  hold: () => {
    viewer?.tour.toggle()
  },
  next: () => {
    viewer?.tour.next()
  },
  find: () => {
    inspected = undefined
    openPicker(s, dialog)
  },
  expand: () => {
    expanded = !expanded
    render()
  },
  in: () => {
    zoom(0.35)
  },
  out: () => {
    zoom(-0.35)
  },
  center: () => {
    resetZoom()
    viewer?.focus(camera)
  },
}
let scale = 1,
  x = 0,
  y = 0
function position() {
  const terrain = document.querySelector<HTMLElement>(".terrain")
  if (!terrain) return
  const dx = (terrain.offsetWidth * (scale - 1)) / 2,
    dy = (terrain.offsetHeight * (scale - 1)) / 2
  x = Math.min(dx, Math.max(-dx, x))
  y = Math.min(dy, Math.max(-dy, y))
  terrain.style.transform = `translate(${String(x)}px,${String(y)}px) scale(${String(scale)})`
  terrain.style.setProperty("--inverse", String(1 / scale))
}
function zoom(delta: number) {
  viewer?.tour.hold()
  if (three) viewer?.zoom(delta > 0 ? 0.78 : 1.28)
  scale = Math.max(1, Math.min(3, scale + delta))
  position()
}
function resetZoom() {
  scale = 1
  x = y = 0
  position()
}
let drag: { x: number; y: number } | undefined,
  moved = false
document.addEventListener("pointerdown", (e) => {
  moved = false
  if (scale > 1 && e.target instanceof Element && e.target.closest(".terrain"))
    drag = { x: e.clientX - x, y: e.clientY - y }
})
document.addEventListener("pointermove", (e) => {
  if (!drag) return
  if (Math.abs(e.clientX - drag.x - x) + Math.abs(e.clientY - drag.y - y) > 4) moved = true
  if (moved) {
    x = e.clientX - drag.x
    y = e.clientY - drag.y
    position()
  }
})
for (const name of ["pointerup", "pointercancel"])
  document.addEventListener(name, () => {
    drag = undefined
  })
document.addEventListener("click", (e) => {
  if (moved || !(e.target instanceof Element)) return
  const [cmd, v = ""] = e.target.closest<HTMLElement>("[data-do]")?.dataset["do"]?.split(":") ?? []
  if (cmd) attempt(() => commands[cmd]?.(Number(v), v))
})
window.addEventListener("resize", position)
window.addEventListener("keydown", (e) => {
  if (connected && e.key === "Escape" && expanded && !dialog.open) {
    expanded = false
    render()
  }
})
void follow()
