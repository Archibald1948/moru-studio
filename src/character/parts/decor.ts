import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { V, group, lerp, mesh } from './shared'

/** 여러 부위가 함께 쓰는 작은 장식. 모두 원점에 놓이고 앞(+z)을 본다. */
export type Shape = 'heart' | 'star' | 'moon' | 'bolt' | 'petal'
export function outline(kind: Shape, r: number): THREE.Vector2[] {
  const p = (x: number, y: number) => new THREE.Vector2(x * r, y * r)
  if (kind === 'star') return Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 0.5 : 1; return p(Math.cos(a) * k, Math.sin(a) * k) })
  if (kind === 'bolt') return [[0.15, 1], [-0.55, -0.12], [-0.05, -0.08], [-0.2, -1], [0.55, 0.2], [0.05, 0.16]].map(([x, y]) => p(x, y))
  if (kind === 'moon') return [...Array.from({ length: 20 }, (_, i) => { const a = 0.75 + (i / 19) * (Math.PI * 2 - 1.5); return p(Math.cos(a), Math.sin(a)) }), ...Array.from({ length: 14 }, (_, i) => { const a = -1.15 - (i / 13) * (Math.PI * 2 - 2.3); return p(0.42 + Math.cos(a) * 0.76, Math.sin(a) * 0.76) })]
  if (kind === 'petal') return Array.from({ length: 50 }, (_, i) => { const a = (i / 50) * Math.PI * 2, k = 0.55 + 0.45 * Math.abs(Math.cos(a * 2.5)) ** 0.8; return p(Math.sin(a) * k, Math.cos(a) * k) })
  return Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, c = Math.cos(a); return p(Math.sin(a) ** 3, (13 * c - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 + 0.1) })
}
export function plate(kind: Shape, r: number, m: THREE.Material, depth = 0.25) {
  const b = r * 0.12
  const o = mesh(new THREE.ExtrudeGeometry(new THREE.Shape(outline(kind, r * 0.9)), { depth: r * depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 8 }), m)
  o.geometry.translate(0, 0, (-r * depth) / 2); return o
}

/** 리본. tails가 있으면 끈이 아래로 늘어진다. */
export function bow(r: number, m: THREE.Material, tails = 0) {
  const g = group()
  for (const d of [-1, 1]) {
    const geo = new THREE.SphereGeometry(r, 28, 20), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * lerp(0.42, 1.12, (p.getX(i) * d) / (2 * r) + 0.5))
    geo.computeVertexNormals()
    const o = mesh(geo, m); o.scale.z = 0.5; o.position.x = d * r; o.rotation.z = d * 0.12; g.add(o)
    if (tails) { const t = mesh(new THREE.CapsuleGeometry(r * 0.3, r * tails, 6, 16), m); t.scale.z = 0.35; t.position.set(d * r * 0.42, -r * (0.3 + tails * 0.5), -r * 0.1); t.rotation.z = d * 0.22; g.add(t) }
  }
  const k = mesh(new THREE.SphereGeometry(r * 0.4, 20, 16), m); k.scale.set(0.9, 1.1, 0.95); k.position.z = r * 0.2; g.add(k)
  return g
}
export function flower(r: number, color: string, heart = '#f2c14e') {
  const g = group(), m = cloth(color)
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, o = mesh(new THREE.SphereGeometry(r * 0.46, 18, 14), m); o.scale.z = 0.45; o.position.set(Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0); g.add(o) }
  const c = mesh(new THREE.SphereGeometry(r * 0.3, 16, 12), vinyl(heart, 0.3)); c.scale.z = 0.7; c.position.z = r * 0.16; g.add(c)
  return g
}
export const metal = (color: string) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.55, roughness: 0.28, clearcoat: 0.5, side: THREE.DoubleSide })
export const pearl = (r: number, m: THREE.Material, at: THREE.Vector3) => { const o = mesh(new THREE.SphereGeometry(r, 16, 12), m); o.position.copy(at); return o }

/** 물체의 앞면이 법선을 향하게 세운다. */
export function face(o: THREE.Object3D, p: THREE.Vector3, n: THREE.Vector3) {
  o.position.copy(p)
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(n, V(0, 0, 0), Math.abs(n.y) > 0.95 ? V(0, 0, -1) : V(0, 1, 0)))
  return o
}
