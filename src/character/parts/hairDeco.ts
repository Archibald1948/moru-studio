import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { bool, num, str, type Spec } from '../params'
import { headShape, tube } from '../surface'
import { bow, face, flower, pearl, plate, type Shape } from './decor'
import { topLift } from './edges'
import { V, group, lerp, mesh, on, rad } from './shared'

/** 머리핀, 리본, 머리띠 */
export function buildHairDeco(s: Spec) {
  const kind = str(s, 'acc.hair')
  if (kind === 'none') return null
  const h = headShape(s), k = num(s, 'acc.hairSize'), side = bool(s, 'acc.hairSide') ? -1 : 1, lift = topLift(s), color = str(s, 'acc.hairColor'), m = cloth(color), shiny = vinyl(color, 0.7), g = group()
  const stick = (o: THREE.Object3D, az: number, phi: number, extra = 0.03, turn = 0) => { const { p, n } = on(h, rad(az), rad(phi), lift + extra); o.scale.multiplyScalar(k); const w = face(group(o), p, n); o.rotation.z += turn; g.add(w) }
  const band = (mat: THREE.Material, r: number) => g.add(mesh(tube(Array.from({ length: 21 }, (_, i) => { const a = lerp(-92, 92, i / 20); return on(h, a < 0 ? -Math.PI / 2 : Math.PI / 2, Math.max(0.001, rad(Math.abs(a))), lift + 0.01).p.add(V(0, 0, 0.12)) }), () => r, 80, 14), mat))
  switch (kind) {
    case 'ribbon': stick(bow(0.21, m, 1.1), side * 58, 42, 0.04, -side * 0.35); break
    case 'bigbow': { const o = bow(0.36, m, 0); o.scale.setScalar(k); o.position.copy(on(h, Math.PI, rad(12), lift).p).add(V(0, 0.16 * k, 0)); g.add(o); break }
    case 'pin': for (const i of [0, 1]) { const o = mesh(new THREE.CapsuleGeometry(0.034, 0.3, 6, 14), shiny); o.scale.z = 0.6; o.rotation.z = Math.PI / 2; stick(o, side * 46, 56 + i * 7, 0.01, side * 0.3) } break
    case 'star': case 'heart': case 'moon': stick(plate(kind as Shape, 0.19, shiny), side * 48, 52, 0.04, -side * 0.2); break
    case 'flower': stick(flower(0.25, color), side * 62, 46, 0.05); break
    case 'pearls': for (let i = 0; i < 5; i++) { const { p } = on(h, side * rad(34 + i * 7), rad(54 + i * 2.5), lift + 0.02); g.add(pearl(0.055 * k, shiny, p)) } break
    case 'band': band(m, 0.06 * k); break
    case 'bandbow': { band(m, 0.045 * k); const o = bow(0.19, m, 0); o.scale.setScalar(k); o.position.copy(on(h, side * Math.PI / 2, rad(24), lift + 0.12).p).add(V(0, 0, 0.14)); o.rotation.z = -side * 0.4; g.add(o); break }
    case 'maid': {
      band(vinyl('#fffaf4', 0.1), 0.04)
      const f = cloth('#fffaf4')
      for (let i = 0; i < 13; i++) { const a = lerp(-62, 62, i / 12), { p, n } = on(h, a < 0 ? -Math.PI / 2 : Math.PI / 2, Math.max(0.001, rad(Math.abs(a))), lift + 0.09 * k), o = mesh(new THREE.SphereGeometry(0.115 * k, 18, 14), f); o.scale.z = 0.35; o.position.copy(p).add(V(0, 0, 0.12)); o.quaternion.setFromUnitVectors(V(0, 1, 0), n); g.add(o) }
      break
    }
    case 'bunnyband': case 'catband': {
      band(m, 0.045)
      for (const d of [-1, 1]) {
        const { p, n } = on(h, d * Math.PI / 2, rad(kind === 'catband' ? 34 : 18), lift), o = group(), pink = cloth('#f6b7b0')
        if (kind === 'catband') { const e = mesh(new THREE.ConeGeometry(0.22, 0.4, 32), m); e.scale.z = 0.45; e.position.y = 0.17; const i = mesh(new THREE.ConeGeometry(0.13, 0.26, 28), pink, false); i.scale.z = 0.4; i.position.set(0, 0.14, 0.055); o.add(e, i) }
        else { const e = mesh(new THREE.SphereGeometry(0.16, 28, 22), m); e.scale.set(0.9, 2.7, 0.5); e.position.y = 0.4; const i = mesh(new THREE.SphereGeometry(0.1, 24, 18), pink, false); i.scale.set(0.8, 2.9, 0.4); i.position.set(0, 0.41, 0.05); o.add(e, i) }
        o.position.copy(p).add(V(0, 0, 0.12)); o.quaternion.setFromUnitVectors(V(0, 1, 0), n.lerp(V(0, 1, 0), 0.35).normalize()); o.scale.setScalar(k); g.add(o)
      }
    }
  }
  return g
}
