import * as THREE from 'three'
import { patternTexture, cloth, vinyl } from '../../materials'
import { str } from '../../params'
import { surfacePoint, tube } from '../../surface'
import { flower, metal } from '../decor'
import { topLift } from '../edges'
import { V, group, lerp, mesh, on, rad, swaying } from '../shared'
import type { HatKit } from './covering'

/** 머리카락 위에 얹는 모자. 머리를 누르지 않는다. */
export function openHat(kind: string, { s, h, g }: HatKit) {
  const color = str(s, 'acc.hatColor'), trim = str(s, 'acc.hatTrim'), lift = topLift(s), top = surfacePoint(h, 0, 1, 0).y + lift
  switch (kind) {
    case 'tiara': {
      const gold = metal(color), gem = vinyl(trim, 0.95), at = (az: number, up = 0) => { const { p } = on(h, rad(az), rad(38 + Math.abs(az) * 0.12), lift + 0.03); return p.add(V(0, up, 0)) }
      g.add(mesh(tube(Array.from({ length: 21 }, (_, i) => at(lerp(-84, 84, i / 20))), () => 0.03, 80, 12), gold))
      const peaks = [-52, -34, -17, 0, 17, 34, 52], high = (a: number) => 0.34 - Math.abs(a) * 0.0042
      g.add(mesh(tube(peaks.flatMap((a, i) => [at(a, high(a)), ...(i < 6 ? [at((a + peaks[i + 1]) / 2, 0.07)] : [])]), () => 0.02, 140, 10), gold))
      for (const a of peaks) { const o = mesh(new THREE.OctahedronGeometry(a ? 0.05 : 0.085, 1), gem); o.position.copy(at(a, high(a) + 0.04)); g.add(o) }
      break
    }
    case 'halo': { const m = new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.3 }), o = mesh(new THREE.TorusGeometry(0.52, 0.055, 18, 72), m, false); o.rotation.x = Math.PI / 2 - 0.28; const w = group(o); w.position.y = top + 0.34; g.add(swaying(w, 0.25)); break }
    case 'party': {
      const tex = patternTexture('stripe', color, trim, 1); tex.repeat.set(1, 4)
      const o = group(), c = mesh(new THREE.ConeGeometry(0.42, 0.95, 48), cloth('#ffffff', { map: tex })), b = mesh(new THREE.IcosahedronGeometry(0.12, 3), cloth(trim)); c.position.y = 0.4; b.position.y = 0.9; o.add(c, b); o.position.set(0.16, top - 0.08, 0.1); o.rotation.z = -0.16; g.add(o); break
    }
    case 'wreath': {
      const leaf = cloth('#6d8f5f')
      for (let i = 0; i < 16; i++) {
        const az = (i / 16) * Math.PI * 2, { p, n } = on(h, az, rad(44), lift + 0.05), o = i % 2 ? mesh(new THREE.SphereGeometry(0.13, 18, 14), leaf) : flower(i % 4 ? 0.15 : 0.2, i % 4 ? trim : color)
        if (i % 2) o.scale.set(1.3, 0.6, 0.4)
        o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 0, 1), n.clone().lerp(V(0, 0.4, 0), 0.2).normalize()); g.add(o)
      }
    }
  }
}
