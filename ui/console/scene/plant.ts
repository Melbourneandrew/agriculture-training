import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector2,
  Vector3,
} from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

type Point = [number, number, number]
const tau = 2 * Math.PI
const red = 0xb63729,
  bright = 0xd44b35,
  chalk = 0xffefcf,
  charcoal = 0x303e43,
  slate = 0x475761
const zinc = 0xc5cdd0,
  shadow = 0x78868d,
  iron = 0x576367,
  black = 0x17242d,
  ochre = 0xf1ae36
const concrete = 0xad9f8b

// Bake local transforms and paint into a single indexed mesh per surface finish.
function batch() {
  const pieces: BufferGeometry[] = []
  function add(g: BufferGeometry, c: number, p: Point) {
    const rgb = new Color(c)
    const data = new Float32Array(3 * g.getAttribute("position").count)
    for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i)
    g.setAttribute("color", new Float32BufferAttribute(data, 3))
    pieces.push(g.translate(...p))
  }
  function box(c: number, p: Point, w: number, h: number, d: number, roll = 0) {
    add(new BoxGeometry(w, h, d).rotateZ(roll), c, p)
  }
  function drum(c: number, p: Point, top: number, bottom: number, h: number, n = 32) {
    add(new CylinderGeometry(top, bottom, h, n), c, p)
  }
  function beam(c: number, a: Point, b: Point, diameter: number, round = false) {
    const start = new Vector3(...a),
      end = new Vector3(...b)
    const delta = end.clone().sub(start)
    const length = delta.length()
    const shape = round
      ? new CylinderGeometry(diameter / 2, diameter / 2, length, 12)
      : new BoxGeometry(diameter, length, diameter)
    shape.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), delta.normalize()))
    add(shape, c, start.lerp(end, 0.5).toArray())
  }
  function mesh(metalness = 0) {
    const obj = new Mesh(
      mergeGeometries(pieces),
      new MeshStandardMaterial({ vertexColors: true, metalness, roughness: metalness ? 0.49 : 0.78 }),
    )
    obj.castShadow = true
    obj.receiveShadow = true
    return obj
  }
  return { add, box, drum, beam, mesh }
}
type Batch = ReturnType<typeof batch>

function barn(b: Batch) {
  const { box, beam } = b
  const x = -11.5
  box(concrete, [x, 0.42, 0], 16.6, 0.84, 18.5)
  box(red, [x, 4.8, 0], 16, 8, 18)
  // Cladding also fills the triangular gables below both roof slopes.
  for (let i = -16; i <= 16; i++) {
    const top = 8.8 + 4.1 * (1 - Math.abs(i) / 16)
    box(i % 2 ? red : bright, [x + i * 0.5, (top + 0.8) / 2, 0], 0.49, top - 0.8, 18.08)
  }
  for (const side of [-1, 1]) {
    const slope = -side * Math.atan(4.1 / 8)
    box(charcoal, [x + side * 4.25, 10.86, 0], 9.62, 0.35, 19.4, slope)
    for (let j = -9; j <= 9; j++) box(slate, [x + side * 4.25, 11.07, j], 9.56, 0.12, 0.13, slope)
    for (const end of [-1, 1]) {
      box(chalk, [x + side * 4.27, 10.84, end * 9.7], 9.67, 0.42, 0.26, slope)
      box(chalk, [x + side * 7.92, 4.7, end * 9.05], 0.29, 8.24, 0.26)
    }
    for (let j = -17; j <= 17; j++) box(bright, [x + side * 8.24, 4.78, j * 0.5], 0.12, 7.93, 0.13)
    box(chalk, [x + side * 8.24, 8.62, 0], 0.19, 0.32, 19.2)
  }
  box(slate, [x, 13.2, 0], 0.54, 0.21, 19.6)
  box(chalk, [x, 8.5, 9.15], 16, 0.31, 0.27)
  box(black, [x, 5, 9.15], 7.5, 6.8, 0.2)
  for (const s of [-1, 1]) {
    const cx = x + s * 1.8
    box(0x942722, [cx, 4.67, 9.3], 3.55, 6.2, 0.17)
    box(chalk, [x + s * 3.6, 4.67, 9.47], 0.23, 6.3, 0.17)
    for (const t of [-1, 1]) beam(chalk, [cx + 1.7 * t, 1.66, 9.47], [cx - 1.7 * t, 7.7, 9.47], 0.17)
    box(chalk, [cx, 4.67, 9.47], 0.17, 6.22, 0.21)
    windowPane(b, x + s * 5.75, 5, 9.16)
  }
  box(chalk, [x, 4.67, 9.47], 0.2, 6.3, 0.19)
  box(charcoal, [x, 7.94, 9.48], 8, 0.18, 0.25)
  box(concrete, [x, 0.79, 10.17], 9, 1.58, 2.2)
  for (let i = 0; i < 3; i++)
    box(concrete, [x + 5.6 - i * 0.43, 0.2 * (i + 1), 10.15], 0.45, 0.4 * (i + 1), 1.5)
  // Vent hood and blades have separate transforms.
  beam(chalk, [x, 10.52, 9], [x, 10.52, 9.35], 2.84, true)
  beam(black, [x, 10.52, 9.36], [x, 10.52, 9.46], 2.53, true)
}

function windowPane(b: Batch, x: number, y: number, z: number) {
  b.box(chalk, [x, y, z], 2.23, 2.45, 0.14)
  b.box(0x305263, [x, y, z + 0.09], 1.94, 2.19, 0.11)
  b.box(chalk, [x, y, z + 0.17], 0.11, 2.16, 0.09)
  b.box(chalk, [x, y, z + 0.17], 2, 0.12, 0.09)
  b.box(chalk, [x, y - 1.24, z + 0.12], 2.47, 0.15, 0.49)
}

function fan() {
  const b = batch()
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    b.box(zinc, [Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0], 0.91, 0.31, 0.16, a + 0.27)
  }
  b.beam(ochre, [0, 0, 0], [0, 0, 0.29], 0.56, true)
  const rotor = b.mesh()
  rotor.name = "rotor"
  rotor.position.set(-11.5, 10.52, 9.63)
  return rotor
}

function silo(b: Batch, x: number, z: number, r: number, h: number) {
  const { drum, beam } = b
  drum(concrete, [x, 0.36, z], r + 0.25, r + 0.25, 0.72)
  // Shallow repeating folds give continuous ridges even on the shadow side.
  const profile = [new Vector2(r, 0.7)]
  const bands = Math.round((h - 0.7) / 0.38)
  for (let i = 0; i < bands; i++) {
    const top = 0.7 + ((h - 0.7) * (i + 1)) / bands
    profile.push(new Vector2(r + 0.055, top - 0.1), new Vector2(r, top))
  }
  b.add(new LatheGeometry(profile, 32), zinc, [x, 0, z])
  for (let i = 0.85; i < h; i += 2.2) drum(shadow, [x, i, z], r + 0.09, r + 0.09, 0.105)
  drum(iron, [x, h, z], r + 0.2, r + 0.2, 0.2)
  drum(0x9baab3, [x, h + 1, z], 0.45, r + 0.24, 2)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    beam(
      zinc,
      [x + Math.cos(a) * 0.46, h + 2.05, z + Math.sin(a) * 0.46],
      [x + Math.cos(a) * (r + 0.22), h + 0.04, z + Math.sin(a) * (r + 0.22)],
      0.075,
    )
  }
  drum(slate, [x, h + 2.25, z], 0.61, 0.61, 0.52)
  for (const s of [-1, 1])
    beam(iron, [x + 0.38 * s, 0.72, z + r + 0.18], [x + 0.38 * s, h + 0.7, z + r + 0.18], 0.093)
  for (let i = 1; i < h + 0.7; i += 0.51) b.box(shadow, [x, i, z + r + 0.18], 0.82, 0.087, 0.087)
  b.box(slate, [x + r * 0.53, 1.49, z + r * 0.87], 1.1, 1.6, 0.35)
}

function tower(b: Batch) {
  const { box, beam } = b
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) box(iron, [4 + s * 1.3, 10, 1 + t * 1.3], 0.23, 20, 0.23)
    for (let j = 0; j < 5; j++) {
      beam(shadow, [2.7, 4 * j + 0.05, 1 + s * 1.3], [5.3, 4 * j + 4, 1 + s * 1.3], 0.14)
      beam(shadow, [4 + s * 1.3, 4 * j + 0.05, -0.3], [4 + s * 1.3, 4 * j + 4, 2.3], 0.14)
    }
    box(zinc, [4 + s * 0.4, 10, 1], 0.66, 20, 0.81)
  }
  box(charcoal, [4, 19.92, 1], 3.47, 0.28, 3.4)
  box(slate, [4, 20.76, 1], 2.2, 1.56, 2)
  box(zinc, [4, 21.61, 1], 2.5, 0.18, 2.22)
  for (const s of [-1, 1]) {
    box(ochre, [4, 20.94, 1 + 1.6 * s], 3.22, 0.09, 0.09)
    box(ochre, [4 + 1.6 * s, 20.94, 1], 0.09, 0.09, 3.22)
    for (const t of [-1, 1]) box(ochre, [4 + 1.6 * s, 20.44, 1 + 1.6 * t], 0.1, 1.1, 0.1)
  }
  for (const end of [
    [0.6, 15.65, -6.5],
    [9, 18.57, -6.5],
    [17.1, 14.45, -6.5],
    [-10.7, 12.9, 1],
    [10, 8, 4],
  ] satisfies Point[]) {
    beam(shadow, [4, 20.65, 1], end, 0.58, true)
  }
}

function conveyor(b: Batch) {
  b.box(iron, [0.4, 5.75, 1], 8.2, 0.34, 1.66)
  b.box(zinc, [0.4, 6.25, 1], 8.2, 0.68, 0.85)
  for (const z of [0.22, 1.78]) {
    b.box(ochre, [0.4, 6.9, z], 8.2, 0.085, 0.085)
    for (let i = 0; i <= 6; i++) {
      const x = -3.28 + i * 1.22
      b.box(ochre, [x, 6.36, z], 0.08, 1.15, 0.08)
      if (i < 6) b.beam(shadow, [x, 5.72, z], [x + 1.22, 4.92, z], 0.11)
    }
    b.box(iron, [0.4, 4.92, z], 8.2, 0.14, 0.14)
  }
}

function loadingBay(b: Batch) {
  const { box, drum, beam } = b
  box(concrete, [13, 0.35, 4.3], 12, 0.7, 8)
  box(0x90533b, [15.5, 3.28, 4], 6.8, 5.3, 7)
  box(slate, [15.5, 6.03, 4], 7.7, 0.45, 8.6)
  box(black, [15.5, 2.9, 7.55], 4.9, 4.6, 0.17)
  for (let i = 0; i < 8; i++) box(shadow, [15.5, 5 - i * 0.33, 7.7], 4.61, 0.31, 0.19)
  for (const s of [-1, 1]) {
    box(ochre, [15.5 + s * 2.74, 1.37, 8], 0.2, 1.5, 0.2)
    for (const t of [-1, 1]) box(iron, [10 + 1.23 * s, 2.26, 4 + 1.23 * t], 0.18, 3.2, 0.18)
  }
  drum(zinc, [10, 5.6, 4], 1.95, 1.95, 3.7)
  drum(iron, [10, 2.73, 4], 1.95, 0.45, 2.05)
  drum(shadow, [10, 7.83, 4], 0.53, 2.06, 0.78)
  beam(iron, [10, 2, 4], [10, 1, 4], 0.53, true)
  for (const y of [3.84, 5.6, 7.4]) drum(slate, [10, y, 4], 2, 2, 0.17)
  for (let i = 0; i < 3; i++) {
    const x = 10.7 + i * 1.65
    box(0xb37b41, [x, 0.73, 9.65], 1.53, 1.46, 1.54)
    for (const yy of [0.21, 1.27]) box(0xe6b973, [x, yy, 9.65], 1.58, 0.15, 1.59)
  }
}

export function mill(): Group {
  const model = new Group()
  const paint = batch(),
    steel = batch()
  barn(paint)
  loadingBay(paint)
  silo(steel, 0.6, -6.5, 3.3, 13.2)
  silo(steel, 9, -6.5, 4, 16.1)
  silo(steel, 17.1, -6.5, 3.43, 12)
  tower(steel)
  conveyor(steel)
  model.add(paint.mesh(), steel.mesh(0.32), fan())
  return model
}
