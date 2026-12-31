import type { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { icon } from "../icons.ts"

const shots = ["Valley", "Tractor", "Mill", "Truck", "Field0", "Field3"]
const seconds = 15

export function overlay(tick: number) {
  return `<div class="identity"><img src="/mark.svg" alt="" width="25" height="25"><strong>agriculture.training</strong> <span>Tick ${String(tick)}</span><button data-do="expand">${icon("LayoutDashboard", 16)}Console</button></div>`
}
export function directorBar() {
  return `<div class="director"><button data-do="hold" title="Toggle automatic camera tour"><b>Auto</b><span></span></button><button data-do="next" aria-label="Next camera" title="Next camera">${icon("ArrowRight", 16)}</button></div>`
}

export function director(controls: OrbitControls, select: (name: string) => void) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)")
  let auto = !reduce.matches,
    enabled = false,
    elapsed = 0,
    last = 0,
    mode = "Valley"
  let panel: HTMLElement | null = null,
    display = "-"
  function paint() {
    const value = auto ? String(Math.ceil(seconds - elapsed)) + "s" : ""
    if (!panel || value === display) return
    display = value
    const status = panel.querySelector("span"),
      button = panel.querySelector("button")
    if (status) status.textContent = value
    const label = panel.querySelector("b")
    if (label) label.textContent = auto ? "Auto" : "Resume"
    button?.setAttribute("aria-label", auto ? "Hold camera" : "Resume camera tour")
    button?.setAttribute("aria-pressed", String(auto))
    panel.classList.toggle("held", !auto)
  }
  function hold() {
    if (!enabled) return
    auto = false
    controls.autoRotate = false
    paint()
  }
  function toggle() {
    if (auto) {
      hold()
      return
    }
    auto = true
    last = 0
    elapsed = 0
    paint()
  }
  function next() {
    elapsed = 0
    mode = shots[(shots.indexOf(mode) + 1) % shots.length] ?? "Valley"
    select(mode)
    paint()
  }
  function mount(name: string) {
    panel = document.querySelector(".director")
    if (!enabled) last = 0
    enabled = !!panel
    if (mode !== name) elapsed = 0
    mode = name
    display = "-"
    paint()
  }
  function frame(now: number) {
    const dt = last ? Math.max(0, (now - last) / 1000) : 0
    last = now
    controls.autoRotate = enabled && auto && !document.querySelector("dialog[open]")
    if (!controls.autoRotate) return 0
    elapsed += dt
    if (elapsed >= seconds) next()
    controls.autoRotateSpeed = mode === "Valley" ? 0.42 : 0.28
    paint()
    return Math.min(dt, 0.25)
  }
  controls.addEventListener("start", hold)
  reduce.addEventListener("change", () => {
    if (reduce.matches) hold()
  })
  document.addEventListener("visibilitychange", () => {
    last = 0
  })
  return { frame, mount, toggle, hold, next }
}
