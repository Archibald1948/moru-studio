import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { smooth, tube } from '../surface'
import { bow } from './decor'
import { Kit } from './outfit/kit'
import { V, group, lerp, mesh } from './shared'

/** 등에 다는 소품. 정면에서도 어깨 옆으로 보이도록 넓게 편다. */
export function buildBack(s: Spec) {
  const kind = str(s, 'acc.back')
  if (kind === 'none') return null
  const color = str(s, 'acc.backColor'), g = group(), m = cloth(color), k = num(s, 'acc.backSize'), kit = new Kit(s)
  const wings = (make: (d: number) => THREE.Object3D) => { for (const d of [-1, 1]) { const o = make(d); o.position.set(d * 0.3, -0.5, -0.62); o.scale.setScalar(k * 1.4); g.add(o) } }
  if (kind === 'angel') wings((d) => {
    const o = group()
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 7; i++) {
      const t = i / 6, a = lerp(1.05, -0.5, t), len = (layer ? 0.42 : 0.72) * lerp(1.15, 0.7, t), f = mesh(new THREE.SphereGeometry(1, 20, 14), m)
      f.scale.set(len * 0.62, 0.15, 0.06); f.position.set(d * (0.32 + Math.cos(a) * len * 0.72), 0.12 + Math.sin(a) * len * 0.85, layer * 0.06 - i * 0.008); f.rotation.z = d * a; o.add(f)
    }
    o.rotation.y = d * 0.22; return o
  })
  if (kind === 'bat') wings((d) => {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(d * 0.4, 0.75, d * 1.25, 0.8); sh.quadraticCurveTo(d * 1.12, 0.45, d * 1.22, 0.1); sh.quadraticCurveTo(d * 0.95, 0.22, d * 0.82, -0.18); sh.quadraticCurveTo(d * 0.6, 0.04, d * 0.42, -0.36); sh.quadraticCurveTo(d * 0.24, -0.08, 0, -0.25); sh.closePath()
    const o = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 3 }), vinyl(color, 0.35)); o.rotation.y = d * 0.22; return o
  })
  if (kind === 'fairy') wings((d) => {
    const o = group(), w = new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.62, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })
    for (const [x, y, rx, ry, r] of [[0.72, 0.42, 0.78, 0.4, 0.62], [0.56, -0.3, 0.52, 0.3, -0.5]]) { const f = mesh(new THREE.SphereGeometry(1, 32, 20), w, false); f.scale.set(rx, ry, 0.025); f.position.set(d * x, y, 0); f.rotation.z = d * r; o.add(f) }
    o.rotation.y = d * 0.25; return o
  })
  if (kind === 'cape') {
    const gap = (y: number) => lerp(0.75, 1.25, smooth(-0.2, -1.6, y))
    kit.panel(cloth(color, { side: THREE.DoubleSide }), { top: () => 0.02, open: gap, lift: (a, y) => 0.09 + 0.3 * k * smooth(-0.1, -1.4, y) + 0.035 * Math.sin(a * 10) * smooth(-0.4, -1.2, y) + 0.2 * smooth(-0.25, -0.6, y) * Math.abs(Math.sin(a)) })
    const b = bow(0.12, m, 1.4); b.position.copy(kit.front(0, -0.14, 0.12)); b.rotation.x = -0.5; kit.add(b)
    return kit.g
  }
  if (kind === 'bag') {
    const strap = vinyl(color, 0.3), b = mesh(new THREE.CapsuleGeometry(0.52, 0.5, 14, 36), m); b.scale.set(1.2 * k, k, 0.6 * k); b.position.set(0, -0.85, -0.92); g.add(b)
    const p = mesh(new THREE.CapsuleGeometry(0.2, 0.3, 10, 24), strap); p.rotation.z = Math.PI / 2; p.scale.z = 0.5; p.position.set(0, -1.1, -1.25); g.add(p)
    for (const d of [-1, 1]) kit.strap(strap, [[d * 0.66, -1.5], [d * 0.62, -0.95], [d * 0.7, -0.42], [d * 0.95, -0.14], [d * 1.57, -0.04], [d * 2.3, -0.16]], 0.065, 0.08)
    g.add(kit.g)
  }
  if (kind === 'bow') { const b = bow(0.82 * k, m, 1.1); b.position.set(0, -0.3, -0.9); g.add(b) }
  if (kind === 'tail') g.add(mesh(tube([V(0.2, -1.7, -0.7), V(0.7, -1.75, -1.0), V(1.3 * k, -1.4, -0.9), V(1.45 * k, -0.75 * k, -0.7), V(1.2 * k, -0.35 * k, -0.6)], (t) => 0.1 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 0.9)) * k * (t > 0.92 ? Math.max(0.05, (1 - t) / 0.08) : 1) - (t > 0.92 ? 0.1 * ((t - 0.92) / 0.08) : 0), 60, 22), m))
  return g
}
