import * as THREE from 'three'
import { str, type Spec } from '../../params'
import { mesh } from '../shared'
import { crew, hoodie, shirt, tank, tee, turtle } from './basic'
import { blouse, dress, halter, hanbok, offshoulder, sailor } from './dressy'
import { emblem } from './emblem'
import { Kit } from './kit'
import { blazer, bustier, cardigan, overalls, padding, varsity, vest, zipup } from './layered'

const STYLES: Record<string, (k: Kit) => void> = {
  none: (k) => { k.torso(k.skin).sleeve(k.skin) },
  crew, tee, hoodie, zipup, turtle, shirt, tank, blouse, dress, offshoulder, halter, sailor, cardigan, blazer, vest, varsity, padding, overalls, bustier, hanbok,
}
export function buildBody(s: Spec) {
  const k = new Kit(s)
  STYLES[str(s, 'outfit.style')](k)
  const neck = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.8, 36), k.skin); neck.position.y = 0.3; neck.scale.z = 0.86; k.add(neck)
  emblem(k)
  return k.g
}
