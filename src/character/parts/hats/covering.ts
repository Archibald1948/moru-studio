import * as THREE from 'three'
import { cloth } from '../../materials'
import { type Spec } from '../../params'
import { surfacePoint, tube, type HeadShape } from '../../surface'
import { V, group, lerp, mesh, on, swaying } from '../shared'

export interface HatKit {
  s: Spec; h: HeadShape; g: THREE.Group; m: THREE.Material; t: THREE.Material; edge: (az: number) => number; lift: number
  dome: (extra?: number, mat?: THREE.Material) => THREE.Mesh
  band: (a: number, b: number, thick: number, mat: THREE.Material) => THREE.Mesh
  brim: (from: number, to: number, reach: (f: number) => number, drop: (az: number, u: number) => number, mat: THREE.Material) => THREE.Mesh
}
const ball = (r: number, m: THREE.Material, at: THREE.Vector3) => { const o = mesh(new THREE.SphereGeometry(r, 26, 20), m); o.position.copy(at); return o }

/** 머리를 덮어 누르는 모자 */
export function capHat(kind: string, { h, g, m, t, edge, lift, dome, band, brim }: HatKit) {
  const top = surfacePoint(h, 0, 1, 0).y, rim = on(h, 0, edge(0), 0).p.y, full = Math.PI * 2
  switch (kind) {
    case 'beret': {
      const o = mesh(new THREE.SphereGeometry(1, 56, 36), m); o.scale.set(h.w * 1.16, 0.34, h.d * 1.18); o.position.set(0.14, lerp(rim, top, 0.72), -0.05); o.rotation.set(-0.12, 0, -0.17)
      const stem = mesh(new THREE.CapsuleGeometry(0.025, 0.08, 6, 12), m); stem.position.set(0.2, lerp(rim, top, 0.72) + 0.36, -0.05); g.add(dome(0.05), band(0.1, 0.02, 0.14, t), o, stem); break
    }
    case 'straw': g.add(dome(0.2), band(0.16, 0.0, 0.17, t), brim(0, full, () => 0.66, (az, u) => -0.1 * u * u + 0.04 * Math.sin(az * 3) * u, m)); break
    case 'newsboy': {
      const o = mesh(new THREE.SphereGeometry(1, 56, 36), m); o.scale.set(h.w * 1.12, 0.4, h.d * 1.16); o.position.set(0, lerp(rim, top, 0.7), 0.0); o.rotation.x = 0.12; const b = mesh(new THREE.SphereGeometry(0.05, 18, 12), t); b.position.set(0, lerp(rim, top, 0.7) + 0.4, 0)
      g.add(dome(0.05), band(0.12, 0.02, 0.15, m), o, b, brim(-0.95, 0.95, (f) => 0.1 + 0.36 * Math.max(0, Math.cos((f - 0.5) * Math.PI)) ** 0.6, (_, u) => -0.12 * u, m)); break
    }
    case 'witch': {
      const r = 0.84 * Math.min(h.w, h.d) + lift, y = lerp(rim, top, 0.42)
      g.add(dome(0.05), brim(0, full, () => 0.62, (az, u) => -0.06 * u + 0.05 * Math.sin(az * 2 + 1) * u, m), band(0.17, -0.02, 0.17, t), mesh(tube([V(0, y, 0), V(0, y + 0.55, 0), V(0.07, y + 1.05, -0.04), V(0.36, y + 1.36, -0.08), V(0.62, y + 1.28, -0.08)], (u) => r * (1 - u) ** 1.05 + 0.03, 60, 40), m)); break
    }
    case 'santa': {
      const y = lerp(rim, top, 0.5), r = 0.86 * Math.min(h.w, h.d) + lift, o = group(mesh(tube([V(0, 0, 0), V(0.06, 0.5, 0), V(0.46, 0.86, 0), V(0.95, 0.62, 0.05), V(1.14, 0.2, 0.08)], (u) => r * (1 - u) ** 0.95 + 0.05, 60, 36), m), ball(0.17, t, V(1.15, 0.12, 0.09)))
      o.position.y = y; g.add(dome(0.05), swaying(o, 0.06), band(0.2, 0.04, 0.24, t)); break
    }
    case 'chef': {
      const w = cloth('#fdfaf4'), y = top + 0.18; g.add(dome(0.05, w)); const c = mesh(new THREE.CylinderGeometry(0.8 * h.w, 0.84 * h.w, 0.56, 56), w); c.scale.z = h.d / h.w; c.position.y = y - 0.12; g.add(c, band(0.14, 0.02, 0.15, t))
      for (let i = 0; i < 9; i++) { const a = (i / 9) * full; g.add(ball(0.42, w, V(Math.sin(a) * 0.62 * h.w, y + 0.36, Math.cos(a) * 0.62 * h.d))) } g.add(ball(0.62, w, V(0, y + 0.42, 0))); break
    }
    case 'grad': {
      const y = top + 0.2, b = mesh(new THREE.BoxGeometry(1.9, 0.06, 1.9), m); b.rotation.set(0.14, Math.PI / 4, 0, 'XYZ'); b.position.y = y; g.add(dome(0.05), b, ball(0.05, t, V(0, y + 0.05, 0)))
      const o = group(mesh(tube([V(0, 0.05, 0), V(0.5, 0.05, 0.42), V(0.74, 0.0, 0.6), V(0.76, -0.45, 0.62)], () => 0.018, 40, 8), t)), f = mesh(new THREE.ConeGeometry(0.06, 0.24, 18), t); f.position.set(0.76, -0.5, 0.62); o.add(f); o.position.y = y; g.add(o); break
    }
    case 'bear': {
      g.add(dome(0.1), band(0.14, 0.03, 0.17, m)); for (const d of [-1, 1]) { const { p } = on(h, d * Math.PI / 2, 0.68, lift + 0.12), e = ball(0.25, m, p), i = ball(0.15, t, p.clone().add(V(0, 0, 0.11))); e.scale.z = 0.6; i.scale.z = 0.4; g.add(e, i) } break
    }
    case 'frog': {
      g.add(dome(0.1), band(0.14, 0.03, 0.17, m)); const k = cloth('#26302b')
      for (const d of [-1, 1]) { const { p } = on(h, d * 0.62, 0.52, lift + 0.12); g.add(ball(0.24, m, p), ball(0.16, t, p.clone().add(V(0, 0.02, 0.12))), ball(0.085, k, p.clone().add(V(0, 0.02, 0.225)))) } break
    }
  }
}
