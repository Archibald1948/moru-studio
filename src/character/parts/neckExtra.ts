import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { str, type Spec } from '../params'
import { tube } from '../surface'
import { bow, metal, pearl, plate } from './decor'
import { V, mesh } from './shared'

/** 높이별 가슴 앞면의 깊이 */
const CHEST = [[0, 0.42], [-0.1, 0.46], [-0.25, 0.57], [-0.4, 0.65], [-0.6, 0.69], [-2, 0.71]]
const chest = (y: number) => { const i = Math.max(1, CHEST.findIndex((c) => y >= c[0])), a = CHEST[i - 1], b = CHEST[i]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (a[0] - y) / (a[0] - b[0]))) }

/** 넥타이, 목걸이, 초커처럼 나중에 더한 목 소품. y, z는 목 앞의 자리 */
export function neckExtra(kind: string, s: Spec, y: number, z: number, g: THREE.Group) {
  const color = str(s, 'acc.neckColor'), m = cloth(color), shiny = metal(color)
  /** 목을 두르며 앞이 처지는 줄. deep은 앞쪽 깊이 */
  const loop = (deep: number, out: number) => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, f = Math.max(0, Math.cos(a)) ** 1.6; return V(Math.sin(a) * 0.46, 0.04 - f * deep, Math.cos(a) * 0.4 + f * out) })
  const cord = (deep: number, out: number, r: number, mat: THREE.Material) => g.add(mesh(tube(loop(deep, out), () => r, 140, 10, true), mat))
  switch (kind) {
    case 'tie': {
      const k = mesh(new THREE.CylinderGeometry(0.085, 0.055, 0.12, 4), m); k.rotation.y = Math.PI / 4; k.scale.z = 0.7; k.position.set(0, y - 0.1, Math.max(z + 0.04, chest(y - 0.1) + 0.06)); g.add(k)
      // 가슴 곡면을 따라 내려오도록 세로로 잘게 나눈 띠를 휜다.
      const t = mesh(new THREE.BoxGeometry(1, 1, 0.035, 6, 28, 1), m), p = t.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = 0.5 - p.getY(i), x = p.getX(i) * 2, wide = 0.045 + 0.075 * Math.min(1, u / 0.86), ty = y - 0.13 - u * 0.95 * (u > 0.86 ? 1 - Math.abs(x) * (u - 0.86) * 1.1 : 1)
        p.setXYZ(i, x * wide, ty, chest(ty) + 0.045 + p.getZ(i))
      }
      t.geometry.computeVertexNormals(); g.add(t); break
    }
    case 'ribbon': { const b = bow(0.17, m, 2.2); b.position.set(0, y - 0.12, z + 0.08); b.rotation.x = -0.16; g.add(b); break }
    case 'choker': { const o = mesh(new THREE.TorusGeometry(0.36, 0.04, 14, 64), m); o.rotation.x = Math.PI / 2 + 0.1; o.scale.set(1, 0.9, 1.5); o.position.y = 0.04; g.add(o); const h = plate('heart', 0.075, metal('#e8b64c')); h.position.set(0, -0.05, 0.42); g.add(h); break }
    case 'pearl': loop(0.3, 0.26).forEach((p, i) => { if (Math.cos((i / 40) * Math.PI * 2) > -0.4) g.add(pearl(0.046, vinyl(color, 0.95), p)) }); break
    case 'heart': case 'star': { cord(0.46, 0.32, 0.013, shiny); const p = plate(kind, 0.12, shiny); p.position.set(0, -0.54, 0.77); p.rotation.x = -0.12; g.add(p); break }
    case 'chain': { const pts = new THREE.CatmullRomCurve3(loop(0.42, 0.31), true), ring = new THREE.TorusGeometry(0.044, 0.017, 10, 20); for (let i = 0; i < 46; i++) { const o = mesh(ring, shiny); o.position.copy(pts.getPointAt(i / 46)); o.quaternion.setFromUnitVectors(V(1, 0, 0), pts.getTangentAt(i / 46)); o.rotateX(i % 2 ? 0.2 : 1.5); g.add(o) } break }
    case 'bandana': {
      const o = mesh(new THREE.TorusGeometry(0.44, 0.085, 16, 56), m); o.rotation.x = Math.PI / 2 + 0.08; o.scale.y = 0.94; o.position.y = 0; g.add(o)
      const t = mesh(new THREE.SphereGeometry(0.3, 32, 20), m), p = t.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const f = (0.3 - p.getY(i)) / 0.6; p.setX(i, p.getX(i) * (1.45 - f * 1.35)) } t.geometry.computeVertexNormals(); t.scale.set(1, 1, 0.3); t.position.set(0, y - 0.22, z + 0.04); t.rotation.x = -0.42; g.add(t); break
    }
    case 'medal': {
      for (const d of [-1, 1]) { const r = mesh(tube([V(d * 0.34, 0, 0.32), V(d * 0.24, -0.3, 0.6), V(d * 0.03, -0.66, 0.73)], () => 0.042, 30, 10), m); g.add(r) }
      const c = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 40), metal('#e8b64c')); c.rotation.x = Math.PI / 2 - 0.1; c.position.set(0, -0.82, 0.75); const st = plate('star', 0.085, metal('#fff0c0')); st.position.set(0, -0.82, 0.785); st.rotation.x = -0.1; g.add(c, st); break
    }
  }
}
