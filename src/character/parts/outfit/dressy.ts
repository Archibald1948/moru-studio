import * as THREE from 'three'
import { vinyl } from '../../materials'
import { str } from '../../params'
import { smooth, tube } from '../../surface'
import { bow } from '../decor'
import { V, lerp, mesh } from '../shared'
import { BOTTOM, scoop, vNeck, type Kit } from './kit'

const puff = (size: number, end: number) => (t: number) => size * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.04) / (end - 0.04)))) ** 0.7
const frill = (n: number, r: number) => (a: number) => r * (1 + 0.28 * Math.sin(a * n))

export function blouse(k: Kit) {
  k.torso(k.main).sleeve(k.plain, 0, 1, (t) => puff(0.11, 0.5)(t) + 0.02).cuff(k.trim, 0.5, 0.025, 0.02)
  k.ring(0.4, 0.05, 0.05, k.trim)
  k.hem(k.trim, () => -0.1, frill(26, 0.075), 0.03)
  const b = bow(0.13, k.trim, 1.6); b.position.copy(k.front(0, -0.24, 0.08)); b.rotation.x = -0.5; k.add(b)
  for (const d of [-1, 1]) k.strap(k.trim, [[d * 0.09, -0.36], [d * 0.09, -0.9], [d * 0.09, -1.5], [d * 0.09, BOTTOM]], 0.022, 0.01)
  k.buttons(vinyl(str(k.s, 'outfit.trim'), 0.7), [[0, -0.62], [0, -0.86], [0, -1.1], [0, -1.34]], 0.026, 0.008)
}
export function dress(k: Kit) {
  const top = (a: number) => { const b = Math.abs(a); return lerp(-0.4, -0.1, smooth(0.62, 0.78, b)) - (b > 2.2 ? 0.16 * smooth(2.2, 2.5, b) : 0) }
  // 허리에서 조였다가 치마가 퍼진다.
  k.torso(k.skin).sleeve(k.skin).panel(k.main, { top, lift: (a, y) => 0.03 + 0.34 * smooth(-1.36, BOTTOM, y) + 0.035 * smooth(-1.4, -1.9, y) * Math.sin(a * 11) })
  k.sleeve(k.plain, 0, 0.42, puff(0.17, 0.42)).cuff(k.trim, 0.41, 0.032, 0.02).hem(k.trim, top, 0.026, 0.028)
  k.hem(k.trim, () => -1.34, 0.05, 0.03)
  const b = bow(0.12, k.trim, 1.2); b.position.copy(k.front(0, -1.32, 0.09)); k.add(b)
}
export function offshoulder(k: Kit) {
  const top = () => -0.52
  k.torso(k.skin).sleeve(k.skin).panel(k.main, { top }).sleeve(k.plain, 0.3, 1, 0.03)
  // 어깨를 드러내고 가슴과 팔을 한 번에 두르는 프릴
  const w = k.w, pts = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return V(Math.sin(a) * (1.02 * w + 0.17), -0.62 - 0.05 * Math.cos(a * 2) + 0.012 * Math.sin(a * 16), Math.cos(a) * 0.68) })
  const o = mesh(tube(pts, (t) => 0.085 * (1 + 0.22 * Math.sin(t * Math.PI * 2 * 28)), 240, 14, true), k.trim); o.scale.y = 1.35; o.position.y = 0.22; k.add(o)
}
export function sailor(k: Kit) {
  k.torso(k.main).sleeve(k.plain).cuff(k.trim, 0.93, 0.05, 0.01)
  const low = (a: number) => { const b = Math.abs(a); return b < 1.57 ? lerp(-0.78, -0.42, smooth(0, 0.95, b)) : lerp(-0.42, -0.72, smooth(1.8, 2.35, b)) }
  const neck = vNeck(-0.62, 0.5, 0)
  k.panel(k.skin, { top: () => 0.04, bottom: (a) => neck(a) - 0.05, lift: 0.012 })
  k.panel(k.trim, { top: neck, bottom: low, lift: 0.045 })
  k.hem(k.plain, (a) => low(a) + 0.075, 0.012, 0.05)
  const b = bow(0.17, k.inner, 1.9); b.position.copy(k.front(0, -0.76, 0.09)); b.rotation.x = -0.12; k.add(b)
}
export function hanbok(k: Kit) {
  k.torso(k.main).sleeve(k.plain, 0, 1, (t) => 0.03 + 0.12 * smooth(0.25, 0.8, t)).cuff(k.trim, 0.9, 0.05, 0.13)
  // 저고리 아래로 치마가 풍성하게 퍼진다.
  k.panel(k.inner, { top: () => -1.2, lift: (a, y) => 0.05 + 0.15 * smooth(-1.1, -1.7, y) + 0.03 * Math.sin(a * 14) * smooth(-1.2, -1.6, y) })
  const white = vinyl('#fffaf2', 0.1)
  k.strap(k.trim, [[-2.9, 0], [-1.6, 0.0], [-0.75, -0.12], [-0.25, -0.42], [0.12, -0.72], [0.3, -0.98]], 0.075, 0.02)
  k.strap(k.trim, [[2.9, 0], [1.6, 0.0], [0.75, -0.12], [0.3, -0.38], [0.02, -0.6]], 0.075, 0.01)
  k.strap(white, [[-2.9, 0.05], [-1.6, 0.05], [-0.66, -0.07], [-0.18, -0.36], [0.12, -0.6]], 0.036, 0.075)
  k.strap(white, [[2.9, 0.05], [1.6, 0.05], [0.66, -0.07], [0.22, -0.34], [0.02, -0.5]], 0.036, 0.065)
  const p = k.front(0.22, -0.92, 0.09), tie = bow(0.1, k.inner, 0); tie.position.copy(p); k.add(tie)
  for (const [dx, len] of [[-0.05, 0.95], [0.07, 0.75]]) { const t = mesh(new THREE.CapsuleGeometry(0.05, len, 6, 14), k.inner); t.scale.z = 0.3; t.position.set(p.x + dx, p.y - len / 2 - 0.05, p.z + 0.05); t.rotation.set(-0.16, 0, dx * 0.8); k.add(t) }
}
export function halter(k: Kit) {
  const top = scoop(-0.36, -0.95, -0.74)
  k.torso(k.skin).sleeve(k.skin).panel(k.main, { top }).hem(k.trim, top, 0.02, 0.02)
  for (const d of [-1, 1]) k.strap(k.trim, [[d * 0.3, -0.42], [d * 0.5, -0.16], [d * 1.2, 0.03], [d * 2.4, 0.08], [d * 3.1, 0.06]], 0.036, 0.02)
}
