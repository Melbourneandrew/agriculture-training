import { control, plotInfo, safe, title } from "../dashboard.ts"
import { icon, type Icon } from "../icons.ts"
import type { Snapshot } from "../simulation.ts"

const rowHeight = 66
const overscan = 2

// Only IDs survive a search. Opening an unfiltered list reads the visible window, regardless of fleet size.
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
  return `<button class="picker-row" role="option" tabindex="-1" data-do="view:${mode}">${icon(glyph, 20)}<span><b>${label}</b><small>${detail}</small></span>${icon("ChevronRight", 16)}</button>`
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

function windowedList(s: Snapshot, input: HTMLInputElement, results: HTMLElement, track: HTMLElement) {
  let list = matches(s, "")
  let active = 0,
    first = -1,
    last = -1

  function paint() {
    const top = Math.floor(results.scrollTop / rowHeight)
    const bottom = Math.ceil((results.scrollTop + results.clientHeight) / rowHeight)
    const start = Math.max(0, top - overscan)
    const end = Math.min(list.count, bottom + overscan)
    if (start === first && end === last) return
    first = start
    last = end
    let html = ""
    for (let i = start; i < end; i++) {
      const id = list.at(i)
      if (id !== undefined) html += resource(s, id)
    }
    track.style.paddingTop = String(start * rowHeight) + "px"
    track.innerHTML = html
    track.querySelectorAll("button").forEach((button, i) => {
      button.id = "resource-" + String(start + i)
      button.setAttribute("aria-posinset", String(start + i + 1))
      button.setAttribute("aria-setsize", String(list.count))
    })
    if (active < top || active >= bottom) active = top
    highlight()
  }
  function highlight() {
    const name = "resource-" + String(active)
    for (const button of track.querySelectorAll("button"))
      button.setAttribute("aria-selected", String(button.id === name))
    if (list.count) input.setAttribute("aria-activedescendant", name)
    else input.removeAttribute("aria-activedescendant")
  }

  function move(index: number) {
    active = Math.min(list.count - 1, Math.max(0, index))
    const y = active * rowHeight
    if (y < results.scrollTop) results.scrollTop = y
    else if (y + rowHeight > results.scrollTop + results.clientHeight)
      results.scrollTop = y + rowHeight - results.clientHeight
    paint()
    highlight()
  }
  input.onkeydown = (e) => {
    if (e.isComposing || !list.count) return
    if (e.key === "Enter") {
      e.preventDefault()
      track.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.click()
      return
    }
    const step = Math.max(1, Math.floor(results.clientHeight / rowHeight))
    const positions: Record<string, number> = {
      ArrowDown: active + 1,
      ArrowUp: active - 1,
      PageDown: active + step,
      PageUp: active - step,
    }
    if (!input.value || e.ctrlKey || e.metaKey) {
      positions["Home"] = 0
      positions["End"] = list.count - 1
    }
    const to = positions[e.key]
    if (typeof to === "number") {
      e.preventDefault()
      move(to)
    }
  }
  results.onscroll = paint
  return {
    paint,
    reset() {
      list = matches(s, input.value.trim().slice(0, 80))
      active = 0
      first = -1
      results.scrollTop = 0
      track.style.height = String(list.count * rowHeight) + "px"
      paint()
      return list.count
    },
  }
}

export function openPicker(s: Snapshot, dialog: HTMLDialogElement) {
  dialog.innerHTML = `<h2>Find a resource${control("close", "X", "Close")}</h2>
    <article class="picker">
      <input type="search" autofocus maxlength="80" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="resource-list" aria-autocomplete="list" aria-label="Find a resource" placeholder="Search by name, site or truck ID">
      <div class="picker-results" role="listbox" id="resource-list" tabindex="-1" aria-label="Resources"><div class="picker-track"></div></div>
      <small aria-live="polite" class="picker-count"></small>
    </article>`
  const input = dialog.querySelector("input")
  const results = dialog.querySelector<HTMLElement>(".picker-results")
  const track = dialog.querySelector<HTMLElement>(".picker-track")
  const status = dialog.querySelector(".picker-count")
  if (!input || !results || !track || !status) throw new Error("Incomplete resource picker")
  track.style.setProperty("--row-height", String(rowHeight) + "px")
  const list = windowedList(s, input, results, track)
  const search = () => {
    const count = list.reset()
    status.textContent = count
      ? count.toLocaleString("en-US") + (count === 1 ? " resource" : " resources")
      : "No matching resources."
  }
  input.oninput = search
  results.onclick = (e) => {
    if (e.target instanceof Element && e.target.closest("button")) dialog.close()
  }
  if (!dialog.open) dialog.showModal()
  search()
  const observer = new ResizeObserver(list.paint)
  observer.observe(results)
  dialog.addEventListener(
    "close",
    () => {
      observer.disconnect()
    },
    { once: true },
  )
  input.focus()
}
