import { Group } from "three"
import {
  Parts,
  amber,
  chrome,
  frame,
  glass,
  lamp,
  sides,
  steel,
  wheels,
  yellow,
} from "./vehicle-parts.ts"

const green = 0x3e892c
const lime = 0x75b644
const red = 0xc02b24
const scarlet = 0xed4432

function cultivator(p: Parts) {
  const orange = 0xd55224
  p.box(steel, [-2.1, 0.61, 0], [1.3, 0.12, 0.2])
  for (const side of sides) {
    p.rod(orange, [-2.5, 0.64, 0], [-3.8, 0.74, side * 1.95], 0.085)
    p.rod(frame, [-2.12, 1.16, side * 0.32], [-3.3, 0.71, side * 0.28], 0.045)
    p.box(orange, [-4.21, 0.74, side * 1.86], [1.48, 0.14, 0.14])
    p.box(amber, [-4.96, 0.78, side * 2.28], [0.08, 0.1, 0.2])
  }
  for (const x of [-3.68, -4.52]) {
    p.box(orange, [x, 0.74, 0], [0.16, 0.16, 4.8])
    p.rod(frame, [x, 0.31, -2.38], [x, 0.31, 2.38], 0.065)
    for (let i = -7; i <= 7; i++) {
      const z = i * 0.31
      if (i % 3 === 0) p.rod(frame, [x, 0.73, z], [x, 0.31, z], 0.045)
      p.rod(steel, [x - 0.014, 0.31, z - 0.033], [x + 0.014, 0.31, z + 0.033], 0.305, 14)
    }
  }
  p.box(orange, [-4.89, 0.74, 0], [0.1, 0.1, 4.8])
}

function tractorCab(p: Parts) {
  p.box(green, [-0.9, 1.66, 0], [1.95, 0.74, 1.47], 0, 0.09)
  p.box(glass, [-0.91, 2.56, 0], [1.58, 1.19, 1.43], 0, 0.08)
  p.box(frame, [-0.92, 3.17, 0], [1.91, 0.13, 1.76], 0, 0.055)
  p.box(lime, [-0.92, 3.29, 0], [1.99, 0.22, 1.84], 0, 0.1)
  p.box(chrome, [-0.96, 3.44, 0], [0.33, 0.09, 0.34], 0, 0.04)
  p.rod(amber, [-1.58, 3.39, -0.65], [-1.58, 3.61, -0.65], 0.095)
  for (const s of sides) {
    for (const x of [-1.69, -1.04, -0.13]) {
      p.box(frame, [x, 2.55, s * 0.713], [0.075, 1.2, 0.07])
    }
    p.box(steel, [-0.9, 2.28, s * 0.76], [0.048, 0.18, 0.04])
    p.box(lamp, [-0.005, 3.17, s * 0.64], [0.07, 0.105, 0.31])
    p.rod(frame, [-0.17, 3.01, s * 0.69], [0.02, 2.99, s * 1.14], 0.026)
    p.box(frame, [0.02, 2.83, s * 1.14], [0.095, 0.34, 0.23], 0, 0.04)
    p.box(green, [-1.27, 2.02, s * 1.013], [1.78, 0.13, 0.66], 0, 0.063)
    p.box(amber, [-2.18, 2.02, s * 1.01], [0.08, 0.105, 0.27])
    for (let i = 0; i < 3; i++) p.box(steel, [0.025, 0.57 + 0.28 * i, s * 0.86], [0.48, 0.065, 0.36])
    p.rod(frame, [0.23, 0.52, s * 0.87], [0.23, 1.51, s * 0.87], 0.038)
  }
}

export function tractor(): Group {
  const group = new Group()
  group.name = "Field tractor and tandem harrow"
  const p = new Parts()
  p.box(frame, [0.05, 0.94, 0], [4.37, 0.6, 1.09], 0, 0.1)
  p.box(green, [1.03, 1.66, 0], [2.35, 1.02, 1.25], -0.045, 0.19)
  p.box(lime, [1.03, 2.14, 0], [1.99, 0.102, 1.08], -0.045, 0.05)
  p.box(frame, [2.2, 1.68, 0], [0.1, 0.71, 0.98], -0.045, 0.05)
  for (let i = -3; i <= 3; i++) p.box(steel, [2.257, 1.61 + i * 0.065, 0], [0.022, 0.017, 0.86])
  p.box(frame, [2.37, 0.85, 0], [0.55, 0.52, 1.15], 0, 0.06)
  for (let i = -4; i <= 4; i++) p.box(steel, [2.64, 0.86, i * 0.114], [0.04, 0.39, 0.037])
  p.rod(frame, [0.37, 1.35, -0.68], [0.37, 2.97, -0.68], 0.083)
  p.rod(steel, [0.37, 2.96, -0.68], [0.46, 3.12, -0.68], 0.078)
  for (const s of sides) {
    p.box(yellow, [1.12, 1.89, s * 0.626], [1.9, 0.092, 0.018], -0.045)
    p.box(lamp, [2.243, 1.92, s * 0.32], [0.08, 0.137, 0.32], 0, 0.04)
    for (let i = 0; i < 5; i++)
      p.box(frame, [0.66 + i * 0.1, 1.65, s * 0.629], [0.048, 0.27, 0.02], -0.2)
  }
  tractorCab(p)
  cultivator(p)
  group.add(p.finish("Tractor body and disc gangs"))
  wheels(group, [-1.23], 0.956, 0.57, 1.03, true)
  wheels(group, [1.55], 0.66, 0.43, 0.921, true)
  return group
}

function truckCab(p: Parts) {
  p.box(red, [4.81, 1.99, 0], [2.84, 1.82, 2.38], 0, 0.17)
  p.box(scarlet, [4.71, 3.04, 0], [2.61, 0.64, 2.33], 0, 0.25)
  p.box(glass, [6.203, 2.36, 0], [0.09, 0.887, 2.13], 0, 0.044)
  p.box(frame, [6.26, 2.36, 0], [0.03, 0.89, 0.046])
  p.box(red, [6.16, 2.89, 0], [0.38, 0.105, 2.38], 0, 0.04)
  p.box(frame, [6.244, 1.38, 0], [0.096, 0.82, 1.53], 0, 0.048)
  for (let i = 0; i < 5; i++) p.box(chrome, [6.3, 1.067 + 0.15 * i, 0], [0.029, 0.055, 1.43])
  p.box(chrome, [6.29, 0.691, 0], [0.28, 0.39, 2.4], 0, 0.08)
  p.box(yellow, [6.442, 0.72, 0], [0.023, 0.183, 0.45])
  for (const s of sides) {
    p.box(glass, [5.49, 2.36, s * 1.19], [1.16, 0.88, 0.052], 0, 0.026)
    p.box(frame, [4.86, 2.33, s * 1.199], [0.064, 1.02, 0.048])
    p.box(chrome, [4.99, 1.79, s * 1.21], [0.19, 0.06, 0.036])
    p.box(lamp, [6.24, 1.08, s * 0.971], [0.084, 0.22, 0.34], 0, 0.04)
    p.box(amber, [6.263, 1.27, s * 1.03], [0.044, 0.084, 0.207])
    for (const y of [2.13, 2.74]) p.rod(frame, [6.06, y, s * 1.16], [6.21, y, s * 1.45], 0.035)
    p.box(frame, [6.21, 2.44, s * 1.45], [0.156, 0.72, 0.22], 0, 0.064)
    p.box(chrome, [4.14, 0.51, s * 1.025], [1.05, 0.52, 0.38], 0, 0.1)
    p.box(chrome, [4.8, 1.61, s * 1.19], [2.69, 0.088, 0.052])
    p.box(frame, [5.34, 1.083, s * 1.034], [1.18, 0.094, 0.42], 0, 0.04)
  }
}

function trailer(p: Parts) {
  p.box(0xbcc7cb, [-1.76, 2.57, 0], [9.57, 2.73, 2.43], 0, 0.085)
  p.box(chrome, [-1.76, 3.934, 0], [9.55, 0.05, 2.4])
  for (const s of sides) {
    for (let i = 0; i < 38; i++)
      p.box(0x99aab1, [-6.39 + i * 0.25, 2.585, s * 1.22], [0.055, 2.5, 0.037])
    for (const y of [1.25, 3.886]) p.box(chrome, [-1.76, y, s * 1.225], [9.56, 0.113, 0.096])
    for (let i = 0; i < 12; i++)
      p.box(i % 2 ? amber : lamp, [-6.2 + 0.8 * i, 1.248, s * 1.277], [0.37, 0.059, 0.022])
    p.box(0xb4c3cb, [-6.553, 2.574, s * 0.583], [0.051, 2.51, 1.117])
    p.rod(frame, [-6.602, 1.37, s * 0.374], [-6.602, 3.789, s * 0.374], 0.039)
    p.box(chrome, [-6.642, 2.12, s * 0.528], [0.057, 0.068, 0.41])
    p.box(scarlet, [-6.41, 0.72, s * 0.96], [0.141, 0.188, 0.43])
    p.box(steel, [-1.59, 0.71, s * 1.051], [3.89, 0.25, 0.069])
    for (const x of [-3, 0.02]) p.box(frame, [x, 0.938, s * 1.01], [0.107, 0.55, 0.13])
  }
  p.box(steel, [-6.26, 0.72, 0], [0.26, 0.29, 2.32])
}

export function truck(): Group {
  const group = new Group()
  group.name = "Road tractor and van trailer"
  const p = new Parts()
  p.box(frame, [-0.17, 0.906, 0], [12.51, 0.52, 1.58])
  trailer(p)
  truckCab(p)
  group.add(p.finish("Cab and ribbed trailer"))
  wheels(group, [-5.46, -4.33, 1.62, 2.76, 5.34], 0.515, 0.396, 1.024)
  return group
}
