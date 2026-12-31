import { control, plotInfo, safe, title } from "../dashboard.ts"
import { icon, type Icon } from "../icons.ts"
import type { Snapshot } from "../simulation.ts"

const pageSize = 8

// Only IDs survive a search. Opening an unfiltered list reads one page, regardless of fleet size.
function matches(s: Snapshot, query: string) {
  const count = 2 + s.plots.length + s.trucks.length
  if (!query) return { count, at: (i: number) => i }
  const words = query.toLowerCase().replaceAll("#", "").split(/\s+/u)
  const ids: number[] = []
  function add(index: number, label: string) {
    const key = label.toLowerCase().replaceAll("_", " ")
    if (words.every((w) => key.includes(w))) ids.push(index)
  }
  add(0, "Mill milling blending processing")
  add(1, "Tractor planting equipment")
  s.plots.forEach((plot, i) => {
    const alias = s.name === "Riverbend Valley" && i < 4 ? plotInfo(s, i).name : ""
    add(i + 2, `Field ${String(i + 1)} ${alias} ${plot.site} ${plot.asset} ${String(plot.slot + 1)}`)
  })
  s.trucks.forEach((truck, i) => {
    const location = truck.trip ? truck.trip.from + " " + truck.trip.to : (truck.site ?? "idle")
    add(2 + s.plots.length + i, "Truck " + String(truck.id) + " " + location)
  })
  return { count: ids.length, at: (i: number) => ids[i] }
}

function row(mode: string, glyph: Icon, label: string, detail: string) {
  return `<button class="picker-row" data-do="view:${mode}">${icon(glyph, 20)}<span><b>${label}</b><small>${detail}</small></span>${icon("ChevronRight", 16)}</button>`
}

function resource(s: Snapshot, id: number) {
  if (id === 0) {
    const active = s.jobs.some((j) => j.recipe === "milling" || j.recipe === "blending")
    return row("Mill", "Mill", "Mill", active ? "Running" : "Idle")
  }
  if (id === 1) return row("Tractor", "Tractor", "Tractor", "Equipment")
  const i = id - 2
  if (i < s.plots.length) {
    const { name, glyph, crop, p } = plotInfo(s, i)
    return row("Field" + String(i), glyph, name, `Field ${String(i + 1)} · ${title(p.site)} · ${crop}`)
  }
  const index = i - s.plots.length
  const t = s.trucks[index]
  if (!t) throw new Error("Unknown truck")
  const location = t.trip ? title(t.trip.from) + " → " + title(t.trip.to) : title(t.site ?? "Idle")
  return row("Truck" + String(index), "Truck", "Truck #" + safe(t.id), location)
}

export function openPicker(s: Snapshot, dialog: HTMLDialogElement) {
  dialog.innerHTML = `<h2>Find a resource${control("close", "X", "Close")}</h2>
    <article class="picker">
      <input type="search" autofocus maxlength="80" autocomplete="off" aria-label="Find a resource" placeholder="Search by name, site or truck ID">
      <div class="picker-results"></div>
      <div class="picker-pages"><button aria-label="Previous page">Previous</button><small aria-live="polite"></small><button aria-label="Next page">Next</button></div>
    </article>`
  const input = dialog.querySelector("input")
  const results = dialog.querySelector<HTMLElement>(".picker-results")
  const [back, next] = dialog.querySelectorAll<HTMLButtonElement>(".picker-pages button")
  const status = dialog.querySelector(".picker-pages small")
  if (!input || !results || !back || !next || !status) throw new Error("Incomplete resource picker")

  let list = matches(s, "")
  let offset = 0
  const display = (from: number) => {
    offset = from
    const end = Math.min(offset + pageSize, list.count)
    let html = ""
    for (let i = offset; i < end; i++) {
      const id = list.at(i)
      if (id !== undefined) html += resource(s, id)
    }
    results.innerHTML = html || "<p>No matching resources.</p>"
    results.scrollTop = 0
    back.disabled = offset === 0
    next.disabled = end === list.count
    status.textContent = end
      ? `${String(offset + 1)}–${String(end)} of ${String(list.count)}`
      : "0 results"
  }
  back.onclick = () => {
    display(offset - pageSize)
  }
  next.onclick = () => {
    display(offset + pageSize)
  }
  input.oninput = () => {
    list = matches(s, input.value.trim().slice(0, 80))
    display(0)
  }
  input.onkeydown = (e) => {
    if (e.key !== "Enter" || e.isComposing) return
    e.preventDefault()
    results.querySelector("button")?.click()
  }
  results.onclick = (e) => {
    if (e.target instanceof Element && e.target.closest("button")) dialog.close()
  }
  display(0)
  if (!dialog.open) dialog.showModal()
  input.focus()
}
