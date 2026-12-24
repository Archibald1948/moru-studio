import { describe, expect, it } from 'vitest'
import { GROUPS, PARAMS, defaultSpec, type Spec } from '../src/character/params'
import { randomize } from '../src/character/random'
import { completeSpec, parseFile, sanitizeValue, toFile } from '../src/character/spec'
import { STARTERS } from '../src/character/starters'
import { headShape, solveFront } from '../src/character/surface'

const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
const valid = (s: Spec) => PARAMS.filter((p) => sanitizeValue(p.key, s[p.key]) !== s[p.key]).map((p) => p.key)

describe('항목 목록', () => {
  it('이름이 겹치지 않고 모든 부위에 항목이 있다', () => {
    expect(new Set(PARAMS.map((p) => p.key)).size).toBe(PARAMS.length)
    for (const g of GROUPS) expect(PARAMS.some((p) => p.group === g.id)).toBe(true)
  })
  it('기본값과 시작 캐릭터는 모두 허용 범위 안에 있다', () => {
    expect(valid(defaultSpec())).toEqual([])
    for (const s of STARTERS) expect(valid(s.spec)).toEqual([])
  })
})

describe('파일', () => {
  it('내보낸 파일을 그대로 되살린다', () => {
    const f = parseFile(JSON.stringify(toFile('이끼', STARTERS[3].spec)))
    expect(f.name).toBe('이끼'); expect(f.spec).toEqual(STARTERS[3].spec)
  })
  it('빠진 항목은 채우고 잘못된 값과 모르는 항목은 버린다', () => {
    const s = completeSpec({ 'head.width': 99, 'head.skin': 'red', 'hair.style': '없는값', unknown: 1, 'eyes.size': NaN })
    expect(s['head.width']).toBe(1.35); expect(s['head.skin']).toBe(defaultSpec()['head.skin'])
    expect(s['eyes.size']).toBe(1); expect(s).not.toHaveProperty('unknown'); expect(Object.keys(s)).toHaveLength(PARAMS.length)
  })
  it('다른 형식과 더 새로운 버전은 거절한다', () => {
    for (const t of ['x', 'null', '{}', JSON.stringify({ format: 'moru.character', version: 99, spec: {} })]) expect(() => parseFile(t)).toThrow()
  })
})

describe('섞기', () => {
  it('300번 섞어도 범위를 벗어나지 않고 잠근 부위와 표정 성격은 지킨다', () => {
    const r = rng(7); let s = STARTERS[2].spec
    for (let i = 0; i < 300; i++) {
      const n = randomize(s, new Set(['hair']), r)
      expect(valid(n)).toEqual([])
      for (const p of PARAMS) if (p.group === 'hair' || p.group === 'expr') expect(n[p.key]).toBe(s[p.key])
      s = n
    }
  })
})

describe('얼굴 표면', () => {
  it('얼굴형 극단값에서도 이목구비 자리를 정확히 찾는다', () => {
    const r = rng(3)
    for (let i = 0; i < 200; i++) {
      const s = defaultSpec()
      for (const p of PARAMS) if (p.group === 'head' && p.type === 'num') s[p.key] = r() < 0.5 ? p.min : p.max
      for (const [x, y] of [[0, -0.2], [0.37, -0.04], [-0.37, -0.04], [0, -0.43]]) {
        const { point, normal } = solveFront(headShape(s), x, y)
        expect(Math.hypot(point.x - x, point.y - y)).toBeLessThan(0.02)
        expect(point.z).toBeGreaterThan(0.3); expect(normal.z).toBeGreaterThan(0.2)
      }
    }
  })
})
