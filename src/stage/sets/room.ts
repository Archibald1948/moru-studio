import * as THREE from 'three'
import { FLOOR, around, box, floor, glow, group, mat, put, seeded, tint, wall, type StageSet } from './kit'

function shelf() {
  const wood = mat('#8a5f43', 0.7), rnd = seeded(11), g = new THREE.Group(), colors = ['#b5533c', '#e3b45c', '#40605a', '#e9dfcc', '#54708c', '#7a3e46']
  const books = colors.map((c) => mat(c))
  g.add(box(0.12, 5, 0.9, wood, -1.6, FLOOR + 2.5, 0), box(0.12, 5, 0.9, wood, 1.6, FLOOR + 2.5, 0), box(3.2, 5, 0.06, mat('#6d4a35'), 0, FLOOR + 2.5, -0.42))
  for (let row = 0; row < 5; row++) {
    const y = FLOOR + 0.1 + row * 1.2; g.add(box(3.2, 0.1, 0.9, wood, 0, y, 0))
    if (row === 4) break
    for (let x = -1.45; x < (row % 2 ? 0.5 : 1.2);) { const w = 0.12 + rnd() * 0.14, h = 0.65 + rnd() * 0.35; g.add(box(w, h, 0.6, books[Math.floor(rnd() * books.length)], x + w / 2, y + 0.05 + h / 2, 0.05)); x += w + 0.015 }
  }
  return g
}
function plant() {
  const leaf = mat('#4e7a56', 0.65, { side: THREE.DoubleSide }), g = group(put(new THREE.CylinderGeometry(0.55, 0.42, 0.9, 32), mat('#d8c9b4'), 0, FLOOR + 0.45, 0))
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, up = 0.35 + (i % 4) * 0.16, l = put(new THREE.SphereGeometry(0.5, 20, 14), leaf, 0, 0, 0); l.scale.set(0.42, 1.5, 0.08)
    l.position.set(Math.sin(a) * 0.55 * (1.3 - up), FLOOR + 1.0 + up * 1.5, Math.cos(a) * 0.55 * (1.3 - up)); l.rotation.set(Math.cos(a) * (1 - up), 0, -Math.sin(a) * (1 - up)); g.add(l)
  }
  return g
}
function window3() {
  const frame = mat('#f1ece2', 0.6), g = group(put(new THREE.PlaneGeometry(3.4, 4.2), glow('#dcecf2', 1.05), 0, 1.2, 0))
  for (const x of [-1.75, 0, 1.75]) g.add(box(0.14, 4.4, 0.2, frame, x, 1.2, 0.05))
  for (const y of [-0.95, 1.6, 3.35]) g.add(box(3.6, 0.14, 0.2, frame, 0, y, 0.05))
  const cloth = mat('#ece2d0', 0.95, { side: THREE.DoubleSide })
  for (const d of [-1, 1]) {
    const p = new THREE.PlaneGeometry(1.2, 6, 40, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 22) * 0.09)
    p.computeVertexNormals(); g.add(put(p, cloth, d * 2.3, 0.75, 0.25))
  }
  return g
}
export function room(): StageSet {
  const paint = mat('#ffffff', 0.95), rug = mat('#ffffff', 1), base = mat('#efe8db')
  const lamp = group(put(new THREE.CylinderGeometry(0.04, 0.04, 4.4, 12), mat('#3a3a3a', 0.4), 0, FLOOR + 2.2, 0), put(new THREE.CylinderGeometry(0.5, 0.75, 0.9, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe3b0', side: THREE.DoubleSide }), 0, FLOOR + 4.6, 0), put(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 32), mat('#3a3a3a', 0.4), 0, FLOOR + 0.04, 0))
  const mat2 = floor(rug, 4.2); mat2.position.y += 0.02
  const root = group(wall(paint, 10), floor(mat('#a57b58', 0.75)), mat2, put(new THREE.CylinderGeometry(9.95, 9.95, 0.5, 96, 1, true), Object.assign(base, { side: THREE.BackSide }), 0, FLOOR + 0.25, 0),
    around(window3(), -0.42, 9.6), around(shelf(), 0.42, 9), around(plant(), 0.06, 8.2), around(lamp, 0.78, 7.6), around(shelf(), -1.5, 9), around(window3(), 1.6, 9.6), around(plant(), -1.02, 8.2))
  return { root, paint: (c) => { paint.color.copy(tint(c, '#ffffff', 0.15)); rug.color.copy(tint(c, '#5b3f38', 0.5)) } }
}
