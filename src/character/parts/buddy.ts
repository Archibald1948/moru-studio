import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { bool, num, str, type Spec } from '../params'
import { tube } from '../surface'
import { V, group, mesh } from './shared'

/** 어깨에 올라앉은 친구 */
export function buildBuddy(s: Spec) {
  const kind = str(s, 'acc.buddy')
  if (kind === 'none') return null
  const color = str(s, 'acc.buddyColor'), m = cloth(color), dark = vinyl('#2b2320', 0.8), pop = vinyl('#ee8a3c', 0.3), o = group()
  const ball = (x: number, y: number, z: number, r: number, mat: THREE.Material, sx = 1, sy = 1, sz = 1) => { const b = mesh(new THREE.SphereGeometry(r, 28, 20), mat); b.position.set(x, y, z); b.scale.set(sx, sy, sz); o.add(b); return b }
  const eyes = (x: number, y: number, z: number, r = 0.024) => { for (const d of [-1, 1]) ball(d * x, y, z, r, dark) }
  if (kind === 'chick') { ball(0, 0.2, 0, 0.21, m, 1, 0.96, 1); eyes(0.075, 0.25, 0.185); const b = mesh(new THREE.ConeGeometry(0.038, 0.075, 16), pop); b.rotation.x = Math.PI / 2; b.position.set(0, 0.205, 0.225); o.add(b); for (const d of [-1, 1]) { ball(d * 0.2, 0.17, 0, 0.085, m, 0.45, 0.9, 1).rotation.z = d * 0.4; ball(d * 0.07, 0.0, 0.09, 0.035, pop, 1, 0.5, 1.4) } o.add(mesh(tube([V(0, 0.38, 0), V(0.01, 0.45, 0), V(0.05, 0.47, 0)], () => 0.014, 12, 8), m)) }
  if (kind === 'cat') { ball(0, 0.12, -0.05, 0.18, m, 1, 0.85, 1.1); ball(0, 0.32, 0.05, 0.17, m, 1.12, 0.92, 0.95); eyes(0.07, 0.34, 0.205); ball(0, 0.295, 0.212, 0.016, vinyl('#e58c8c', 0.4)); for (const d of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.065, 0.12, 20), m); e.scale.z = 0.6; e.position.set(d * 0.11, 0.47, 0.04); e.rotation.z = -d * 0.25; o.add(e); ball(d * 0.07, 0.01, 0.12, 0.045, m) } o.add(mesh(tube([V(0.1, 0.05, -0.18), V(0.28, 0.08, -0.16), V(0.32, 0.28, -0.1)], () => 0.032, 20, 10), m)) }
  if (kind === 'ghost') { const b = mesh(new THREE.LatheGeometry([[0, 0.5], [0.09, 0.48], [0.16, 0.4], [0.185, 0.28], [0.19, 0.12], [0.22, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 48), cloth(color, { side: THREE.DoubleSide })), p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.1) p.setY(i, p.getY(i) + 0.03 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 6)); b.geometry.computeVertexNormals(); o.add(b); eyes(0.06, 0.33, 0.165, 0.028); ball(0, 0.265, 0.18, 0.022, dark, 1, 1.3, 0.6) }
  if (kind === 'slime') { ball(0, 0.13, 0, 0.23, vinyl(color, 0.95, { transparent: true, opacity: 0.88 }), 1.05, 0.8, 1); eyes(0.08, 0.15, 0.2, 0.026); o.add(mesh(tube([V(-0.03, 0.1, 0.225), V(0, 0.085, 0.23), V(0.03, 0.1, 0.225)], () => 0.008, 12, 8), dark)) }
  const d = bool(s, 'acc.buddySide') ? -1 : 1
  o.position.set(d * 1.0 * num(s, 'outfit.shoulder'), -0.27, 0.16); o.rotation.set(0, -d * 0.12, -d * 0.12); o.scale.setScalar(1.15)
  return o
}
