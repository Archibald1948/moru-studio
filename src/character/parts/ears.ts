import * as THREE from 'three'
import { vinyl } from '../materials'
import { bool, num, str, type Spec } from '../params'
import { headShape, tube } from '../surface'
import { earsCovered, hairLift } from './edges'
import { buildExtraEar } from './earsExtra'
import { V, group, lerp, mesh, on, rad, swaying } from './shared'

export function buildEars(s: Spec) {
  const kind = str(s, 'ears.style')
  if (kind === 'none') return null
  const h = headShape(s), k = num(s, 'ears.size'), gloss = num(s, 'head.gloss')
  const col = bool(s, 'ears.own') ? str(s, 'ears.color') : str(s, 'head.skin')
  const mat = vinyl(col, gloss), inner = vinyl(str(s, 'ears.inner'), gloss)
  const g = group(), spread = num(s, 'ears.spread')
  if (kind === 'human' && earsCovered(s)) return null
  for (const d of [-1, 1]) {
    if (kind === 'human') {
      const { p } = on(h, d * rad(92), rad(96), 0)
      const o = group(), e = mesh(new THREE.SphereGeometry(0.17, 28, 20), mat); e.scale.set(0.62, 1.15, 0.82)
      const i = mesh(new THREE.SphereGeometry(0.105, 24, 16), inner, false); i.scale.set(0.5, 1.1, 0.75); i.position.set(d * 0.065, 0, 0.055)
      o.add(e, i); o.position.copy(p); o.rotation.y = d * -0.35; o.scale.setScalar(k); g.add(o); continue
    }
    if (buildExtraEar(kind, d, h, s, { mat, inner, size: k, spread }, g)) continue
    const az = d * rad(kind === 'bunny' ? 78 : 84), phi = rad(kind === 'bunny' ? lerp(10, 30, spread) : kind === 'horn' ? lerp(16, 40, spread) : lerp(26, 50, spread))
    const { p, n } = on(h, az, phi, kind === 'horn' ? hairLift(s) * 0.5 : hairLift(s) * 0.35)
    const o = group()
    if (kind === 'bear') {
      const e = mesh(new THREE.SphereGeometry(0.27, 36, 26), mat); e.scale.z = 0.55; e.position.y = 0.12
      const i = mesh(new THREE.SphereGeometry(0.17, 30, 20), inner, false); i.scale.z = 0.4; i.position.set(0, 0.13, 0.105); o.add(e, i)
    } else if (kind === 'cat') {
      const prof = (r: number, t: number) => new THREE.LatheGeometry([[0, t], [0.022, t - 0.012], [0.05, t - 0.06], [r * 0.62, t * 0.5], [r * 0.96, 0.06], [r, -0.06], [r * 0.9, -0.16]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 40)
      const e = mesh(prof(0.29, 0.5), mat); e.scale.z = 0.5
      const i = mesh(prof(0.19, 0.35), inner, false); i.scale.z = 0.4; i.position.set(0, 0.02, 0.075); o.add(e, i)
    } else if (kind === 'bunny') {
      const e = mesh(new THREE.SphereGeometry(0.2, 36, 30), mat); e.scale.set(0.95, 2.5, 0.55); e.position.y = 0.4
      const i = mesh(new THREE.SphereGeometry(0.125, 30, 24), inner, false); i.scale.set(0.85, 2.7, 0.4); i.position.set(0, 0.42, 0.075); o.add(e, i)
    } else o.add(mesh(tube([V(0, -0.08, 0), V(d * 0.05, 0.12, 0), V(d * 0.08, 0.3, 0.03), V(d * 0.02, 0.44, 0.07)], (t) => 0.105 * (1 - t) ** 0.75 + 0.012, 28, 18), mat))
    o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), n.clone().lerp(V(0, 1, 0), 0.35).normalize()); o.scale.setScalar(k)
    const wrap = group(o); g.add(kind === 'bunny' ? swaying(wrap, 0.16) : wrap)
  }
  return g
}
