import * as T from "three"

// Distances on this schematic valley are compressed. Never use scene coordinates for transport costs.
export const plots = [
  [-49, -50],
  [49, -50],
  [-49, 46],
  [49, 46],
] as const
function noise() {
  let n = 731
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
function surface() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 2048
  const c = canvas.getContext("2d")
  if (!c) throw new Error("Canvas unavailable")
  const random = noise()
  c.scale(5, 5)
  c.translate(204.8, 204.8)
  c.fillStyle = "#93a650"
  c.fillRect(-205, -205, 410, 410)
  for (let i = 0; i < 15000; i++) {
    c.fillStyle = i % 2 ? "#e4d26f28" : "#3d641626"
    c.beginPath()
    c.ellipse(random() * 410 - 205, random() * 410 - 205, random() * 7, random() * 3, 0, 0, 7)
    c.fill()
  }
  hinterland(c, random)
  c.fillStyle = "#b8ab8b"
  c.fillRect(-29, -24, 58, 40)
  c.fillRect(-4, -204, 8, 408)
  c.fillRect(-96, -4, 192, 7)
  c.fillRect(-95, -80, 5, 160)
  c.fillRect(90, -80, 5, 160)
  c.fillRect(-105, -78, 212, 4)
  c.fillRect(-105, 73, 212, 4)
  c.fillStyle = "#cec192"
  c.fillRect(-205, 7, 410, 10)
  c.fillStyle = "#666869"
  c.fillRect(-205, 8, 410, 8)
  c.fillStyle = "#eee5c8"
  for (let i = -205; i < 205; i += 8) c.fillRect(i, 12, 4, 0.22)
  for (const z of [8.4, 15.5]) c.fillRect(-205, z, 410, 0.15)
  for (let k = 0; k < 360000; k++) {
    c.fillStyle = k % 2 ? "#00000021" : "#ffefcb33"
    c.fillRect(random() * 410 - 205, random() * 410 - 205, 0.28, 0.25)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(5, 5)
  texture.anisotropy = 8
  const floor = new T.Mesh(new T.PlaneGeometry(2048, 2048), new T.MeshStandardMaterial({ map: texture }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.035
  floor.receiveShadow = true
  return floor
}

function batch(parent: T.Group, shape: T.BufferGeometry, count: number) {
  const mesh = new T.InstancedMesh(shape, new T.MeshStandardMaterial({ flatShading: true }), count)
  mesh.count = 0
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  const dummy = new T.Object3D()
  return (x: number, y: number, z: number, w: number, h: number, d: number, tint: number, spin = 0) => {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.y = spin
    dummy.updateMatrix()
    mesh.setMatrixAt(mesh.count, dummy.matrix)
    mesh.setColorAt(mesh.count++, new T.Color(tint))
  }
}
function grove(group: T.Group) {
  const rand = noise()
  const crown = batch(group, new T.DodecahedronGeometry(1, 0), 4200)
  const trunk = batch(group, new T.CylinderGeometry(0.14, 0.26, 1, 6), 1200)
  function tree(x: number, z: number) {
    const h = 3 + rand() * 5
    trunk(x, h * 0.31, z, 1, h * 0.62, 1, 0x634932)
    const tone = rand() > 0.5 ? 0x566f25 : 0x344f24
    for (let j = 0; j < 3; j++) {
      const r = h * (0.23 + rand() * 0.11),
        a = j * 2
      crown(
        x + Math.cos(a) * r * 0.55,
        h * (0.52 + 0.12 * j),
        z + Math.sin(a) * r * 0.52,
        r,
        r * 1.3,
        r,
        j === 2 ? 0x799435 : tone,
        rand() * 5,
      )
    }
  }
  for (let i = 0; i < 760; i++) {
    const x = rand() * 360 - 180
    const z = (rand() > 0.5 ? 1 : -1) * (80 + rand() * 58)
    if (Math.abs(x) > 5) tree(x, z)
  }
  for (let i = 0; i < 180; i++) {
    const z = rand() * 145 - 72
    if (Math.abs(z - 7) > 12) tree((i % 2 ? 1 : -1) * (98 + rand() * 10), z)
  }
  for (const x of [-80, -68, -59, -36, 34, 38, 66, 79]) tree(x, -8 - rand() * 7)
}
function details(group: T.Group) {
  const box = batch(group, new T.BoxGeometry(), 1200)
  for (const x of [-88, 10]) {
    for (let j = 0; j < 27; j++) box(x + 3 * j, 0.64, 19, 0.18, 1.28, 0.18, 0x745233)
    for (const y of [0.45, 1]) box(x + 39, y, 19, 78, 0.12, 0.11, 0xb3976a)
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 29 + 17
    box(x, 4, 6, 0.25, 8, 0.25, 0x68492c)
    box(x, 7.65, 6, 0.2, 0.18, 2.6, 0x624332)
    for (const z of [5, 6, 7]) box(x, 7.88, z, 0.14, 0.32, 0.14, 0xa4b5be)
  }
  const wires: number[] = []
  const at = (i: number) => 8 - 0.84 * Math.sin((i * Math.PI) / 16)
  for (let i = -5; i < 5; i++)
    for (let j = 0; j < 16; j++)
      for (const z of [5, 6, 7]) {
        const x = i * 29 + 17 + (29 * j) / 16
        wires.push(x, at(j), z, x + 29 / 16, at(j + 1), z)
      }
  const geo = new T.BufferGeometry()
  geo.setAttribute("position", new T.Float32BufferAttribute(wires, 3))
  group.add(
    new T.LineSegments(
      geo,
      new T.LineBasicMaterial({ color: 0x201e1c, transparent: true, opacity: 0.42 }),
    ),
  )
}
export function landscape() {
  const group = new T.Group()
  group.add(surface())
  grove(group)
  details(group)
  const hill = batch(group, new T.SphereGeometry(1, 20, 10), 90)
  for (let i = 0; i < 90; i++) {
    const angle = i * 2.4,
      r = 335 + 78 * Math.cos(i * 7)
    hill(Math.sin(angle) * r, -5, Math.cos(angle) * r, 100, 13 + 10 * Math.sin(i * 3.5), 93, 0x537448)
  }
  return group
}
function hinterland(c: CanvasRenderingContext2D, random: () => number) {
  for (const x of [-180, -90, 0, 90, 180])
    for (const z of [-170, -110, 105, 165]) {
      c.fillStyle = ["#a8ae4e", "#c6ae56", "#758f38", "#b18b50"][Math.floor(random() * 4)] ?? "#a2b349"
      c.fillRect(x - 43, z - 27, 86, 54)
      c.fillStyle = "#45301635"
      for (let k = 0; k < 54; k++) c.fillRect(x - 43, z - 27 + k, 86, 0.4)
    }
  for (const x of [-130, 115]) {
    c.fillStyle = "#748f39"
    c.fillRect(x - 18, -74, 36, 148)
    c.fillStyle = "#c5ba8a"
    c.fillRect(x - 21, -204, 3, 410)
  }
}
