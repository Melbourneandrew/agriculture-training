import { openPicker } from "./scene/picker.ts"
import { createView, supported, window3d } from "./scene/view.ts"
import { createSimulation, type Snapshot } from "./simulation.ts"
import { icon, type Icon } from "./icons.ts"
import { control, heading, metrics, fields, mapView, plotInfo, safe, title, money } from "./dashboard.ts"
import { operations, markets, activity, eventDetail } from "./panels.ts"
import type { Action } from "../../src/engine.ts"

function get<T extends HTMLElement>(selector: string, ctor: new () => T): T {
  const el = document.querySelector(selector)
  if (!(el instanceof ctor)) throw new Error("Missing " + selector)
  return el
}
const sim = createSimulation()
let s = sim.snapshot()
const interval = 500
let preview = false
let running = false,
  speed = 1,
  page = "Overview",
  layers = true,
  expanded = true
const dialog = get("dialog", HTMLDialogElement)
const main = get("main", HTMLElement)
const file = get('input[type="file"]', HTMLInputElement)
const storage = "riverbend.v1"
let timer = 0,
  toastTimer = 0
function toast(message: string) {
  get("[role=status]", HTMLElement).textContent = message
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    get("[role=status]", HTMLElement).textContent = ""
  }, 4500)
}
function restore() {
  try {
    const data = localStorage.getItem(storage)
    if (data) s = sim.importLog(data)
    else preview = !matchMedia("(prefers-reduced-motion: reduce)").matches
  } catch {
    toast("Could not restore the saved simulation. Opened a fresh valley.")
  }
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
<div class="tools"><div class="transport">${control("run", running ? "Pause" : "Play", running ? "Pause simulation" : "Run simulation")}${control("step", "StepForward", "Advance one tick")}<button title="Cycle simulation speed" data-do="speed">${String(speed)}×</button></div>${control("settings", "Settings", "Simulation settings")}</div></div>`
}
let three = true,
  camera = "Valley"
let viewer: ReturnType<typeof createView> | undefined
function world() {
  if (!three || !supported(s)) {
    if (!supported(s)) expanded = false
    return mapView(s, layers, expanded)
  }
  try {
    viewer ??= createView((name) => {
      camera = name
    })
    return window3d(s, layers, expanded, camera, speed)
  } catch {
    expanded = false
    three = false
    toast("3D unavailable. Showing farm map.")
    return mapView(s, layers, expanded)
  }
}
function content() {
  if (page === "Markets") return markets(s)
  if (page === "Operations") return operations(s)
  if (page === "Journal") return activity(s, true)
  return metrics(s) + '<div class="overview">' + world() + fields(s) + "</div>" + activity(s, false)
}
function render() {
  const key = document.activeElement?.getAttribute("data-do")
  header()
  main.innerHTML = heading(s) + content()
  if (key && !dialog.open)
    document.querySelector<HTMLElement>(`[data-do="${CSS.escape(key)}"]`)?.focus({ preventScroll: true })
  viewer?.mount(s, camera, running ? interval / speed : 650, running)
  position()
}
function clock(on: boolean) {
  if (!on) viewer?.settle()
  running = on
  clearInterval(timer)
  if (on)
    timer = window.setInterval(() => {
      attempt(() => {
        if (!document.hidden && !dialog.open) update(sim.step())
      })
    }, interval / speed)
  if (expanded) render()
  else header()
}
function update(next: Snapshot) {
  s = next
  if (!preview) persist()
  const tick = document.querySelector(".world.expanded .identity span")
  if (running && tick && viewer && supported(s)) {
    tick.textContent = "Tick " + String(s.tick)
    viewer.advance(s, interval / speed)
  } else render()
}
function persist() {
  try {
    localStorage.setItem(storage, sim.exportLog())
  } catch {
    toast("Storage unavailable. Export your run before leaving.")
  }
}
function show(label: string, body: string) {
  preview = false
  clock(false)
  dialog.innerHTML = `<h2>${label}${control("close", "X", "Close")}</h2><article>${body}</article>`
  if (!dialog.open) dialog.showModal()
}
function details(o: unknown) {
  return "<pre>" + safe(JSON.stringify(o, null, 2)) + "</pre>"
}
function settings() {
  show(
    "Simulation settings",
    `<p>This sandbox runs in this browser and saves locally. One tick advances six simulated hours. The map is illustrative. Logs contain the full simulation, including hidden state.</p><p>Seed ${String(s.seed)} · ${safe(s.version)} · Tick ${String(s.tick)} / 4096</p>
 <button data-do="export">${icon("Download")}Export action log</button>
 <button data-do="import">${icon("Upload")}Import and replace run</button>
 <button data-do="reset">${icon("RotateCcw")}Reset valley</button>`,
  )
}
function download() {
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([sim.exportLog()], { type: "application/json" }))
  a.download = "valley-" + String(s.tick) + ".json"
  a.click()
  setTimeout(() => {
    URL.revokeObjectURL(a.href)
  }, 2000)
}
function plant(i: number) {
  const { p } = plotInfo(s, i)
  if (p.orchard)
    return p.orchard.biologicallyReady
      ? `<button data-do="picking:${String(i)}">Start fruit harvest</button>`
      : ""
  return `<button data-do="cereal:${String(i)}">Plant cereal</button><button data-do="pulse:${String(i)}">Plant pulses</button>`
}
function start(i: number, recipe: "picking" | "cereal" | "pulse") {
  const { p } = plotInfo(s, i)
  act({ type: "start", recipe, site: p.site, slot: p.slot })
}
function plot(i: number) {
  const { name, crop, status, p, job } = plotInfo(s, i)
  show(
    name,
    `<p>${title(p.site)} · ${crop} · ${status}</p><p>${String(p.harvests)} harvests${job ? " · Due at tick " + String(job.due) : ""}</p>
 ${p.sample ? details(p.sample) : "<p>No soil sample recorded.</p>"}
 ${supported(s) ? `<button data-do="field:${String(i)}">View field in 3D</button>` : ""}
 <button data-do="soil:${String(i)}">Sample soil</button>
 ${job ? `<button data-do="water:${String(i)}">Irrigate with 3 units</button>` : plant(i)}
 <p>Each action advances one tick.</p>`,
  )
}
function actions() {
  show(
    "New action",
    `<p>Choose an instruction for tick ${String(s.tick)}. Execution advances the world one tick.</p>${s.actions.map((a, i) => `<button data-do="prepare:${String(i)}">${safe(a.label)}${icon("ChevronRight", 16)}</button>`).join("")}`,
  )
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
function trade(i: number) {
  const q = s.bidsAndAsks[i]
  if (!q) return
  show(
    title(q.good) + " · " + title(q.site),
    `<p>One-tick limit order. Unfilled units expire. The world will advance by one tick.</p><label>Units <input type="number" min="1" step="1" value="1" required></label><button data-do="buy:${String(i)}">Buy at most ${money(q.ask)} per unit</button><button data-do="sell:${String(i)}">Sell at least ${money(q.bid)} per unit</button>`,
  )
}
function order(i: number, type: "buy" | "sell") {
  const q = s.bidsAndAsks[i]
  const input = get("dialog input", HTMLInputElement)
  if (!q || !input.reportValidity()) return
  act({
    type,
    good: q.good,
    site: q.site,
    quantity: input.valueAsNumber,
    limit: type === "buy" ? q.ask : q.bid,
  })
}
function act(a?: Action) {
  if (!a) return
  update(sim.act(a))
  const reject = s.events.find((e) => e.kind === "rejected")
  const fill = s.events.find((e) => e.kind === "fill")
  if (reject) {
    show("Action rejected", details(reject))
    return
  }
  dialog.close()
  if (fill) toast("Order filled · " + String(fill["units"]) + " units")
  else
    toast(
      a.type === "buy" || a.type === "sell"
        ? "Order expired without a fill"
        : "Action recorded · Tick " + String(s.tick),
    )
}
function replace(next: Snapshot) {
  dialog.close()
  page = "Overview"
  expanded = false
  resetZoom()
  update(next)
  window.scrollTo(0, 0)
}
function attempt(fn: () => void) {
  try {
    fn()
  } catch (e) {
    clock(false)
    show(
      "Could not complete request",
      "<p>" + safe(e instanceof Error ? e.message.slice(0, 320) : "Invalid request") + "</p>",
    )
  }
}
const commands: Record<string, (i: number, v: string) => void> = {
  run: () => {
    preview = false
    clock(!running)
    if (running) update(sim.step())
  },
  speed: () => {
    speed = speed === 4 ? 1 : speed * 2
    clock(running)
  },
  step: () => {
    clock(false)
    update(sim.step())
  },
  page: (_, v) => {
    page = v
    render()
    window.scrollTo(0, 0)
  },
  settings,
  actions,
  plot,
  trade,
  metric: (_, v) => {
    metric(v)
  },
  event: (i) => {
    show("Event details", eventDetail(s, i))
  },
  rewind: (i) => {
    replace(sim.importLog(sim.exportLog(), { tick: i }))
  },
  picking: (i) => {
    start(i, "picking")
  },
  cereal: (i) => {
    start(i, "cereal")
  },
  pulse: (i) => {
    start(i, "pulse")
  },
  soil: (i) => {
    const { p } = plotInfo(s, i)
    act({ type: "sample_soil", asset: p.asset, site: p.site, slot: p.slot })
  },
  water: (i) => {
    const j = plotInfo(s, i).job
    if (j) act({ type: "irrigate", job: j.id, quantity: 3 })
  },
  buy: (i) => {
    order(i, "buy")
  },
  sell: (i) => {
    order(i, "sell")
  },
  prepare: (i) => {
    const a = s.actions[i]
    if (a)
      show(
        safe(a.label),
        details(a.action) +
          `<button class="primary" data-do="act:${String(i)}">Execute and advance</button>`,
      )
  },
  act: (i) => {
    act(s.actions[i]?.action)
  },
  export: download,
  import: () => {
    file.click()
  },
  close: () => {
    dialog.close()
  },
  reset: () => {
    show(
      "Reset valley?",
      '<p>Your current run will be replaced by the starting scenario at tick 24.</p><button data-do="confirm">Reset simulation</button>',
    )
  },
  confirm: () => {
    replace(sim.reset())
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
    stopPreview()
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
    openPicker(s, dialog)
  },
  layers: () => {
    layers = !layers
    render()
  },
  expand: () => {
    stopPreview()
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
  if (e.key === "Escape" && expanded && !dialog.open) {
    stopPreview()
    expanded = false
    render()
  }
})
file.onchange = () => {
  const f = file.files?.[0]
  file.value = ""
  if (!f) return
  if (f.size > 4194304) {
    show("File too large", "Choose a log up to 4 MiB.")
    return
  }
  void f
    .text()
    .then((data) => {
      attempt(() => {
        replace(sim.importLog(data))
      })
    })
    .catch(() => {
      toast("Could not read file")
    })
}
function stopPreview() {
  if (!preview) return
  preview = false
  clock(false)
}
function boot() {
  restore()
  render()
  if (preview && expanded) clock(true)
  else preview = false
}
boot()
