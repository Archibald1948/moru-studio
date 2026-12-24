import * as THREE from 'three'
import type { Spec } from '../params'
import { polar, surfaceNormal, surfacePoint, type HeadShape } from '../surface'

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
export const rad = THREE.MathUtils.degToRad
export const lerp = THREE.MathUtils.lerp

/** 부위 하나. deps로 시작하는 항목이 바뀔 때만 다시 만든다. */
export interface Part { id: string; deps: string[]; mount: 'head' | 'body'; build: (s: Spec) => THREE.Object3D | null }

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, cast = true) {
  const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o
}
export function group(...c: (THREE.Object3D | null | undefined)[]) { const g = new THREE.Group(); for (const o of c) if (o) g.add(o); return g }
/** 흔들리는 부품. userData.sway 값만큼 고개 움직임을 뒤따라간다. */
export function swaying(o: THREE.Object3D, amount: number) { o.userData.sway = amount; o.userData.rest = o.rotation.clone(); return o }
export function on(h: HeadShape, az: number, phi: number, lift = 0) {
  const d = polar(az, phi), n = surfaceNormal(h, d.x, d.y, d.z)
  return { p: surfacePoint(h, d.x, d.y, d.z).addScaledVector(n, lift), n }
}
