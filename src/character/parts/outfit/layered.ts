import { vinyl } from '../../materials'
import { str } from '../../params'
import { smooth } from '../../surface'
import { lerp, mesh } from '../shared'
import { collar, hood } from './basic'
import { BOTTOM, scoop, vNeck, type Kit } from './kit'
import * as THREE from 'three'

const high = () => 0.02
/** 앞이 열린 겉옷. 위쪽은 V자로 벌어지고 close 아래로는 여민다. */
const opening = (deep: number, wide: number, rest: number) => (y: number) => lerp(rest, wide, smooth(deep, 0, y))
const line = (y0: number, y1: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => [0, lerp(y0, y1, i / (n - 1))])

export function cardigan(k: Kit) {
  const gap = opening(-1.05, 0.62, 0.02)
  k.torso(k.inner).ring(0.39, 0.035, -0.03, k.inner, 0.06).sleeve(k.plain, 0, 1, 0.03).cuff(k.trim, 0.93, 0.05, 0.02).panel(k.main, { top: high, open: gap, lift: 0.055 })
  for (const d of [-1, 1]) k.strap(k.trim, Array.from({ length: 12 }, (_, i) => { const y = lerp(0.02, BOTTOM, i / 11); return [d * (gap(y) + 0.02), y] }), 0.045, 0.055)
  k.buttons(vinyl(str(k.s, 'outfit.trim'), 0.7), line(-1.12, -1.78, 4), 0.036, 0.11)
}
export function blazer(k: Kit) {
  const gap = opening(-1.15, 0.6, 0.015)
  k.torso(k.inner).sleeve(k.plain, 0, 1, 0.03).panel(k.main, { top: high, open: gap, lift: 0.055 }); collar(k, k.inner)
  // 접힌 깃
  const wing = (y: number) => 0.3 * smooth(-1.15, -0.62, y) * (1 - 0.45 * smooth(-0.55, -0.5, y))
  for (const d of [-1, 1]) {
    const P: number[] = [], I: number[] = [], R = 30, C = 8
    for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) {
      const y = lerp(-0.06, -1.15, r / R), u = c / C, p = k.at(d * (gap(y) - 0.01 + wing(y) * u), y, 0.075 + 0.028 * Math.sin(Math.PI * u))
      P.push(p.x, p.y, p.z)
      if (r < R && c < C) { const i = r * (C + 1) + c, j = i + C + 1; if (d > 0) I.push(i, j, j + 1, i, j + 1, i + 1); else I.push(i, j + 1, j, i, i + 1, j + 1) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals()
    k.add(mesh(g, k.trim))
  }
  k.buttons(vinyl(str(k.s, 'outfit.trim'), 0.8), [[0.05, -1.26], [0.05, -1.56]], 0.042, 0.075)
}
export function varsity(k: Kit) {
  k.torso(k.inner).sleeve(k.trim, 0, 1, 0.045).cuff(k.plain, 0.93, 0.06, 0.02).panel(k.main, { top: high, open: opening(-0.55, 0.42, 0.015), lift: 0.06 })
  k.ring(0.44, 0.075, 0.01, k.plain, 0.06).ring(0.445, 0.02, 0.05, k.trim, 0.06)
  k.buttons(vinyl(str(k.s, 'outfit.trim'), 0.8), line(-0.62, -1.7, 5), 0.036, 0.075)
}
export function padding(k: Kit) {
  const ridge = (y: number) => 0.1 + 0.075 * Math.abs(Math.sin(y * 9.5))
  k.torso(k.plain).panel(k.main, { top: high, lift: (_, y) => ridge(y) }).sleeve(k.plain, 0, 1, (t) => 0.05 + 0.065 * Math.abs(Math.sin(t * 19)))
  k.strap(k.trim, [[0, -0.1], [0, -0.6], [0, -1.2], [0, BOTTOM]], 0.026, 0.165)
  k.ring(0.47, 0.13, 0.04, k.plain).ring(0.45, 0.05, 0.15, k.trim)
}
export function zipup(k: Kit) {
  const gap = opening(-1.0, 0.5, 0.012)
  k.torso(k.inner).ring(0.4, 0.035, 0, k.inner, 0.06).sleeve(k.plain, 0, 1, 0.03).panel(k.main, { top: high, open: gap, lift: 0.055 }); hood(k, k.plain)
  for (const d of [-1, 1]) k.strap(k.trim, Array.from({ length: 12 }, (_, i) => { const y = lerp(-0.12, BOTTOM, i / 11); return [d * (gap(y) + 0.01), y] }), 0.02, 0.055)
}
export function vest(k: Kit) {
  const top = vNeck(-0.82, 0.62, -0.06)
  k.torso(k.inner).sleeve(k.inner); collar(k, k.inner)
  k.panel(k.main, { top, lift: 0.05 }).hem(k.trim, top, 0.034, 0.045)
  for (const t of [0.17]) k.cuff(k.trim, t, 0.04, 0.05)
}
export function overalls(k: Kit) {
  const top = (a: number) => { const b = Math.abs(a); return b > 1.57 ? lerp(-1.25, -0.8, smooth(2.1, 2.5, b)) : lerp(-0.66, -1.25, smooth(0.52, 0.68, b)) }
  k.torso(k.inner).sleeve(k.inner).ring(0.39, 0.035, -0.03, k.inner, 0.06).panel(k.main, { top, lift: 0.045 })
  for (const d of [-1, 1]) k.strap(k.plain, [[d * 0.46, -0.78], [d * 0.56, -0.42], [d * 0.8, -0.16], [d * 1.57, -0.1], [d * 2.3, -0.2], [d * 2.55, -0.9]], 0.06, 0.03)
  k.buttons(vinyl(str(k.s, 'outfit.trim'), 0.8), [[-0.36, -0.76], [0.36, -0.76]], 0.055, 0.1)
}
export function bustier(k: Kit) {
  const top = scoop(-0.7, -0.8, -0.8)
  k.torso(k.inner).sleeve(k.inner).ring(0.39, 0.035, -0.03, k.inner, 0.06).panel(k.main, { top, lift: 0.045 }).hem(k.trim, top, 0.028, 0.045)
  for (const d of [-1, 1]) k.strap(k.trim, [[d * 0.55, -0.72], [d * 0.72, -0.3], [d * 1.0, -0.12], [d * 1.57, -0.06], [d * 2.3, -0.2], [d * 2.5, -0.8]], 0.03, 0.03)
}
