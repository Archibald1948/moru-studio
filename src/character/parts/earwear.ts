import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { headShape, tube } from '../surface'
import { flower, plate, type Shape } from './decor'
import { hairLift, hatCovers } from './edges'
import { group, lerp, mesh, on, rad, swaying } from './shared'

export function buildEarwear(s: Spec) {
  const kind = str(s, 'acc.ear')
  if (kind === 'none') return null
  const h = headShape(s), g = group(), color = str(s, 'acc.earColor')
  if (kind === 'headset' || kind === 'catset' || kind === 'muff') {
    const muff = kind === 'muff', m = muff ? cloth(color) : vinyl(color, 0.55), pad = vinyl('#2d2c2e', 0.2), lift = Math.max(hairLift(s), hatCovers(s) ? 0.3 : 0) + 0.07
    const pts = Array.from({ length: 15 }, (_, i) => { const a = lerp(-86, 86, i / 14); return on(h, a < 0 ? -Math.PI / 2 : Math.PI / 2, Math.max(0.001, rad(Math.abs(a))), lift).p })
    g.add(mesh(tube(pts, () => 0.05, 72, 16), m))
    if (kind === 'catset') for (const d of [-1, 1]) {
      const { p, n } = on(h, d * Math.PI / 2, rad(32), lift), o = mesh(new THREE.ConeGeometry(0.19, 0.34, 4, 1), m); o.scale.z = 0.5; o.position.copy(p).addScaledVector(n, 0.14); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); g.add(o)
    }
    for (const d of [-1, 1]) {
      const { p } = on(h, d * Math.PI / 2, rad(95), Math.max(0.09, hairLift(s) * (num(s, 'hair.side') > 0.25 ? 1 : 0.4)) + 0.06), o = group()
      if (muff) { const f = mesh(new THREE.SphereGeometry(0.27, 30, 22), m); f.scale.x = 0.62; o.add(f); o.position.copy(p); g.add(o); continue }
      const cup = mesh(new THREE.CapsuleGeometry(0.2, 0.05, 14, 36), m); cup.rotation.z = Math.PI / 2; cup.scale.y = 0.55; cup.position.x = d * 0.06
      const cu = mesh(new THREE.TorusGeometry(0.17, 0.07, 18, 40), pad); cu.rotation.y = Math.PI / 2
      o.add(cup, cu); o.position.copy(p); g.add(o)
    }
    return g
  }
  const metal = new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.25, clearcoat: 0.6 })
  for (const d of [-1, 1]) {
    const { p } = on(h, d * rad(86), rad(108), 0.08), o = group()
    if (kind === 'bud') { const b = mesh(new THREE.SphereGeometry(0.075, 22, 16), vinyl(color, 0.8)), st = mesh(new THREE.CapsuleGeometry(0.03, 0.14, 6, 14), vinyl(color, 0.8)); st.position.set(0, -0.11, 0.03); o.add(b, st); o.position.copy(on(h, d * rad(80), rad(98), 0.06).p); g.add(o); continue }
    if (kind === 'drop') { const b = mesh(new THREE.SphereGeometry(0.03, 16, 12), metal), c = mesh(new THREE.SphereGeometry(0.062, 24, 18), metal); c.scale.y = 1.7; c.position.y = -0.18; o.add(b, c) }
    else if (kind === 'heart' || kind === 'star' || kind === 'moon') { const c = plate(kind as Shape, 0.1, metal); c.position.y = -0.15; c.rotation.y = d * 0.5; o.add(c) }
    else if (kind === 'flower') { const c = flower(0.11, color); c.position.y = -0.05; c.rotation.y = d * 0.7; o.add(c) }
    else if (kind === 'ball') { const b = mesh(new THREE.SphereGeometry(0.07, 24, 18), metal); b.position.y = -0.09; o.add(b) }
    else { const r = mesh(new THREE.TorusGeometry(0.11, 0.02, 14, 40), metal); r.position.y = -0.13; r.rotation.y = 0.5 * d; o.add(r) }
    o.position.copy(p); g.add(swaying(o, 0.8))
  }
  return g
}
