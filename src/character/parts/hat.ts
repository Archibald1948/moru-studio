import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { headShape, shellGeometry, surfacePoint } from '../surface'
import { hairLift, hatEdge } from './edges'
import { capHat, type HatKit } from './hats/covering'
import { openHat } from './hats/open'
import { V, group, lerp, mesh, on, swaying } from './shared'

export function buildHat(s: Spec) {
  const kind = str(s, 'acc.hat')
  if (kind === 'none') return null
  const h = headShape(s), edge = hatEdge(s), m = cloth(str(s, 'acc.hatColor')), t = cloth(str(s, 'acc.hatTrim')), g = group()
  const lift = 0.12
  // 정수리가 납작해 보이지 않게 위쪽을 띄운다.
  const dome = (extra = 0, mat: THREE.Material = m) => mesh(shellGeometry(h, { edge, thick: (_, k) => lift + extra * Math.cos(k * Math.PI * 0.5), az: 128 }), mat)
  const band = (a: number, b: number, th: number, mat: THREE.Material) => mesh(shellGeometry(h, { start: (az) => edge(az) - a, edge: (az) => edge(az) + b, thick: () => th, az: 144, rows: 20 }), mat)
  if (kind === 'beanie') {
    g.add(dome(0.2), mesh(shellGeometry(h, { start: (az) => edge(az) - 0.26, edge: (az) => edge(az) + 0.04, thick: (az) => 0.2 + 0.014 * Math.cos(az * 44), az: 440, rows: 20 }), m))
    const p = mesh(new THREE.IcosahedronGeometry(0.17, 4), t), a = on(h, 0, 0.001, lift + 0.3).p
    const pos = p.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const k = 1 + 0.07 * Math.sin(pos.getX(i) * 90) * Math.sin(pos.getY(i) * 90) * Math.sin(pos.getZ(i) * 90); pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k) }
    p.geometry.computeVertexNormals(); p.position.copy(a); g.add(swaying(group(p), 0.05))
  }
  /** 머리를 빙 두르는 챙. reach는 뻗는 길이, drop은 처지는 정도 */
  const brim = (from: number, to: number, reach: (f: number) => number, drop: (az: number, u: number) => number, mat: THREE.Material) => {
    const A = 72, R = 10, P: number[] = [], I: number[] = []
    for (const top of [1, 0]) for (let a = 0; a <= A; a++) {
      const f = a / A, az = lerp(from, to, f), { p, n } = on(h, az, edge(az) - 0.03, 0.09), out = V(n.x, 0, n.z).normalize()
      for (let r = 0; r <= R; r++) {
        const u = r / R, q = p.clone().addScaledVector(out, u * reach(f))
        q.y += drop(az, u) + (top ? 0.016 : -0.016) * Math.sqrt(Math.max(0, 1 - u ** 6)); P.push(q.x, q.y, q.z)
      }
    }
    const row = R + 1, side = (A + 1) * row
    for (let a = 0; a < A; a++) for (let r = 0; r < R; r++) { const i = a * row + r, j = i + row; I.push(i, i + 1, j + 1, i, j + 1, j, side + i, side + j + 1, side + i + 1, side + i, side + j, side + j + 1) }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals()
    return mesh(b, mat)
  }
  if (kind === 'cap') {
    g.add(dome(0.16), band(0.12, 0.01, 0.15, t), brim(-1.05, 1.05, (f) => 0.12 + 0.52 * Math.max(0, Math.cos((f - 0.5) * Math.PI)) ** 0.6, (az, u) => -0.1 * u * u - 0.09 * Math.abs(Math.sin(az)) ** 2 * u, t))
    const n = mesh(new THREE.SphereGeometry(0.04, 18, 12), t); n.scale.y = 0.6; n.position.copy(on(h, 0, 0.001, lift + 0.17).p); g.add(n)
  }
  if (kind === 'bucket') g.add(dome(0.24), band(0.12, 0.01, 0.15, t), brim(0, Math.PI * 2, () => 0.34, (_, u) => -0.3 * u ** 1.15, m))
  const kit: HatKit = { s, h, g, m, t, edge, lift, dome, band, brim }
  capHat(kind, kit); openHat(kind, kit)
  if (kind === 'crown') {
    const gold = new THREE.MeshPhysicalMaterial({ color: str(s, 'acc.hatColor'), metalness: 0.55, roughness: 0.32, clearcoat: 0.4, side: THREE.DoubleSide }), N = 160, P: number[] = [], I: number[] = []
    const base = surfacePoint(h, 0, 1, 0).y + hairLift(s) * (str(s, 'hair.style') === 'spiky' ? 2.6 : 1) - 0.2, r0 = 0.44 * Math.min(h.w, h.d)
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, tip = Math.abs(((i / N) * 6 % 1) * 2 - 1), y = 0.24 + 0.24 * tip ** 1.4; P.push(Math.cos(a) * r0, base, Math.sin(a) * r0, Math.cos(a) * r0 * (1 + y * 0.45), base + y, Math.sin(a) * r0 * (1 + y * 0.45)); if (i < N) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2) } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); g.add(mesh(b, gold))
    const rim = mesh(new THREE.TorusGeometry(r0 * 1.01, 0.035, 14, 80), gold); rim.rotation.x = Math.PI / 2; rim.position.y = base + 0.03; g.add(rim)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, o = mesh(new THREE.SphereGeometry(0.045, 18, 14), vinyl(str(s, 'acc.hatTrim'), 0.9)); o.position.set(Math.cos(a) * r0 * 1.22, base + 0.5, Math.sin(a) * r0 * 1.22); g.add(o) }
  }
  g.rotation.z = num(s, 'acc.hatTilt') * -0.26
  return g
}
