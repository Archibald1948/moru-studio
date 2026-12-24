import * as THREE from 'three'
import { num, str, type Spec } from '../params'
import { tube, type HeadShape } from '../surface'
import { hairLift } from './edges'
import { V, group, lerp, mesh, on, rad, swaying } from './shared'

/** 머리 껍질 위에 따로 얹는 가닥: 시스루 앞머리와 얼굴 옆 애교머리 */
export function buildLocks(s: Spec, h: HeadShape, mat: THREE.Material, paint: (g: THREE.BufferGeometry) => THREE.BufferGeometry) {
  const g = group(), lift = hairLift(s)
  if (str(s, 'hair.bangs') === 'see') {
    const end = lerp(58, 86, num(s, 'hair.bangsLength'))
    for (let i = 0; i < 11; i++) {
      const az = lerp(-36, 36, i / 10), low = end + [4, -3, 3, -2, 4, -4, 5, -2, 3, -4, 4][i], bend = [4, 2, -3, 3, -2, 2, 3, -2, 3, -2, -4][i]
      const pts = Array.from({ length: 8 }, (_, j) => { const t = j / 7; return on(h, rad(az + bend * t * t), rad(lerp(36, low, t)), lerp(lift * 0.7, 0.03, t)).p })
      g.add(mesh(paint(tube(pts, (t) => 0.043 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.73)) + 0.002, 26, 10)), mat))
    }
  }
  const len = num(s, 'hair.lock')
  if (len > 0.03) for (const d of [-1, 1]) {
    const pts = [58, 72, 86, 98].map((phi, i) => on(h, d * rad(56 + i * 2), rad(phi), lerp(lift * 0.8, 0.06, i / 3)).p), root = pts[0].clone(), last = pts[3]
    for (const t of [0.35, 0.7, 1]) pts.push(V(last.x - d * 0.1 * Math.sin(t * Math.PI), last.y - t * len * 1.1, last.z + 0.05 * t))
    const o = mesh(paint(tube(pts.map((p) => p.sub(root)), (t) => 0.075 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.68)) + 0.003, 44, 12)), mat)
    const w = group(o); w.position.copy(root); g.add(swaying(w, 0.12))
  }
  return g
}
