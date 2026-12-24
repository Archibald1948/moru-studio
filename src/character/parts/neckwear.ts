import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { str, type Spec } from '../params'
import { neckExtra } from './neckExtra'
import { group, lerp, mesh } from './shared'

export function buildNeckwear(s: Spec) {
  const kind = str(s, 'acc.neck')
  if (kind === 'none') return null
  const m = cloth(str(s, 'acc.neckColor')), g = group()
  const y = str(s, 'outfit.style') === 'hoodie' ? -0.12 : -0.04, z = str(s, 'outfit.style') === 'hoodie' ? 0.6 : 0.5
  if (kind === 'bow') {
    for (const d of [-1, 1]) { const o = mesh(new THREE.SphereGeometry(0.15, 28, 20), m); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * lerp(0.45, 1.15, (p.getX(i) * d) / 0.3 + 0.5)); o.geometry.computeVertexNormals(); o.scale.z = 0.5; o.position.set(d * 0.15, y - 0.06, z); g.add(o) }
    const k = mesh(new THREE.SphereGeometry(0.06, 20, 16), m); k.scale.set(0.9, 1.1, 0.9); k.position.set(0, y - 0.06, z + 0.03); g.add(k)
  } else if (kind === 'scarf') {
    for (const [r, yy, t] of [[0.54, 0.0, 0.15], [0.5, 0.15, 0.13]]) { const o = mesh(new THREE.TorusGeometry(r, t, 20, 64), m); o.rotation.x = Math.PI / 2; o.scale.y = 0.86; o.position.y = yy; g.add(o) }
    const t = mesh(new THREE.CapsuleGeometry(0.12, 0.5, 10, 20), m); t.scale.z = 0.5; t.position.set(0.26, -0.36, 0.66); t.rotation.set(-0.12, 0.2, 0.08); g.add(t)
  } else if (kind === 'bell') {
    const o = mesh(new THREE.TorusGeometry(0.43, 0.035, 14, 64), m); o.rotation.x = Math.PI / 2 + 0.12; o.scale.y = 0.95; o.position.y = y + 0.05; g.add(o)
    const b = mesh(new THREE.SphereGeometry(0.095, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#e8b64c', metalness: 0.75, roughness: 0.3 })); b.position.set(0, y - 0.1, z); g.add(b)
    const sl = mesh(new THREE.BoxGeometry(0.1, 0.014, 0.05), vinyl('#4a3415'), false); sl.position.set(0, y - 0.13, z + 0.07); g.add(sl)
  } else neckExtra(kind, s, y, z, g)
  return g
}
