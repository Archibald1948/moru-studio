import { describe, expect, it } from 'vitest'
import { randomize } from '../src/character/random'
import { parseFile, sanitizeValue, toFile } from '../src/character/spec'
import { STARTERS } from '../src/character/starters'
import { defaultLook, defaultStage, sanitizeStage } from '../src/stage/settings'
import { cutView, paneAt, panes, wrapAngle } from '../src/stage/shots'
import { RATE, Recorder, sampleTake } from '../src/takes/take'
import { neutralPose } from '../src/tracking/pose'
import { limitPose, softLimit } from '../src/tracking/range'

describe('장면 설정', () => {
  it('예전 설정의 구도를 첫 카메라로 이어받고 잘못된 값은 기본값으로 바꾼다', () => {
    const s = sanitizeStage({ framing: 'wide', color: '#123456', background: '없음', power: 99, mirror: false })
    expect(s.cuts[0].framing).toBe('wide'); expect(s.cuts).toHaveLength(4); expect(s.color).toBe('#123456')
    expect(s.background).toBe('fade'); expect(s.power).toBe(1.6); expect(s.mirror).toBe(false)
    expect(sanitizeStage(null)).toEqual(defaultStage()); expect(sanitizeStage(JSON.parse(JSON.stringify(defaultStage())))).toEqual(defaultStage())
  })
})
describe('캐릭터 파일의 장면', () => {
  it('배경과 조명을 함께 담고, 장면이 없는 예전 파일도 연다', () => {
    const look = { ...defaultLook(), background: 'set' as const, set: 'news' as const }
    expect(parseFile(JSON.stringify(toFile('가', STARTERS[0].spec, look))).look).toEqual(look)
    expect(parseFile(JSON.stringify(toFile('가', STARTERS[0].spec))).look).toBeUndefined()
  })
})
describe('얼굴 그림', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo='
  it('그림 데이터만 받고 바깥 주소와 너무 큰 그림은 버린다', () => {
    expect(sanitizeValue('makeup.art', png)).toBe(png); expect(sanitizeValue('makeup.art', '')).toBe('')
    for (const bad of ['https://example.com/a.png', 'data:image/svg+xml;base64,AAAA', `${png}${'A'.repeat(300_000)}`, 3]) expect(sanitizeValue('makeup.art', bad)).toBeUndefined()
  })
  it('섞어도 올린 그림과 자리는 그대로 둔다', () => {
    const s = { ...STARTERS[0].spec, 'makeup.art': png, 'makeup.artX': 0.3, 'makeup.artOver': true }, n = randomize(s, new Set())
    for (const k of ['makeup.art', 'makeup.artX', 'makeup.artOver']) expect(n[k]).toBe(s[k as keyof typeof s])
  })
})
describe('카메라', () => {
  it('화면을 나눈 자리를 정확히 찾는다', () => {
    const four = panes(4, false); expect([paneAt(four, 0.1, 0.1), paneAt(four, 0.9, 0.1), paneAt(four, 0.1, 0.9), paneAt(four, 0.9, 0.9)]).toEqual([0, 1, 2, 3])
    expect(panes(2, true)[1]).toEqual({ x: 0, y: 0.5, w: 1, h: 0.5 })
  })
  it('각도를 더한 화면을 만들고 한 바퀴 넘게 돌린 각도는 접는다', () => {
    expect(cutView({ framing: 'bust', yaw: 0.5, pitch: 0, zoom: 2 })).toMatchObject({ yaw: 0.5, h: 8.6 }); expect(wrapAngle(Math.PI * 2 + 0.3)).toBeCloseTo(0.3)
  })
})
describe('이동 범위', () => {
  it('제한하지 않으면 그대로, 0이면 멈추고, 한계를 넘지 않는다', () => {
    const p = { ...neutralPose(), yaw: 1.1, x: -1, z: 1, jaw: 0.7 }
    expect(limitPose(p, { rangeTurn: 1, rangeMove: 1, rangeDepth: 1 })).toEqual(p)
    const q = limitPose(p, { rangeTurn: 0.5, rangeMove: 0.3, rangeDepth: 0 })
    expect(q.yaw).toBeLessThanOrEqual(0.55); expect(q.x).toBeGreaterThanOrEqual(-0.3); expect(q.z).toBe(0); expect(q.jaw).toBe(0.7)
    let last = -1; for (let v = -2; v <= 2; v += 0.05) { const w = softLimit(v, 0.5); expect(w).toBeGreaterThanOrEqual(last); last = w }
  })
})
describe('표정 기록', () => {
  it('화면 속도가 들쭉날쭉해도 같은 시각에 같은 표정이 나온다', () => {
    const r = new Recorder(); let t = 0, i = 0
    r.add({ ...neutralPose(), jaw: 0 }, 0.016)
    while (t < 2) { const dt = [0.016, 0.033, 0.05, 0.008][i++ % 4]; t += dt; r.add({ ...neutralPose(), jaw: t / 4 }, dt) }
    const take = r.finish('기록 1'); expect(take.seconds).toBeGreaterThan(2 - 2 / RATE)
    for (const at of [0, 0.33, 1, 1.71]) expect(sampleTake(take, at).jaw).toBeCloseTo(at / 4, 2)
    expect(sampleTake(take, 99).jaw).toBeCloseTo(take.seconds / 4, 2)
  })
  it('기록한 뒤 사라진 표정 항목은 건너뛰고 새 항목은 0으로 둔다', () => {
    const p = sampleTake({ id: 'a', name: 'a', at: 0, seconds: 0, keys: ['옛항목', 'jaw'], frames: new Float32Array([1, 0.5]) }, 0)
    expect(p.jaw).toBe(0.5); expect(p.smileL).toBe(0); expect(p).not.toHaveProperty('옛항목')
  })
})
