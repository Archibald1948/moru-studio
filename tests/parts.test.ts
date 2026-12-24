import * as THREE from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { PARAMS, defaultSpec, type Spec } from '../src/character/params'
import { PARTS } from '../src/character/parts'
import { FACE_PRESETS, HAIR_PRESETS, matches } from '../src/character/presets'
import { sanitizeValue } from '../src/character/spec'

// 무늬를 그리는 캔버스만 흉내 낸다. 모양은 진짜 코드로 만든다.
beforeAll(() => {
  const ctx = new Proxy({}, { get: () => () => ctx, set: () => true })
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) } })
})

/** 정점 수와 잘못된 정점 수 */
function check(o: THREE.Object3D | null) {
  let points = 0, bad = 0
  o?.updateMatrixWorld(true)
  o?.traverse((c) => {
    const m = c as THREE.InstancedMesh
    if (!m.isMesh) return
    for (const arr of [m.geometry.attributes.position.array, m.geometry.attributes.normal?.array ?? [], m.matrixWorld.elements, m.isInstancedMesh ? m.instanceMatrix.array : []]) for (const v of arr) if (!Number.isFinite(v)) bad++
    points += m.geometry.attributes.position.count
  })
  return { points, bad }
}
const build = (s: Spec) => PARTS.map((p) => ({ id: p.id, ...check(p.build(s)) }))
const broken = (s: Spec) => build(s).filter((r) => r.bad).map((r) => r.id)

describe('부품', () => {
  const SHAPES = PARAMS.filter((p) => p.type === 'choice' && ['hair', 'ears', 'outfit', 'acc', 'mouth'].includes(p.group))
  for (const p of SHAPES) if (p.type === 'choice') it(`${p.label}: 모든 선택지가 온전한 모양으로 만들어진다`, () => {
    for (const [id] of p.options) expect(broken({ ...defaultSpec(), [p.key]: id }), id).toEqual([])
  })
  it('소품은 고르면 무언가 생기고, 없음이면 사라진다', () => {
    const ids: Record<string, string> = { 'acc.hair': 'hairDeco', 'acc.face': 'faceProp', 'acc.back': 'back', 'acc.buddy': 'buddy', 'acc.hat': 'hat', 'acc.ear': 'earwear', 'acc.neck': 'neck', 'acc.glasses': 'glasses', 'hair.extra': 'hairExtra', 'ears.style': 'ears' }
    for (const [key, part] of Object.entries(ids)) {
      const p = PARAMS.find((x) => x.key === key)!
      if (p.type !== 'choice') continue
      for (const [id] of p.options) {
        const points = check(PARTS.find((x) => x.id === part)!.build({ ...defaultSpec(), 'hair.side': 0, [key]: id })).points
        if (id === 'none') expect(points).toBe(0); else expect(points, `${key}=${id}`).toBeGreaterThan(0)
      }
    }
  })
  it('얼굴형과 체형이 극단값이어도 깨지지 않는다', () => {
    for (const end of ['min', 'max'] as const) {
      const s = defaultSpec()
      for (const p of PARAMS) if (p.type === 'num') s[p.key] = p[end]
      for (const f of [...FACE_PRESETS, ...HAIR_PRESETS]) expect(broken({ ...s, 'hair.style': f.patch['hair.style'], 'hair.extra': f.patch['hair.extra'], 'hair.bangs': f.patch['hair.bangs'], 'outfit.style': f.patch['outfit.style'] ?? 'dress' }), f.id).toEqual([])
    }
  })
})

describe('한 번에 바꾸기', () => {
  it('모든 값이 허용 범위 안이고, 고른 것만 선택된 상태가 된다', () => {
    for (const list of [FACE_PRESETS, HAIR_PRESETS]) for (const p of list) {
      for (const [k, v] of Object.entries(p.patch)) expect(sanitizeValue(k, v), `${p.id} ${k}`).toBe(v)
      expect(list.filter((q) => matches({ ...defaultSpec(), ...p.patch }, q)).map((q) => q.id)).toEqual([p.id])
    }
  })
  it('다른 인상을 거쳐도 결과가 같다', () => {
    const [a, b] = FACE_PRESETS, base = defaultSpec()
    expect({ ...base, ...a.patch, ...b.patch }).toEqual({ ...base, ...b.patch })
  })
})
