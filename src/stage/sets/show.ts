import * as THREE from 'three'
import { FLOOR, around, floor, glow, group, mat, put, tint, type StageSet } from './kit'

/** 주름진 커튼. 반지름을 물결치게 해서 어느 각도에서도 주름이 보인다. */
function curtain(m: THREE.Material) {
  const g = new THREE.CylinderGeometry(9.5, 9.5, 20, 720, 1, true), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(x, z), k = 1 + 0.028 * Math.sin(a * 58) + 0.012 * Math.sin(a * 23 + 1); p.setX(i, x * k); p.setZ(i, z * k) }
  g.computeVertexNormals(); m.side = THREE.BackSide
  return put(g, m, 0, FLOOR + 10, 0)
}
export function show(): StageSet {
  const cloth = mat('#ffffff', 0.85), beam = new THREE.MeshBasicMaterial({ color: '#fff1d6', transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  const disc = floor(mat('#c79a6b', 0.5), 3.6); disc.position.y += 0.03
  const root = group(curtain(cloth), floor(mat('#4a3229', 0.55)), disc)
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; root.add(put(new THREE.SphereGeometry(0.08, 16, 12), glow('#ffdca0', 1.1), Math.sin(a) * 3.75, FLOOR + 0.08, Math.cos(a) * 3.75)) }
  for (const d of [-1, 1]) { const cone = new THREE.Mesh(new THREE.ConeGeometry(2.3, 13, 48, 1, true), beam); cone.position.set(d * 2.6, 2.6, -4.2); cone.rotation.z = -d * 0.36; root.add(cone) }
  const steel = mat('#2a2c2f', 0.35, { metalness: 0.5 })
  const mic = group(put(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 14), steel, 0, FLOOR + 1.3, 0), put(new THREE.CylinderGeometry(0.42, 0.46, 0.07, 40), steel, 0, FLOOR + 0.05, 0), put(new THREE.CapsuleGeometry(0.13, 0.22, 8, 20), mat('#9aa0a4', 0.35, { metalness: 0.7 }), 0, FLOOR + 2.72, 0))
  root.add(around(mic, 0.62, 3))
  return { root, paint: (c) => cloth.color.copy(tint(c, '#1c0b10', 0.72)) }
}
