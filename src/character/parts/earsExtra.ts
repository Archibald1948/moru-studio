import * as THREE from 'three'
import { vinyl } from '../materials'
import { num, type Spec } from '../params'
import { smooth, tube, type HeadShape } from '../surface'
import { earsCovered, hairLift } from './edges'
import { V, group, lerp, mesh, on, rad, swaying } from './shared'

interface Look { mat: THREE.Material; inner: THREE.Material; size: number; spread: number }
const taper = (r: number, end = 0.012) => (t: number) => r * (1 - t) ** 0.75 + end

/** 나중에 더한 귀와 뿔. 여기서 만들었으면 true */
export function buildExtraEar(kind: string, d: number, h: HeadShape, s: Spec, l: Look, g: THREE.Group): boolean {
  const { mat, inner, size, spread } = l, lift = hairLift(s), o = group()
  const put = (az: number, phi: number, up = 0.35, sway = 0) => {
    const { p, n } = on(h, d * rad(az), rad(phi), lift * 0.35)
    o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), n.lerp(V(0, 1, 0), up).normalize()); o.scale.setScalar(size)
    const w = group(o); g.add(sway ? swaying(w, sway) : w); return true
  }
  const cone = (r: number, t: number, m: THREE.Material, flat: number) => { const e = mesh(new THREE.LatheGeometry([[0, t], [0.02, t - 0.02], [r * 0.45, t * 0.62], [r * 0.85, t * 0.25], [r, 0], [r * 0.9, -0.14]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 36), m); e.scale.z = flat; return e }
  switch (kind) {
    case 'elf': {
      const { p } = on(h, d * rad(92), rad(94), earsCovered(s) ? lift : 0)
      const e = mesh(tube([V(0, 0, 0), V(d * 0.14, 0.05, -0.03), V(d * 0.34, 0.14, -0.1), V(d * 0.5, 0.26, -0.16)], (t) => 0.15 * Math.sin(Math.PI * Math.min(1, 0.36 + t * 0.62)) + 0.004, 28, 18), mat); e.scale.z = 0.7
      const i = mesh(tube([V(d * 0.06, 0.01, 0.07), V(d * 0.18, 0.06, 0.05), V(d * 0.36, 0.16, -0.02)], (t) => 0.06 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.68)) + 0.004, 20, 12), inner, false)
      o.add(e, i); o.position.copy(p); o.scale.setScalar(size); g.add(o); return true
    }
    case 'fox': { o.add(cone(0.27, 0.68, mat, 0.45)); const i = cone(0.17, 0.46, inner, 0.38); i.position.z = 0.075; o.add(i); const tip = mesh(new THREE.SphereGeometry(0.062, 18, 14), vinyl('#33251f', 0.2)); tip.scale.set(1, 1.9, 0.6); tip.position.y = 0.6; o.add(tip); return put(84, lerp(24, 48, spread)) }
    case 'mouse': { const e = mesh(new THREE.SphereGeometry(0.42, 40, 28), mat); e.scale.z = 0.24; e.position.y = 0.26; const i = mesh(new THREE.SphereGeometry(0.31, 36, 24), inner, false); i.scale.z = 0.2; i.position.set(0, 0.26, 0.06); o.add(e, i); return put(84, lerp(28, 54, spread)) }
    case 'dog': {
      const { p } = on(h, d * rad(86), rad(lerp(38, 58, spread)), lift + 0.02)
      o.add(mesh(tube([V(0, 0, 0), V(d * 0.2, 0.04, 0.02), V(d * 0.36, -0.2, 0.05), V(d * 0.36, -0.55, 0.08), V(d * 0.32, -0.74, 0.08)], (t) => 0.2 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.62)) * (t > 0.9 ? Math.sqrt(Math.max(0.01, (1 - t) / 0.1)) : 1), 40, 20), mat))
      o.position.copy(p); o.scale.setScalar(size); g.add(swaying(group(o), 0.05)); return true
    }
    case 'ram': {
      // 머릿속에서 나와 뒤로, 아래로, 다시 앞으로 말린다.
      const { p } = on(h, d * rad(88), rad(lerp(48, 72, spread)), lift * 0.35)
      o.add(mesh(tube(Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = Math.PI / 2 - t * 6.6, r = 0.36 * (1 - t * 0.6); return V(d * (-0.2 + 0.42 * smooth(0, 0.3, t) + t * 0.14), Math.sin(a) * r - 0.12, -Math.cos(a) * r) }), taper(0.17), 100, 20), mat))
      o.position.copy(p); o.scale.setScalar(size); g.add(o); return true
    }
    case 'deer': {
      const main = [V(0, -0.08, 0), V(d * 0.1, 0.22, 0), V(d * 0.26, 0.5, 0), V(d * 0.24, 0.86, 0.04)]
      o.add(mesh(tube(main, (t) => 0.055 * (1 - t * 0.6), 30, 14), mat))
      for (const [y, x, up] of [[0.22, 0.1, 0.24], [0.5, 0.26, 0.28]]) o.add(mesh(tube([V(d * x, y, 0), V(d * (x + 0.14), y + up * 0.4, 0.03), V(d * (x + 0.17), y + up, 0.05)], (t) => 0.042 * (1 - t * 0.6), 18, 12), mat))
      return put(82, lerp(18, 40, spread), 0.6)
    }
    case 'feeler': { o.add(mesh(tube([V(0, -0.05, 0), V(d * 0.04, 0.3, 0.02), V(d * 0.16, 0.56, 0.08)], () => 0.022, 24, 10), mat)); const b = mesh(new THREE.SphereGeometry(0.095, 24, 18), inner); b.position.set(d * 0.18, 0.62, 0.1); o.add(b); return put(70, lerp(12, 32, spread), 0.6, 0.9) }
    case 'unicorn': {
      if (d < 0) return true
      const { p } = on(h, 0, rad(30), lift * 0.6), e = mesh(cone(0.12, 0.66, vinyl(str0(l.inner), 0.7), 1).geometry, vinyl(str0(l.inner), 0.7)); o.add(e)
      o.add(mesh(tube(Array.from({ length: 60 }, (_, i) => { const t = i / 59, a = t * 26, r = 0.115 * (1 - t) + 0.008; return V(Math.cos(a) * r, t * 0.62, Math.sin(a) * r) }), () => 0.012, 160, 8), vinyl('#fffaf2', 0.6)))
      o.position.copy(p); o.rotation.x = 0.45; o.scale.setScalar(size * (0.8 + num(s, 'ears.spread') * 0.4)); g.add(o); return true
    }
  }
  return false
}
const str0 = (m: THREE.Material) => (m as THREE.MeshPhysicalMaterial).color
