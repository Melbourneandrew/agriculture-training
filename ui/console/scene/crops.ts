import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  OctahedronGeometry,
} from "three"

type Crop = "cereal" | "pulse" | "orchard" | "fallow"
type Point = [number, number, number]
type Random = () => number

function facets() {
  const positions: number[] = [],
    colors: number[] = []
  function triangle(a: Point, b: Point, c: Point, tint: Color) {
    positions.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b)
  }
  function quad(a: Point, b: Point, c: Point, d: Point, tint: Color) {
    triangle(a, b, c, tint)
    triangle(a, c, d, tint)
  }
  function geometry() {
    const g = new BufferGeometry()
    g.setAttribute("position", new Float32BufferAttribute(positions, 3))
    g.setAttribute("color", new Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    return g
  }
  return { triangle, quad, geometry }
}

function batch(group: Group, g: BufferGeometry, count: number, shadow = false) {
  const m = new MeshLambertMaterial({ vertexColors: g.hasAttribute("color"), side: DoubleSide })
  const mesh = new InstancedMesh(g, m, count)
  mesh.castShadow = shadow
  mesh.receiveShadow = true
  group.add(mesh)
  const pose = new Object3D()
  mesh.count = 0
  return (position: Point, scale: Point, tint: Color, angle: number, lean = 0) => {
    pose.position.set(...position)
    pose.scale.set(...scale)
    pose.rotation.set(0, angle, lean, "YXZ")
    pose.updateMatrix()
    mesh.setMatrixAt(mesh.count, pose.matrix)
    mesh.setColorAt(mesh.count, tint)
    mesh.count++
  }
}

function wheat() {
  const f = facets()
  const stem = new Color(0xde9b3c),
    straw = new Color(0xffde79),
    sun = new Color(0xffefab)
  for (const sign of [-1, 1]) {
    const x = sign * 0.18
    f.triangle([-0.075, 0, 0], [0.075, 0, 0], [x, 1.15, 0], stem)
    f.triangle([0, 0.18, 0], [x, 0.58, 0.14], [sign * 0.48, 0.86, -0.06], straw)
    f.triangle([0, 0.2, 0], [x, 0.62, 0.05], [x, 0.78, sign * 0.45], stem)
    const base: Point = [x * 0.78, 0.83, 0],
      tip: Point = [x * 1.65, 1.46, 0.06]
    f.quad(base, [x + 0.11, 1.12, 0], tip, [x - 0.11, 1.12, 0], straw)
    f.quad(base, [x, 1.12, -0.115], tip, [x, 1.12, 0.115], sun)
  }
  return f.geometry()
}
function pulse() {
  const f = facets()
  const stem = new Color(0x437a34)
  f.triangle([-0.06, 0, 0], [0.06, 0, 0], [0, 0.72, 0], stem)
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a),
      y = 0.15 + i * 0.09
    const root: Point = [0, y, 0],
      tip: Point = [dx * 0.55, y + 0.29, dz * 0.55]
    const leaf = new Color(i < 3 ? 0x70b443 : 0xa3d848)
    for (const side of [-0.23, 0.23]) {
      f.triangle(root, [dx * 0.32 + dz * side, y + 0.29, dz * 0.32 - dx * side], tip, leaf)
    }
  }
  return f.geometry()
}

const soil: Record<Crop, number[]> = {
  cereal: [0x855336, 0xc88b40, 0xe8b64d, 0xba792c, 0x855336],
  pulse: [0x6e472e, 0x725328, 0x589238, 0x425f23, 0x6e472e],
  fallow: [0x704128, 0x956039, 0xb87b4b, 0x935b36, 0x704128],
  orchard: [0x92ac4d, 0x759044, 0x68582b, 0x779342, 0x92ac4d],
}
function ground(kind: Crop, width: number, depth: number, rows: number, rng: Random) {
  const f = facets(),
    pitch = depth / rows
  const colors = soil[kind].map((c) => new Color(c))
  for (let row = 0; row < rows; row++) {
    const z = row * pitch - depth / 2
    const strip = (x: number): Point[] => [
      [x, 0, z],
      [x, 0.075, z + pitch * 0.15],
      [x, 0.135, z + pitch * 0.32],
      [x, 0.135, z + pitch * 0.68],
      [x, 0.05, z + pitch * 0.85],
      [x, 0, z + pitch],
    ]
    let prev = strip(-width / 2)
    const light = 0.9 + 0.2 * rng()
    for (let col = 1; col <= 20; col++) {
      const next = strip(width * (col / 20 - 0.5))
      for (const [j, color] of colors.entries()) {
        const a = prev[j],
          b = prev[j + 1],
          c = next[j + 1],
          d = next[j]
        if (a && b && c && d)
          f.quad(a, b, c, d, color.clone().multiplyScalar(light * (0.88 + 0.22 * rng())))
      }
      prev = next
    }
  }
  const mesh = new Mesh(f.geometry(), new MeshLambertMaterial({ vertexColors: true }))
  mesh.receiveShadow = true
  return mesh
}

interface Bed {
  group: Group
  width: number
  depth: number
  rows: number
  stage: number
  rng: Random
}

function sow(b: Bed, kind: "cereal" | "pulse") {
  const { width, depth, rows, stage, group, rng } = b
  const columns = Math.min(150, Math.max(1, Math.floor(width / 0.58)))
  const add = batch(group, kind === "cereal" ? wheat() : pulse(), rows * columns)
  const size = 0.45 + 0.55 * stage
  for (let row = 0; row < rows; row++) {
    const tint = new Color(kind === "cereal" && stage < 0.75 ? 0xc1ff68 : 0xffffff).multiplyScalar(
      0.83 + 0.25 * rng(),
    )
    const z = ((row + 0.5) / rows - 0.5) * depth
    for (let col = 0; col < columns; col++) {
      const x = ((col + 0.35 + 0.3 * rng()) / columns - 0.5) * width
      const height = size * (0.83 + 0.32 * rng())
      const leaf = tint.clone().multiplyScalar(0.83 + 0.32 * rng())
      add([x, 0.12, z + 0.16 * (rng() - 0.5)], [0.94, height, 0.94], leaf, rng() * Math.PI)
    }
  }
}
type Place = ReturnType<typeof batch>
function tree(x: number, z: number, b: Bed, wood: Place, crown: Place, fruit: Place) {
  const { rng, stage } = b
  const scale = (0.66 + stage * 0.34) * (0.88 + rng() * 0.2)
  const bark = new Color(0x764825)
  wood([x, 1.05 * scale, z], [0.21 * scale, 2.1 * scale, 0.21 * scale], bark, 0)
  for (let i = 0; i < 3; i++) {
    const a = 2.094 * i
    wood(
      [x + 0.4 * scale * Math.cos(a), 1.57 * scale, z - 0.4 * scale * Math.sin(a)],
      [0.11 * scale, 1.48 * scale, 0.11 * scale],
      bark,
      a,
      -0.63,
    )
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 1.257
    const r = i === 5 ? 0 : 0.92 * scale
    const y = (i === 5 ? 3.49 : 2.47 + rng() * 0.32) * scale
    const green = new Color(i === 5 ? 0x94c64a : 0x588832).multiplyScalar(0.75 + rng() * 0.55)
    crown(
      [x + r * Math.cos(a), y, z + r * Math.sin(a)],
      [1.27 * scale, 1.23 * scale, 1.18 * scale],
      green,
      rng() * Math.PI,
    )
  }
  for (let i = 0; i < Math.floor(24 * stage); i++) {
    const a = rng() * Math.PI * 2
    const r = scale * (1.85 + 0.16 * rng())
    const color = new Color(i % 3 === 0 ? 0xffb448 : 0xef5726)
    fruit(
      [x + r * Math.cos(a), scale * (2.18 + rng() * 1.22), z + r * Math.sin(a)],
      [0.15, 0.16, 0.15],
      color,
      a,
    )
  }
}

function plantOrchard(b: Bed) {
  const { width, depth, rows, group, rng } = b
  const columns = Math.min(16, Math.max(1, Math.floor(width / 5)))
  const count = rows * columns
  const wood = batch(group, new CylinderGeometry(0.65, 1, 1, 6), count * 4, true)
  const crown = batch(group, new DodecahedronGeometry(), count * 6, true)
  const fruit = batch(group, new OctahedronGeometry(), count * 24)
  for (let row = 0; row < rows; row++) {
    const z = ((row + 0.5) / rows - 0.5) * depth
    for (let col = 0; col < columns; col++) {
      const x = ((col + 0.5) / columns - 0.5) * width
      tree(x, z + (rng() - 0.5) * 0.35, b, wood, crown, fruit)
    }
  }
}

// Visual noise is local to the plot. Rendering never advances the world RNG.
export function field(kind: Crop, width: number, depth: number, stage: number): Group {
  const group = new Group()
  let state = 7331
  const rng = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const rows =
    kind === "orchard"
      ? Math.min(10, Math.max(1, Math.floor(depth / 5.8)))
      : Math.min(48, Math.max(1, Math.floor(depth / 1.17)))
  group.add(ground(kind === "cereal" && stage < 0.75 ? "pulse" : kind, width, depth, rows, rng))
  const bed = { group, width, depth, rows, stage: Math.min(1, Math.max(0, stage)), rng }
  if (kind === "orchard") plantOrchard(bed)
  else if (kind !== "fallow") sow(bed, kind)
  return group
}
