import * as THREE from 'three'
import { hairMaterial, vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { headShape, tube } from '../surface'
import { hairLift } from './edges'
import { V, group, lerp, mesh, on, rad, swaying } from './shared'

const plump = (k: number, thin = 1) => (t: number) => k * thin * (0.075 + 0.15 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.8) * (t > 0.93 ? Math.max(0.03, (1 - t) / 0.07) : 1)

/** 묶은 머리. 높이 묶으면 튀어나가고, 낮게 묶으면 어깨 앞으로 넘어온다. */
export function buildHairExtra(s: Spec) {
  const kind = str(s, 'hair.extra')
  if (kind === 'none') return null
  const h = headShape(s), k = num(s, 'hair.extraSize'), lift = hairLift(s), g = group()
  const { mat, paint } = hairMaterial(str(s, 'hair.color'), str(s, 'hair.tip'), num(s, 'hair.gloss'))
  const tieMat = vinyl(str(s, 'hair.tie'), 0.3), tie = () => mesh(new THREE.TorusGeometry(0.1 * k, 0.04, 12, 28), tieMat)
  const put = (o: THREE.Group, az: number, phi: number, sway: number, up = lift) => { o.position.copy(on(h, rad(az), rad(phi), up).p); g.add(swaying(o, sway)); return o }

  const tail = (dir: number) => {
    const o = group(mesh(paint(tube([V(0, 0, 0), V(dir * 0.24 * k, 0.05 * k, -0.06), V(dir * 0.4 * k, -0.3 * k, -0.06), V(dir * 0.36 * k, -0.72 * k, 0), V(dir * 0.46 * k, -1.0 * k, 0.03)], plump(k), 48, 20)), mat))
    const r = tie(); r.rotation.y = Math.PI / 2; r.position.set(dir * 0.05, 0.01, 0); o.add(r); return o
  }
  /** 목 옆에서 시작해 어깨 앞으로 넘어오는 길 */
  const over = (d: number) => new THREE.CatmullRomCurve3([V(0, 0.05, 0), V(d * 0.1, -0.24, 0.2), V(d * 0.02, -0.58, 0.68), V(-d * 0.16, -0.62 - 0.4 * k, 1.06), V(-d * 0.18, -0.62 - 0.85 * k, 1.12)])
  const low = (d: number) => { const o = group(mesh(paint(tube(over(d).getPoints(8), plump(k, 0.85), 56, 20)), mat)); const r = tie(); r.position.set(d * 0.05, -0.1, 0.07); r.rotation.x = 1.1; o.add(r); return o }
  const braid = (d: number, thick: number) => {
    const c = over(d), o = group(), N = Math.round(9 + 3 * k), a = new THREE.Color(str(s, 'hair.color')), b = new THREE.Color(str(s, 'hair.tip'))
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), vinyl('#ffffff', num(s, 'hair.gloss')), N * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), side = V(0, 0, 0)
    for (let i = 0; i < N; i++) for (const e of [-1, 1]) {
      const t = (i + (e > 0 ? 0.5 : 0)) / N, tan = c.getTangentAt(t), r = thick * lerp(1, 0.68, t)
      side.set(1, 0, 0).addScaledVector(tan, -tan.x).normalize()
      q.setFromUnitVectors(V(0, 1, 0), tan.clone().addScaledVector(side, e * 0.75).normalize())
      const n = i * 2 + (e > 0 ? 1 : 0)
      im.setMatrixAt(n, m.compose(c.getPointAt(t).addScaledVector(side, e * r * 0.45), q, V(r * 0.72, r * 1.15, r * 0.72))); im.setColorAt(n, a.clone().lerp(b, Math.max(0, t - 0.3)))
    }
    im.castShadow = im.receiveShadow = true
    const end = c.getPointAt(1), r = tie(); r.rotation.x = Math.PI / 2; r.scale.setScalar(0.8 * (thick / 0.15)); r.position.copy(end)
    const tuft = mesh(paint(tube([end, end.clone().add(V(0, -0.12, 0.02)), end.clone().add(V(-d * 0.03, -0.3 * k, 0.02))], (t) => thick * (0.45 + 0.35 * Math.sin(Math.PI * t)) * (t > 0.85 ? Math.max(0.05, (1 - t) / 0.15) : 1), 20, 14)), mat)
    o.add(im, r, tuft); return o
  }
  const drill = (d: number) => {
    const L = 1.15 * k, turns = 5, o = group(), pts = Array.from({ length: 70 }, (_, i) => { const t = i / 69, a = t * turns * Math.PI * 2, r = 0.17 * k * (1 - t * 0.72); return V(d * 0.2 * k + Math.cos(a) * r * d, 0.04 - t * L, Math.sin(a) * r) })
    o.add(mesh(paint(tube(pts, (t) => k * 0.115 * (1 - t * 0.6) * (t > 0.94 ? Math.max(0.05, (1 - t) / 0.06) : 1), 220, 14)), mat))
    const r = tie(); r.rotation.y = Math.PI / 2; o.add(r); return o
  }
  const knot = (az: number, phi: number, size: number) => {
    const { n } = on(h, rad(az), rad(phi), lift), o = group(), b = mesh(new THREE.SphereGeometry(0.27 * k * size, 36, 24), vinyl(str(s, 'hair.color'), num(s, 'hair.gloss')))
    b.position.y = 0.17 * k; b.scale.y = 0.9
    const r = tie(); r.scale.setScalar(1.35); r.rotation.x = Math.PI / 2
    o.add(b, r); o.quaternion.setFromUnitVectors(V(0, 1, 0), n); put(o, az, phi, 0.35)
  }
  const both = (make: (d: number) => void) => { make(-1); make(1) }
  switch (kind) {
    case 'ahoge': put(group(mesh(paint(tube([V(0, -0.05, 0), V(0.05, 0.2 * k, 0.02), V(0.2 * k, 0.33 * k, 0.05), V(0.33 * k, 0.24 * k, 0.08)], (t) => 0.042 * Math.sin(Math.PI * Math.min(1, 0.35 + t * 0.65)) + 0.002)), mat)), 6, 4, 1.4, lift * 0.7); break
    case 'pony': { const t = tail(1); t.rotation.y = 0.35; t.scale.setScalar(1.3); put(group(t), 138, 38, 1); break }
    case 'side': put(tail(1), 104, 62, 1); break
    case 'twin': both((d) => put(tail(d), d * 104, 62, 1)); break
    case 'lowtwin': both((d) => put(low(d), d * 116, 110, 0.12)); break
    case 'lowside': put(low(1), 122, 110, 0.12); break
    case 'braid': put(braid(1, 0.2 * Math.sqrt(k)), 122, 110, 0.12); break
    case 'braids': both((d) => put(braid(d, 0.15 * Math.sqrt(k)), d * 116, 110, 0.12)); break
    case 'drills': both((d) => put(drill(d), d * 100, 66, 0.6)); break
    case 'bun': knot(180, 14, 1); break
    case 'buns': both((d) => knot(d * 82, 34, 0.88)); break
    case 'lowbun': knot(126, 100, 1.1); break
    case 'apple': {
      const o = group(), r = tie(); r.scale.setScalar(0.8); r.rotation.x = Math.PI / 2; r.position.y = 0.06; o.add(r)
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); o.add(mesh(paint(tube([V(0, -0.04, 0), V(x * 0.03, 0.12 * k, z * 0.03), V(x * 0.17 * k, 0.3 * k, z * 0.17 * k), V(x * 0.32 * k, 0.26 * k, z * 0.32 * k)], (t) => 0.06 * k * Math.sin(Math.PI * Math.min(1, 0.4 + t * 0.58)) + 0.003, 20, 10)), mat)) }
      put(o, 0, 14, 0.8)
    }
  }
  return g
}
