export type Ctx = CanvasRenderingContext2D
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const rgba = (hex: string, a: number) =>
  `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`

export function star(c: Ctx, x: number, y: number, r: number) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.5 : r
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  c.closePath()
}
export function heart(c: Ctx, x: number, y: number, r: number) {
  c.beginPath()
  c.moveTo(x, y - r)
  c.bezierCurveTo(x - r * 1.7, y + r * 0.1, x - r * 0.75, y + r * 1.35, x, y + r * 0.45)
  c.bezierCurveTo(x + r * 0.75, y + r * 1.35, x + r * 1.7, y + r * 0.1, x, y - r)
}
export function moon(c: Ctx, x: number, y: number, r: number) {
  c.beginPath(); c.arc(x, y, r, 0.75, Math.PI * 2 - 0.75); c.arc(x + r * 0.42, y, r * 0.76, -1.1, 1.1, true); c.closePath()
}
export function drop(c: Ctx, x: number, y: number, r: number) {
  c.beginPath(); c.moveTo(x, y + r * 1.5); c.bezierCurveTo(x + r * 0.3, y + r * 0.7, x + r, y + r * 0.3, x + r, y - r * 0.2)
  c.arc(x, y - r * 0.2, r, 0, Math.PI, true); c.bezierCurveTo(x - r, y + r * 0.3, x - r * 0.3, y + r * 0.7, x, y + r * 1.5)
}
/** 꽃잎 다섯 장. 가운데는 부르는 쪽에서 칠한다. */
export function petals(c: Ctx, x: number, y: number, r: number) {
  c.beginPath()
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, px = x + Math.sin(a) * r * 0.56, py = y + Math.cos(a) * r * 0.56; c.moveTo(px + r * 0.44, py); c.arc(px, py, r * 0.44, 0, Math.PI * 2) }
}
export const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => {
  c.beginPath(); c.ellipse(x, y, Math.max(0.0001, rx), Math.max(0.0001, ry), rot, 0, Math.PI * 2)
}
