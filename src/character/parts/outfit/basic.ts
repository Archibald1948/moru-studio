import * as THREE from 'three'
import { vinyl } from '../../materials'
import { str } from '../../params'
import { tube } from '../../surface'
import { V, mesh } from '../shared'
import { scoop, type Kit } from './kit'

/** 셔츠 깃. 블라우스와 조끼도 함께 쓴다. */
export function collar(k: Kit, m: THREE.Material) {
  for (const d of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.lineTo(d * 0.36, 0.1); sh.lineTo(d * 0.44, -0.1); sh.quadraticCurveTo(d * 0.3, -0.24, d * 0.17, -0.31); sh.closePath()
    const c = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), m)
    c.position.set(d * 0.02, 0.0, 0.42); c.rotation.set(-0.42, d * 0.42, 0); k.add(c)
  }
  k.ring(0.4, 0.06, 0.03, m)
}
export function hood(k: Kit, m: THREE.Material) {
  // 목 뒤에서 두툼하고 앞으로 올수록 얇아지는 후드
  const pts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, b = (1 - Math.cos(a)) / 2; return V(Math.sin(a) * (0.5 + b * 0.12) * Math.sqrt(k.w), -0.06 + b * 0.14, Math.cos(a) * 0.42 - b * 0.14) })
  k.add(mesh(tube(pts, (t) => 0.1 + 0.14 * ((1 - Math.cos(t * Math.PI * 2)) / 2), 96, 22, true), m))
}
export function crew(k: Kit) { k.torso(k.main).sleeve(k.plain).ring(0.42, 0.055, 0, k.trim, 0.06) }
export function tee(k: Kit) { k.torso(k.main).sleeve(k.skin).sleeve(k.plain, 0, 0.44, 0.045).cuff(k.trim, 0.43, 0.018, 0.045).ring(0.42, 0.045, 0, k.trim, 0.06) }
export function turtle(k: Kit) {
  k.torso(k.main).sleeve(k.plain)
  const c = mesh(new THREE.CylinderGeometry(0.4, 0.43, 0.2, 48), k.trim); c.scale.z = 0.86; c.position.y = 0.06
  k.add(c).ring(0.4, 0.06, 0.16, k.trim).ring(0.42, 0.05, -0.03, k.trim)
}
export function hoodie(k: Kit) {
  k.torso(k.main).sleeve(k.plain); hood(k, k.plain)
  for (const d of [-1, 1]) {
    k.add(mesh(tube([V(d * 0.15, -0.09, 0.5), V(d * 0.17, -0.3, 0.63), V(d * 0.16, -0.62, 0.66)], () => 0.018, 20, 10), k.trim))
    const tip = mesh(new THREE.CapsuleGeometry(0.026, 0.06, 6, 12), k.trim); tip.position.set(d * 0.16, -0.66, 0.66); k.add(tip)
  }
}
export function shirt(k: Kit) {
  k.torso(k.main).sleeve(k.plain); collar(k, k.trim)
  k.buttons(vinyl(str(k.s, 'outfit.trim'), 0.6), [[0, -0.5], [0, -0.74], [0, -0.98], [0, -1.22]], 0.028, 0.006)
}
export function tank(k: Kit) {
  const top = scoop(-0.46, -0.4, -0.66)
  k.torso(k.skin).sleeve(k.skin).panel(k.main, { top }).hem(k.trim, top, 0.02, 0.018)
  for (const d of [-1, 1]) k.strap(k.plain, [[d * 0.62, -0.56], [d * 0.72, -0.3], [d * 0.95, -0.12], [d * 1.57, -0.06], [d * 2.2, -0.12], [d * 2.45, -0.34], [d * 2.5, -0.54]], 0.05, 0.012)
}
