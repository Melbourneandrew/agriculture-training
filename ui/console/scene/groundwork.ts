import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial } from "three"

const rows = 10
const straight = 62
const radius = 2.5
const turn = Math.PI * radius
const rowLength = straight + turn
const hitch = 4
const passes = 155
const corners = 24
const facets = 30 // Two slopes per disc on the cultivator.

function distanceAt(progress: number) {
  const phase = Math.max(0, Math.min(1, progress)) * rows
  const row = Math.floor(phase)
  const t = phase - row
  const travelled = t <= 0.8 ? (straight * t) / 0.8 : straight + (turn * (t - 0.8)) / 0.2
  return Math.max(0, row * rowLength + travelled - hitch)
}

function sections() {
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  let seed = 575
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const top = new Color(0x885337),
    base = new Color(0x442818)
  function section(x: number, z: number, dx: number, dz: number) {
    const start = vertices.length / 3
    for (let j = 0; j <= facets; j++) {
      const crest = j % 2 === 1
      const offset = (j - facets / 2) * 0.155 + (noise() - 0.5) * 0.036
      const height = crest ? 0.226 + noise() * 0.068 : 0.148 + noise() * 0.019
      vertices.push(x - dz * offset, height, z + dx * offset)
      const color = crest ? top : base
      const light = 0.68 + noise() * 0.55
      colors.push(color.r * light, color.g * light, color.b * light)
      if (start === 0 || j === 0) continue
      const a = start + j - 1,
        b = a - facets - 1
      indices.push(b, b + 1, a, a, b + 1, a + 1)
    }
  }
  function geometry() {
    const g = new BufferGeometry()
    g.setAttribute("position", new Float32BufferAttribute(vertices, 3))
    g.setAttribute("color", new Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  return { section, geometry }
}

// One continuous indexed strip. Reveal complete cross-sections in path order,
// keeping the cultivator four metres behind the cab through the U-turns too.
export function groundwork() {
  const group = new Group()
  const bed = sections()
  bed.section(-31, -22.5, 1, 0)
  for (let row = 0; row < rows; row++) {
    const dir = row % 2 === 0 ? 1 : -1
    const z = -22.5 + row * 5
    for (let i = 1; i <= passes; i++) {
      bed.section(dir * ((straight * i) / passes - 31), z, dir, 0)
    }
    // Halfway around the final bend the tractor exits the plot.
    const n = row === rows - 1 ? corners / 2 : corners
    for (let i = 1; i <= n; i++) {
      const angle = (Math.PI * i) / corners
      const sin = Math.sin(angle),
        cos = Math.cos(angle)
      bed.section(dir * (31 + radius * sin), z + radius * (1 - cos), dir * cos, sin)
    }
  }
  const geometry = bed.geometry()
  const surface = new Mesh(geometry, new MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  surface.receiveShadow = true
  group.add(surface)
  function update(progress: number) {
    const distance = distanceAt(progress)
    const row = Math.floor(distance / rowLength)
    const d = distance - row * rowLength
    const sectionsDrawn =
      d < straight
        ? Math.floor((passes * d) / straight)
        : passes + Math.floor((corners * (d - straight)) / turn)
    geometry.setDrawRange(0, (row * (passes + corners) + sectionsDrawn) * facets * 6)
  }
  update(0)
  return { group, update }
}
