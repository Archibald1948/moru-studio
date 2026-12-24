import * as THREE from 'three'

/** 캐릭터 뒤에 놓이는 공간. 캐릭터 머리가 원점이고 바닥은 FLOOR 높이다. paint는 고른 색을 입힌다. */
export interface StageSet { root: THREE.Group; paint: (color: string) => void }
export const FLOOR = -3
export const mat = (color: THREE.ColorRepresentation, roughness = 0.9, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: 0.5, ...extra })
export const glow = (color: THREE.ColorRepresentation, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) })
export function put(g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cast = false) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o
}
export const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, cast = false) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, cast)
export function floor(m: THREE.Material, r = 15) { const o = put(new THREE.CircleGeometry(r, 72), m, 0, FLOOR, 0); o.rotation.x = -Math.PI / 2; return o }
/** 어느 각도로 돌려도 빈 곳이 보이지 않게 감싸는 둥근 벽. 카메라 쪽 벽은 그려지지 않는다. */
export const wall = (m: THREE.Material, r = 13, h = 22) => { m.side = THREE.BackSide; return put(new THREE.CylinderGeometry(r, r, h, 96, 1, true), m, 0, FLOOR + h / 2, 0) }
/** 캐릭터를 가운데 두고 둥글게 놓기. 0은 정면 뒤쪽, 양수는 화면 오른쪽 */
export function around(o: THREE.Object3D, angle: number, r: number) { o.position.x = Math.sin(angle) * r; o.position.z = -Math.cos(angle) * r; o.rotation.y = -angle; return o }
export const group = (...c: THREE.Object3D[]) => { const g = new THREE.Group(); if (c.length) g.add(...c); return g }
export const tint = (c: string, to: string, k: number) => new THREE.Color(c).lerp(new THREE.Color(to), k)
/** 매번 같은 모양이 나오는 난수 */
export const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
