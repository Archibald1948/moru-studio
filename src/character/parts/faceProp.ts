import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { headShape, smooth, solveFront, tube } from '../surface'
import { flower } from './decor'
import { V, group, lerp, mesh, on, rad } from './shared'

/** 입가에 쓰거나 무는 소품 */
export function buildFaceProp(s: Spec) {
  const kind = str(s, 'acc.face')
  if (kind === 'none') return null
  const h = headShape(s), color = str(s, 'acc.faceColor'), g = group(), my = num(s, 'mouth.y')
  if (kind === 'mask') {
    const m = cloth(color, { side: THREE.DoubleSide }), A = 40, R = 22, P: number[] = [], I: number[] = []
    const wide = 0.68 * h.w, top = my + 0.3, low = Math.max(-0.86 * h.h, my - 0.42)
    const at = (u: number, v: number) => {
      const x = lerp(-wide, wide, u) * (1 - 0.22 * v * v), y = lerp(top - 0.09 * Math.abs(u * 2 - 1) ** 2, low + 0.14 * Math.abs(u * 2 - 1) ** 2, v), { point, normal } = solveFront(h, x, y)
      const edge = smooth(0, 0.14, Math.min(u, 1 - u)) * smooth(0, 0.12, Math.min(v, 1 - v))
      return point.addScaledVector(normal, 0.02 + 0.13 * edge + 0.012 * Math.sin(v * 16) * edge)
    }
    for (let i = 0; i <= A; i++) for (let j = 0; j <= R; j++) { const p = at(i / A, j / R); P.push(p.x, p.y, p.z); if (i < A && j < R) { const a = i * (R + 1) + j, b = a + R + 1; I.push(a, a + 1, b + 1, a, b + 1, b) } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); g.add(mesh(geo, m))
    for (const d of [0, 1]) for (const [v, phi] of [[0.14, 84], [0.82, 104]]) { const a = at(d, v), az = rad(94) * (d ? 1 : -1), b = on(h, az, rad(phi), 0.03).p, c = on(h, az * 0.78, rad(phi + 2), 0.03).p; g.add(mesh(tube([a, c, b], () => 0.014, 24, 8), m)) }
    return g
  }
  const { point } = solveFront(h, 0.1, my - 0.02), stick = (len: number, r: number, m: THREE.Material) => { const end = point.clone().add(V(len * 0.72, -len * 0.3, len * 0.62)); g.add(mesh(tube([point.clone().add(V(0, 0, -0.08)), point.clone().lerp(end, 0.5), end], () => r, 20, 10), m)); return end }
  if (kind === 'candy') { const e = stick(0.32, 0.018, vinyl('#fffaf2', 0.3)), b = mesh(new THREE.SphereGeometry(0.13, 30, 22), vinyl(color, 0.95)); b.position.copy(e); g.add(b) }
  if (kind === 'rose') { const e = stick(0.42, 0.016, vinyl('#4f7a4d', 0.2)), f = flower(0.17, color, color); f.position.copy(e); f.rotation.set(0.1, 0.5, 0); const l = mesh(new THREE.SphereGeometry(0.07, 16, 12), cloth('#4f7a4d')); l.scale.set(1.5, 0.5, 0.4); l.position.copy(point.clone().lerp(e, 0.55)).add(V(0.02, -0.06, 0)); g.add(f, l) }
  if (kind === 'leaf') { const e = stick(0.3, 0.013, vinyl(color, 0.2)); for (const d of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(0.1, 18, 14), cloth(color)); l.scale.set(1.5, 0.55, 0.3); l.position.copy(e).add(V(0.06, d * 0.05, 0)); l.rotation.z = d * 0.5; g.add(l) } }
  if (kind === 'bubble') { const b = mesh(new THREE.SphereGeometry(0.24, 36, 28), vinyl(color, 0.95, { transparent: true, opacity: 0.86 })); b.position.copy(solveFront(h, 0, my).point).add(V(0, 0, 0.19)); g.add(b) }
  return g
}
