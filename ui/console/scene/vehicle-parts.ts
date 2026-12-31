import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
} from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

type Point = [number, number, number]
export const sides = [-1, 1] as const
export const frame = 0x283138
export const steel = 0x8999a2
export const chrome = 0xdce6e9
export const glass = 0x244758
export const lamp = 0xfff7d3
export const amber = 0xff990b
export const yellow = 0xfbc321

// Bake all paint and transforms once. Only rolling components need separate draws.
export class Parts {
  private readonly geometries: BufferGeometry[] = []

  private paint(shape: BufferGeometry, tint: number) {
    const geometry = shape.index ? shape.toNonIndexed() : shape
    const color = new Color(tint)
    const rgb = new Float32Array(geometry.getAttribute("position").count * 3)
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i)
    geometry.setAttribute("color", new Float32BufferAttribute(rgb, 3))
    this.geometries.push(geometry)
  }

  box(tint: number, position: Point, size: Point, tilt = 0, bevel = 0) {
    const shape = bevel ? new RoundedBoxGeometry(...size, 1, bevel) : new BoxGeometry(...size)
    this.paint(shape.rotateZ(tilt).translate(...position), tint)
  }

  rod(tint: number, a: Point, b: Point, radius: number, segments = 8) {
    const start = new Vector3(...a)
    const end = new Vector3(...b)
    const shape = new CylinderGeometry(radius, radius, start.distanceTo(end), segments)
    const midpoint = start.lerp(end, 0.5)
    this.paint(
      shape
        .rotateX(Math.PI / 2)
        .lookAt(end.sub(midpoint))
        .translate(...midpoint.toArray()),
      tint,
    )
  }

  ring(tint: number, z: number, radius: number, width: number) {
    this.paint(new TorusGeometry(radius, width, 6, 24).translate(0, 0, z), tint)
  }

  lug(angle: number, z: number, radius: number, width: number) {
    this.paint(
      new BoxGeometry(radius * 0.11, radius * 0.085, width * 0.57)
        .rotateY(Math.sign(z) * 0.43)
        .translate(0, radius * 0.951, z)
        .rotateZ(angle),
      0x303234,
    )
  }

  finish(name: string) {
    const geometry = mergeGeometries(this.geometries)
    this.geometries.length = 0
    const result = new Mesh(
      geometry,
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.12 }),
    )
    result.name = name
    result.castShadow = result.receiveShadow = true
    return result
  }
}

function wheel(radius: number, width: number, field: boolean) {
  const p = new Parts()
  const rubber = 0x191d22
  const rim = field ? yellow : chrome
  const edge = width * 0.5
  p.rod(rubber, [0, 0, -edge], [0, 0, edge], radius * (field ? 0.92 : 1), 28)
  for (const side of sides) {
    const z = side * edge
    p.ring(0x272a2e, z * 0.87, radius * 0.81, radius * 0.105)
    p.rod(rim, [0, 0, z * 0.98], [0, 0, z * 1.05], radius * 0.56, 24)
    p.ring(field ? 0xffdb55 : steel, z * 1.06, radius * 0.49, radius * 0.04)
    p.rod(field ? 0xd79317 : steel, [0, 0, z], [0, 0, z * 1.24], radius * 0.2, 12)
    for (let i = 0; i < 8; i++) {
      const x = Math.cos((i * Math.PI) / 4) * radius * 0.32
      const y = Math.sin((i * Math.PI) / 4) * radius * 0.32
      p.rod(frame, [x, y, z], [x, y, z * 1.09], radius * 0.047, 6)
    }
    if (field)
      for (let i = 0; i < 20; i++) p.lug(((i + 0.23 * side) * Math.PI) / 10, z * 0.52, radius, width)
  }
  return p.finish("Wheel")
}

export function wheels(
  group: Group,
  axles: readonly number[],
  radius: number,
  width: number,
  track: number,
  field = false,
) {
  const tire = wheel(radius, width, field)
  for (const x of axles)
    for (const side of sides) {
      const mesh = tire.clone()
      mesh.name = `Wheel ${String(x)} ${side > 0 ? "right" : "left"}`
      mesh.userData.wheelRadius = radius
      mesh.position.set(x, radius, side * track)
      group.add(mesh)
    }
}
