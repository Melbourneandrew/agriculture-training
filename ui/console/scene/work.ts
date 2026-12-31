import { contact } from "./finish.ts"
import * as T from "three"
import { publicCatalog } from "../../../src/engine.ts"
import { valley } from "../sim/valley.ts"
import { plotInfo } from "../dashboard.ts"
import type { Snapshot } from "../simulation.ts"
import { plots } from "./landscape.ts"
import { field } from "./crops.ts"
import { mill } from "./plant.ts"
import { tractor, truck } from "./vehicles.ts"
import { groundwork } from "./groundwork.ts"

const { processes } = publicCatalog(valley.setup)
const duration = 20 // Compress the implement pass into the opening part of each crop job.
function pass(n: number) {
  const row = Math.min(9, Math.floor(n * 10))
  const dir = row % 2 === 0 ? 1 : -1
  const fraction = n * 10 - row
  const a = Math.max(0, (fraction - 0.8) * 5 * Math.PI)
  const x = dir * (Math.min(1, fraction / 0.8) * 62 - 31 + 2.5 * Math.sin(a))
  const z = -22.5 + row * 5 + 2.5 * (1 - Math.cos(a))
  return { x, z, yaw: dir === 1 ? -a : Math.PI + a }
}
function spin(model: T.Group, distance: number) {
  for (const wheel of model.children) {
    const r: unknown = wheel.userData["wheelRadius"]
    if (typeof r === "number") wheel.rotation.z = -distance / r
  }
}
function remove(model: T.Group) {
  model.removeFromParent()
  model.traverse((m) => {
    if (m instanceof T.InstancedMesh) m.dispose()
    if (isMesh(m)) {
      m.geometry.dispose()
      const materials: T.Material[] = Array.isArray(m.material) ? m.material : [m.material]
      materials.forEach((mat) => {
        mat.dispose()
      })
    }
  })
}
function bed(group: T.Group, x: number, z: number, index: number) {
  const unit = tractor(),
    trail = groundwork()
  unit.add(contact(7, 3.7, 0.105))
  trail.group.position.set(x, 0, z)
  group.add(unit, trail.group)
  let model: T.Group | undefined,
    key = "",
    elapsed = -1
  function update(kind: Parameters<typeof field>[0], stage: number) {
    const id = kind + String(stage)
    if (id === key) return
    key = id
    if (model) remove(model)
    model = field(kind, 78, 50, stage)
    model.position.set(x, 0, z)
    group.add(model)
  }
  function set(s: Snapshot) {
    const { job, p } = plotInfo(s, index)
    elapsed = job ? s.tick - job.due + processes[job.recipe].ticks : -1
    const active = !p.orchard && elapsed >= 0 && elapsed <= duration
    unit.visible = trail.group.visible = active
    if (p.orchard) update("orchard", p.orchard.biologicallyReady ? 1 : 0.05)
    else if (!job || active) update("fallow", 0)
    else
      update(
        job.recipe === "pulse" ? "pulse" : "cereal",
        Math.ceil((elapsed * 8) / processes[job.recipe].ticks) / 8,
      )
  }
  function animate(lag: number) {
    if (!unit.visible) return
    const t = Math.max(0, elapsed - lag) / duration
    const pose = pass(t)
    unit.position.set(x + pose.x, 0.18, z + pose.z)
    unit.rotation.y = pose.yaw
    spin(unit, t * 698)
    trail.update(t)
  }
  return { set, animate, unit }
}

function dock(site: string) {
  if (site === "highland") return new T.Vector3(-114, 0, 12)
  return new T.Vector3(site === "port" ? 114 : 0, 0, 12)
}
type Truck = Snapshot["trucks"][number]
function haul(model: T.Group, t: Truck, time: number) {
  const route = t.trip
  if (!route) {
    model.position.copy(dock(t.site ?? "riverbend"))
    model.position.x += t.id % 2 ? 9 : -9
    model.position.z = 2
    if (t.site === "riverbend") model.position.x += model.position.x > 0 ? 25 : -25
    model.rotation.y = 0
    return
  }
  const a = dock(route.from),
    b = dock(route.to)
  const p = T.MathUtils.clamp((time - route.departed) / (route.due - route.departed), 0, 1)
  model.position.lerpVectors(a, b, p)
  model.position.z += a.x < b.x ? 1.8 : -1.8
  model.rotation.y = a.x < b.x ? 0 : Math.PI
  spin(model, a.distanceTo(b) * p)
}
export function works(scene: T.Scene) {
  const group = new T.Group()
  const plant = mill()
  plant.position.z = -10
  const fan = plant.getObjectByName("rotor")
  plant.add(contact(51, 31, 0.02))
  group.add(plant)
  const beds = plots.map(([x, z], i) => bed(group, x, z, i))
  const lorries = Array.from({ length: 4 }, () => truck())
  for (const t of lorries) t.add(contact(17, 4.6, 0.02))
  group.add(...lorries)
  const parked = tractor()
  parked.position.set(-22, 0, 2)
  parked.add(contact(7, 3.7, 0.105))
  group.add(parked)
  scene.add(group)
  let state: Snapshot | undefined, prior: Snapshot | undefined
  function update(s: Snapshot) {
    if (state?.tick !== s.tick) prior = state
    state = s
    beds.forEach((b) => {
      b.set(s)
    })
  }
  function animate(lag: number) {
    const current = state
    if (!current) return
    beds.forEach((b) => {
      b.animate(lag)
    })
    parked.visible = !implement()
    lorries.forEach((model, i) => {
      const t = current.trucks[i]
      model.visible = !!t
      if (t) {
        const last = prior?.trucks[i]
        if (lag > 0 && last?.trip && !t.trip && last.trip.due === current.tick)
          haul(model, last, current.tick - lag)
        else haul(model, t, current.tick - lag)
      }
    })
    if (fan && current.jobs.some((j) => j.recipe === "milling" || j.recipe === "blending"))
      fan.rotation.z = (current.tick - lag) * 18
  }
  function follow(index?: number) {
    const i = index ?? state?.trucks.findIndex((t) => t.trip) ?? 0
    return lorries[Math.max(0, i)] ?? plant
  }
  function implement() {
    return beds.find((b) => b.unit.visible)?.unit
  }
  return { update, animate, plant, parked, follow, implement }
}
function isMesh(m: T.Object3D): m is T.Mesh {
  return m instanceof T.Mesh
}
