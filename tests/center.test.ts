import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { Center } from '../src/tracking/center'
import { toPose, type RawFrame } from '../src/tracking/signals'

const opt = { mirror: false, gaze: 1, lockGaze: false, flipGazeX: false }
const face = (pitch: number, roll = 0, down = 0.3): RawFrame => ({ shapes: { eyeLookDownLeft: down, eyeLookDownRight: down }, matrix: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, 0, roll, 'YXZ')).setPosition(0, 0, -45).elements })
const feed = (c: Center, r: RawFrame, from: number, sec: number, follow = true) => { for (let t = 0; t < sec * 30; t++) c.push(r, from + t * 33.3, follow); return from + sec * 1000 }

describe('정면 맞추기', () => {
  it('켠 직후 아래를 보던 자세를 정면으로 외우지 않는다', () => {
    const c = new Center(); let t = feed(c, face(0.35, 0, 0.7), 0, 2)
    expect(c.learning).toBe(true)
    t = feed(c, face(0.02), t, 2.5)
    expect(c.learning).toBe(false); expect(toPose(face(0.02), c.value, opt).pitch).toBeCloseTo(0, 2)
  })
  it('기준이 어긋나도 앞을 보고 가만히 있으면 돌아온다', () => {
    const c = new Center(); let t = feed(c, face(0.17), 0, 2); expect(c.learning).toBe(false)
    const before = toPose(face(0), c.value, opt).pitch; t = feed(c, face(0), t, 20)
    expect(before).toBeLessThan(-0.15); expect(Math.abs(toPose(face(0), c.value, opt).pitch)).toBeLessThan(0.02)
  })
  it('일부러 크게 기울인 고개는 따라가지 않고, 끄면 움직이지 않는다', () => {
    const c = new Center(); let t = feed(c, face(0), 0, 2); t = feed(c, face(0, 0.4), t, 20)
    expect(toPose(face(0, 0.4), c.value, opt).roll).toBeCloseTo(0.4, 2)
    feed(c, face(0.15), t, 20, false); expect(c.value!.pitch).toBeCloseTo(0, 3)
  })
  it('앞을 보지 않아도 6초 뒤에는 시작하되 기준은 제한한다', () => {
    const c = new Center(); feed(c, face(0.6), 0, 7); expect(c.learning).toBe(false); expect(c.value!.pitch).toBeLessThanOrEqual(0.18)
  })
})
