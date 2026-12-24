import { describe, expect, it } from 'vitest'
import { neutralPose } from '../src/tracking/pose'
import { mouthTau, Smoother } from '../src/tracking/signals'
import { applyVoice, VoiceMeter } from '../src/tracking/voice'

const feed = (m: VoiceMeter, db: number, sec: number) => { let v = 0; for (let i = 0; i < sec * 60; i++) v = m.level(db, 1 / 60); return v }

describe('입 빠르기', () => {
  it('기본 빠르기에서는 두 화면 안에 목표의 90%를 넘고, 고개를 부드럽게 해도 느려지지 않는다', () => {
    const s = new Smoother(), t = { ...neutralPose(), pucker: 1, jaw: 1, yaw: 1 }
    s.step(t, 1 / 60, 1, mouthTau(0.85)); s.step(t, 1 / 60, 1, mouthTau(0.85))
    expect(s.value.jaw).toBeGreaterThan(0.9); expect(s.value.pucker).toBeGreaterThan(0.9); expect(s.value.yaw).toBeLessThan(0.4)
  })
})
describe('목소리', () => {
  it('조용한 방과 시끄러운 방 모두 말할 때만 입이 열린다', () => {
    for (const [noise, talk] of [[-65, -30], [-45, -18]]) {
      const m = new VoiceMeter(); feed(m, noise, 30)
      expect(feed(m, noise + 4, 1)).toBe(0); expect(feed(m, talk, 0.1)).toBeGreaterThan(0.6); expect(feed(m, noise, 0.1)).toBe(0)
    }
  })
  it('음절 사이가 있는 말을 1분 이어도 입이 닫힌 채 굳지 않는다', () => {
    const m = new VoiceMeter(); feed(m, -60, 5); let v = 0
    for (let i = 0; i < 240; i++) { v = feed(m, -28, 0.18); feed(m, -50, 0.07) }
    expect(v).toBeGreaterThan(0.4)
  })
  it('카메라가 다문 입을 보고 있으면 주변 소리에 조금만 벌어진다', () => {
    const p = neutralPose(), v = { level: 1, bright: 0.5 }
    expect(applyVoice(p, v, 1, 0).jaw).toBeLessThan(0.13); expect(applyVoice(p, v, 1, 1).jaw).toBeGreaterThan(0.4); expect(applyVoice(p, v, 1, null).jaw).toBeGreaterThan(0.5)
    expect(applyVoice({ ...p, jaw: 0.8 }, v, 1, 1).jaw).toBe(0.8)
  })
})
