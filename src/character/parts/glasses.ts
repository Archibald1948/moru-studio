import * as THREE from 'three'
import { cloth, vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { headShape, solveFront, tube, type HeadShape } from '../surface'
import { V, group, lerp, mesh, on, rad } from './shared'

export function buildGlasses(s: Spec) {
  const kind = str(s, 'acc.glasses')
  if (kind === 'none') return null
  const h = headShape(s), k = num(s, 'acc.glassesSize'), x = num(s, 'eyes.spacing'), y = num(s, 'eyes.y') - 0.01
  const r = Math.min(0.27 * k, x * 0.86), mat = vinyl(str(s, 'acc.glassesColor'), 0.75), g = group()
  const lens = new THREE.MeshPhysicalMaterial({ color: str(s, 'acc.lens'), transparent: true, opacity: Math.max(0.04, num(s, 'acc.lensAlpha')), roughness: 0.06, clearcoat: 1, depthWrite: false, envMapIntensity: 1.3 })
  if (kind === 'patch') return eyepatch(s, h, x, y, k)
  const outline = (d: number) => Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a)
    if (kind === 'square') { const q = Math.pow(Math.abs(c) ** 5 + Math.abs(n) ** 5, -1 / 5); return V(c * q * r * 1.04, n * q * r * 0.8, 0) }
    if (kind === 'cat') { const o = c * d; return V(c * r * 1.08, n * r * 0.8 + Math.max(0, n) * Math.max(0, o) * r * 0.62, 0) }
    if (kind === 'heart') return V(r * 1.12 * n ** 3, (r * 1.12 * (13 * c - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16 + r * 0.1, 0)
    if (kind === 'oval') return V(c * r * 1.08, n * r * 0.68, 0)
    if (kind === 'aviator') return V(c * r * (1.06 + n * 0.12) - d * r * 0.05 * Math.min(0, n), n * r * (n < 0 ? 1.02 : 0.72), 0)
    if (kind === 'half') return V(c * r * 1.1, n * r * (n < 0 ? 0.78 : 0.52), 0)
    if (kind === 'star') { const b = Math.PI / 5, m = Math.abs((((a - Math.PI / 2) % (2 * b)) + 2 * b) % (2 * b) - b) / b, q = r * lerp(0.72, 1.24, m); return V(c * q, n * q, 0) }
    if (kind === 'flower') { const q = r * (0.98 + 0.16 * Math.cos((a - Math.PI / 2) * 5)); return V(c * q, n * q, 0) }
    return V(c * r, n * r, 0)
  })
  const at: THREE.Vector3[] = []
  for (const d of kind === 'mono' ? [1] : [-1, 1]) {
    const { point, normal } = solveFront(h, d * x, y), o = group(), pts = outline(d)
    o.add(kind === 'half' ? mesh(tube(pts.slice(0, 25), () => 0.026, 60, 12), mat) : mesh(tube(pts, () => 0.022, 96, 12, true), mat), mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)))), lens, false))
    // 얼굴 곡면에 파묻히지 않도록 렌즈 바깥쪽 끝까지 여유를 둔다.
    o.position.copy(point).add(V(0, 0, 0.085)); o.rotation.y = Math.atan2(normal.x, normal.z) * 0.75
    g.add(o); at.push(o.position.clone())
    if (kind === 'mono') { const e = on(h, rad(88), rad(92), 0.05).p, p = o.position.clone().add(V(r * 0.95, -r * 0.3, 0)); g.add(mesh(tube([p, V(lerp(p.x, e.x, 0.45), p.y - 0.42, lerp(p.z, e.z, 0.35) + 0.12), e], () => 0.011, 40, 8), mat)); return g }
    const hinge = V(d * r * 1.02, r * 0.18, 0).applyEuler(o.rotation).add(o.position), ear = on(h, d * rad(96), rad(86), 0.03).p
    g.add(mesh(tube([hinge, V(lerp(hinge.x, ear.x, 0.6) + d * 0.09, hinge.y, lerp(hinge.z, ear.z, 0.45)), ear], () => 0.018, 24, 10), mat))
  }
  const half = x - r * 0.92, mz = solveFront(h, 0, y).point.z + 0.1
  g.add(mesh(tube([V(-half, y + r * 0.14, at[0].z + 0.02), V(0, y + r * 0.26, Math.max(mz, at[0].z + 0.04)), V(half, y + r * 0.14, at[1].z + 0.02)], () => 0.02, 20, 10), mat))
  return g
}

/** 한쪽 눈을 가리는 안대와 머리를 두르는 끈 */
function eyepatch(s: Spec, h: HeadShape, x: number, y: number, k: number) {
  const mat = cloth(str(s, 'acc.glassesColor')), g = group(), { point, normal } = solveFront(h, x, y), r = 0.27 * k
  const o = mesh(new THREE.SphereGeometry(r, 32, 24), mat); o.scale.set(1.05, 0.95, 0.24); o.position.copy(point).addScaledVector(normal, 0.03); o.rotation.y = Math.atan2(normal.x, normal.z); g.add(o)
  // 안대 자리에서 시작해 이마를 비스듬히 지나 뒤통수까지 한 바퀴 돈다. 머리카락이 있으면 그 밑으로 들어간다.
  const az0 = Math.atan2(point.x / h.w, point.z / h.d)
  g.add(mesh(tube(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2, turn = Math.sin(a - az0); return on(h, a, rad(92 + turn * (turn < 0 ? 38 : 8)), 0.02).p }), () => 0.022, 160, 10, true), mat))
  return g
}
