import { director, overlay } from "./director.ts"
import * as T from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { landscape, plots } from "./landscape.ts"
import { atmosphere } from "./finish.ts"
import { works } from "./work.ts"
import type { Snapshot } from "../simulation.ts"
import { control, plotInfo } from "../dashboard.ts"
import { icon } from "../icons.ts"

export function supported(s: Snapshot) {
  return (
    s.name === "Riverbend Valley" &&
    s.plots.length === 4 &&
    s.plots.every((p, i) => p.slot === i % 3 && p.site === (i === 3 ? "highland" : "riverbend")) &&
    s.trucks.length <= 4
  )
}
const cameras = [
  ["Valley", "Map"],
  ["Mill", "Factory"],
  ["Tractor", "Tractor"],
  ["Truck", "Truck"],
] as const
export function window3d(s: Snapshot, layers: boolean, expanded: boolean, mode: string) {
  const buttons = cameras
    .map(
      ([label, glyph]) =>
        `<button data-do="view:${label}" class="${mode === label ? "active" : ""}">${icon(glyph, 16)}${label}</button>`,
    )
    .join("")
  return `<section class="map world ${expanded ? "expanded" : ""}"><div class="canvas"></div><div class="tags" ${layers ? "" : "hidden"}>${plots.map((_, i) => `<button class="pin" data-do="plot:${String(i)}"><em></em>${plotInfo(s, i).name}</button>`).join("")}</div>
 ${expanded ? overlay(s.tick) : ""}<div class="maphead"><button class="switch" data-do="dimension">${icon("Map", 16)}2D map</button>${control("layers", "Layers", "Toggle plot labels", `aria-pressed="${String(layers)}"`)}${expanded ? "" : control("expand", "Maximize", "Toggle full map")}</div>
 <div class="views">${buttons}</div><div class="zoom">${control("in", "Plus", "Zoom in")}${control("out", "Minus", "Zoom out")}${control("center", "Crosshair", "Reset camera")}</div>
 <button class="readout" data-do="inspect"></button>${expanded ? control("run", "Play", "Run simulation") : ""}</section>`
}
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
function lights(scene: T.Scene) {
  atmosphere(scene)
  scene.fog = new T.Fog(0xcce1ed, 163, 415)
  const sun = new T.DirectionalLight(0xffe5b8, 2.7)
  sun.position.set(-74, 90, 48)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -117,
    right: 117,
    top: 117,
    bottom: -117,
    near: 0.5,
    far: 310,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00016
  sun.shadow.normalBias = 0.035
  scene.add(sun, new T.HemisphereLight(0xc7dfff, 0xf4d2a0, 1.1))
  return sun
}
type Farm = ReturnType<typeof works>
function subject(farm: Farm, mode: string) {
  const point = plots[Number(mode.slice(5))]
  if (mode.startsWith("Field") && point) return vec(point[0], 1.25, point[1])
  if (mode === "Truck")
    return farm
      .follow()
      .position.clone()
      .add(vec(0, 1.5, 0))
  if (mode === "Tractor")
    return (
      farm
        .implement()
        ?.position.clone()
        .add(vec(0, 1, 0)) ?? farm.parked.position.clone().add(vec(0, 1, 0))
    )
  if (mode === "Mill") return vec(0, 8, -10)
  return vec(0, 1, 5)
}
function offset(mode: string, narrow: boolean) {
  const poses: Record<string, T.Vector3> = {
    Tractor: vec(7, 1.75, 9),
    Truck: vec(16, 3.8, 9),
    Mill: vec(20, 10, 49),
  }
  if (mode === "Field3") return vec(9, 8, 12)
  if (mode.startsWith("Field")) return vec(8, 4, 13)
  return (poses[mode] ?? vec(36, 78, 124)).multiplyScalar(narrow ? 1.33 : 1)
}
function label(mode: string, s: Snapshot, farm: Farm) {
  if (mode.startsWith("Field")) return plotInfo(s, Number(mode.slice(5))).name
  if (mode === "Mill")
    return s.jobs.some((j) => j.recipe === "milling" || j.recipe === "blending")
      ? "Mill running"
      : "Mill idle · Start job"
  if (mode === "Tractor") return farm.implement() ? "Planting · Field pass" : "Tractor parked"
  const t = s.trucks.find((t) => t.trip)
  if (t?.trip) return "Truck " + String(t.id) + " · " + t.trip.from + " → " + t.trip.to
  return "Fleet parked"
}

export function createView(onShot: (name: string) => void) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: false })
  const canvas = renderer.domElement
  canvas.setAttribute("aria-label", "3D farm. Drag to orbit and scroll to zoom.")
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 2, 0.2, 1200)
  const sun = lights(scene)
  scene.add(landscape())
  const farm = works(scene)
  const controls = new OrbitControls(camera, canvas)
  let current: Snapshot
  const tour = director(controls, (name) => {
    onShot(name)
    focus(name)
    const summary = document.querySelector(".readout")
    if (summary) summary.textContent = label(name, current, farm)
    for (const button of document.querySelectorAll(".views button"))
      button.classList.toggle("active", button.getAttribute("data-do") === "view:" + name)
  })
  controls.enableDamping = true
  controls.minDistance = 4
  controls.maxDistance = 245
  controls.maxPolarAngle = Math.PI * 0.48
  controls.minPolarAngle = 0.08
  controls.maxTargetRadius = 135
  controls.addEventListener("change", () => {
    dirty = true
  })
  let dirty = true,
    mode = "",
    labels: HTMLElement[] = [],
    previous = -1,
    begin = 0,
    duration = 0
  let target = vec(0, 0, 0),
    format = "",
    active = false
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const layout = camera.aspect < 0.85 ? "portrait" : camera.aspect < 1.5 ? "square" : "wide"
    if (format !== layout) {
      format = layout
      focus(mode)
    }
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  function focus(next: string) {
    mode = next
    target = subject(farm, mode)
    controls.target.copy(target)
    camera.position
      .copy(target)
      .add(
        offset(mode, format !== "wide").multiplyScalar(
          mode === "Valley" ? 1 : Math.max(1, 0.85 / camera.aspect),
        ),
      )
    controls.enablePan = mode === "Valley"
    controls.update()
    dirty = true
  }
  function tags() {
    const p = new T.Vector3()
    labels.forEach((el, i) => {
      const point = plots[i]
      if (!point) return
      p.set(point[0], 3, point[1]).project(camera)
      el.hidden = mode !== "Valley" || p.z > 1 || Math.abs(p.x) > 0.8 || Math.abs(p.y) > 0.82
      el.style.left = String((p.x + 1) * 50) + "%"
      el.style.top = String(Math.min(74, (1 - p.y) * 50)) + "%"
    })
  }
  function motion(lag: number) {
    farm.animate(lag)
    const next = subject(farm, mode)
    const change = next.clone().sub(target)
    camera.position.add(change)
    controls.target.add(change)
    target = next
    dirty = true
  }
  function frame(now: number) {
    if (!active || document.hidden) return
    if (duration) {
      const lag = Math.max(0, 1 - (now - begin) / duration)
      motion(lag)
      if (!lag) duration = 0
    }
    controls.update(tour.frame(now))
    if (!dirty) return
    tags()
    renderer.render(scene, camera)
    dirty = false
  }
  function mount(s: Snapshot, next: string, ms: number, running: boolean) {
    const host = document.querySelector(".world .canvas")
    active = !!host
    if (!host) return
    current = s
    tour.mount(next)
    host.append(canvas)
    labels = Array.from(document.querySelectorAll<HTMLElement>(".tags .pin"))
    farm.update(s)
    sun.intensity = s.lastWeather.rain ? 1.15 : 2.7
    duration = previous + 1 === s.tick ? ms : 0
    previous = s.tick
    begin = performance.now()
    motion(duration ? 1 : 0)
    if (mode !== next) focus(next)
    resize()
    const summary = document.querySelector(".readout")
    if (summary) summary.textContent = label(mode, s, farm)
    const run = document.querySelector('.world [data-do="run"]')
    if (run) {
      run.innerHTML = icon(running ? "Pause" : "Play")
      run.setAttribute("aria-label", running ? "Pause simulation" : "Run simulation")
    }
    frame(begin)
  }
  function settle() {
    if (!active) return
    duration = 0
    motion(0)
  }
  function zoom(factor: number) {
    const v = camera.position.clone().sub(controls.target).multiplyScalar(factor)
    camera.position.copy(controls.target).add(v)
    controls.update()
  }
  renderer.setAnimationLoop(frame)
  return { mount, focus, zoom, settle, tour }
}
