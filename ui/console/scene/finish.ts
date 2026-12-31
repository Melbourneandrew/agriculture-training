import * as T from "three"

// Ground contacts complement the wide-area sun shadow at close range.
export function contact(width: number, depth: number, height: number) {
  const tile = document.createElement("canvas")
  tile.width = tile.height = 128
  const ctx = tile.getContext("2d")
  if (!ctx) throw new Error("Missing canvas")
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, "#170e09cf")
  g.addColorStop(0.62, "#170e098a")
  g.addColorStop(1, "#170e0900")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(width, depth),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(tile), transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = height
  return shadow
}

export function atmosphere(scene: T.Scene) {
  const canvas = document.createElement("canvas")
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas unavailable")
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, "#235db8")
  g.addColorStop(0.4, "#479be2")
  g.addColorStop(0.47, "#a6dbff")
  g.addColorStop(0.5, "#ffefd1")
  g.addColorStop(0.51, "#788668")
  g.addColorStop(1, "#43432a")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 1024, 512)
  let n = 17
  const rand = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
  for (let i = 0; i < 34; i++) {
    const x = rand() * 1024,
      y = 178 + rand() * 69
    for (let j = 0; j < 25; j++) {
      const size = 6 + 15 * rand()
      ctx.save()
      ctx.translate(x + rand() * 72, y + rand() * 8)
      ctx.scale(1, 0.36)
      const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, size)
      haze.addColorStop(0, "#ffffff6a")
      haze.addColorStop(1, "#ffffff00")
      ctx.fillStyle = haze
      ctx.fillRect(-size, -size, size * 2, size * 2)
      ctx.restore()
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.mapping = T.EquirectangularReflectionMapping
  scene.environment = tex
  scene.environmentIntensity = 0.28
  scene.background = tex
}
