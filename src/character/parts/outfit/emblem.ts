import * as THREE from 'three'
import { cloth, vinyl } from '../../materials'
import { str } from '../../params'
import { tube } from '../../surface'
import { face, plate, type Shape } from '../decor'
import { V, group, mesh } from '../shared'
import type { Kit } from './kit'

/** 왼쪽 가슴에 붙는 자수와 주머니 */
export function emblem(k: Kit) {
  const kind = str(k.s, 'outfit.emblem')
  if (kind === 'none' || k.bare) return
  const color = str(k.s, 'outfit.emblemColor'), y = -0.72, x = 0.38, p = k.front(x, y, 0.085), n = p.clone().sub(k.front(x, y, 0)).normalize()
  const o = group()
  if (kind === 'pocket') { const b = mesh(new THREE.CapsuleGeometry(0.1, 0.06, 8, 20), cloth(color)); b.scale.set(1.15, 1, 0.22); const e = mesh(new THREE.BoxGeometry(0.23, 0.035, 0.06), cloth(color)); e.position.set(0, 0.09, 0); o.add(b, e) }
  else if (kind === 'smile') {
    const b = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 36), vinyl(color, 0.3)); b.rotation.x = Math.PI / 2; o.add(b)
    const dark = vinyl('#33251f', 0.2); for (const d of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.016, 10, 8), dark, false); e.position.set(d * 0.042, 0.03, 0.018); o.add(e) }
    o.add(mesh(tube([V(-0.055, -0.02, 0.02), V(0, -0.062, 0.022), V(0.055, -0.02, 0.02)], () => 0.009, 16, 8), dark, false))
  } else o.add(plate(kind as Shape, 0.12, cloth(color)))
  k.add(face(o, p, n))
}
