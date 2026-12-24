import * as THREE from 'three'
import { vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { headShape, solveFront } from '../surface'
import { mesh } from './shared'

export function buildNose(s: Spec) {
  const kind = str(s, 'mouth.nose')
  if (kind === 'none' || kind === 'dash') return null
  const h = headShape(s), k = num(s, 'mouth.noseSize'), { point, normal } = solveFront(h, 0, num(s, 'mouth.noseY'))
  const mat = vinyl(str(s, 'mouth.noseColor'), kind === 'animal' ? 0.8 : num(s, 'head.gloss'))
  const o = mesh(new THREE.SphereGeometry(0.062, 28, 20), mat)
  if (kind === 'button') o.scale.set(k, k * 0.88, k * 0.8)
  if (kind === 'wide') o.scale.set(k * 1.65, k * 1.12, k)
  if (kind === 'animal') {
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (1 + (pos.getY(i) / 0.062) * 0.42))
    o.geometry.computeVertexNormals(); o.scale.set(k * 1.35, k * 0.88, k * 0.75)
  }
  o.position.copy(point).addScaledVector(normal, 0.012 * k)
  return o
}
