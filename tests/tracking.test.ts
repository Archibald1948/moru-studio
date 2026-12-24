import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { averageCalibration, headFromMatrix, mirrorPose, Smoother, toPose, type RawFrame } from '../src/tracking/signals'
import { neutralPose } from '../src/tracking/pose'

const matrix = (yaw = 0, pitch = 0, roll = 0, pos = [0, 0, -50]) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')).setPosition(pos[0], pos[1], pos[2]).elements
const raw = (shapes = {}, m = matrix()): RawFrame => ({ shapes, matrix: m })
const opt = { mirror: false, gaze: 1, lockGaze: false, flipGazeX: false }

describe('고개', () => {
  it('회전 행렬에서 각도를 그대로 꺼낸다', () => {
    const h = headFromMatrix(matrix(0.4, -0.2, 0.15, [1, 2, -40]))
    expect(h.yaw).toBeCloseTo(0.4); expect(h.pitch).toBeCloseTo(-0.2); expect(h.roll).toBeCloseTo(0.15); expect([h.x, h.y, h.z]).toEqual([1, 2, -40])
  })
})
describe('무표정 보정', () => {
  it('무표정이면 0, 최대 표정이면 1이 된다', () => {
    const rest = raw({ mouthSmileLeft: 0.3, browInnerUp: 0.2 }, matrix(0.1, 0.2)), cal = averageCalibration([rest, rest])
    const a = toPose(rest, cal, opt)
    expect(a.smileL).toBeCloseTo(0); expect(a.browInner).toBeCloseTo(0); expect(a.yaw).toBeCloseTo(0); expect(a.pitch).toBeCloseTo(0)
    expect(toPose(raw({ mouthSmileLeft: 1 }), cal, opt).smileL).toBeCloseTo(1)
  })
})
describe('신호', () => {
  it('왼쪽을 보면 gazeX가 +, 고정하면 0', () => {
    const l = raw({ eyeLookOutLeft: 0.6, eyeLookInRight: 0.6 })
    expect(toPose(l, null, opt).gazeX).toBeGreaterThan(0.5); expect(toPose(l, null, { ...opt, lockGaze: true }).gazeX).toBe(0)
    expect(toPose(l, null, { ...opt, mirror: true }).gazeX).toBeLessThan(-0.5)
  })
  it('윙크는 한쪽만, 양쪽이 비슷하면 같이 감는다', () => {
    const w = toPose(raw({ eyeBlinkLeft: 0.7, eyeBlinkRight: 0.05 }), null, opt); expect([w.blinkL, w.blinkR]).toEqual([1, 0])
    const b = toPose(raw({ eyeBlinkLeft: 0.5, eyeBlinkRight: 0.4 }), null, opt); expect(b.blinkL).toBe(b.blinkR)
  })
  it('거울을 두 번 적용하면 원래대로 돌아온다', () => {
    const p = { ...neutralPose(), blinkL: 1, smileR: 0.4, yaw: 0.3, gazeX: 0.2 }; expect(mirrorPose(mirrorPose(p))).toEqual(p)
  })
  it('부드럽게 하기는 프레임 속도에 좌우되지 않는다', () => {
    const t = { ...neutralPose(), yaw: 1 }, a = new Smoother(), b = new Smoother()
    for (let i = 0; i < 6; i++) a.step(t, 1 / 60, 0.5, 0.01); for (let i = 0; i < 3; i++) b.step(t, 1 / 30, 0.5, 0.01)
    expect(a.value.yaw).toBeCloseTo(b.value.yaw, 6)
  })
})
