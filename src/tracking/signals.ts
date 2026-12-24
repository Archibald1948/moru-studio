import { neutralPose, POSE_KEYS, type Pose } from './pose'

export type Shapes = Record<string, number>
/** 무표정일 때의 기준값. 사람마다 다른 눈 크기, 입꼬리, 카메라 각도를 지운다. */
export interface Calibration { shapes: Shapes; yaw: number; pitch: number; roll: number; x: number; y: number; z: number }
export interface RawFrame { shapes: Shapes; matrix: ArrayLike<number> }
export interface MapOptions { mirror: boolean; gaze: number; lockGaze: boolean; flipGazeX: boolean; tilt?: number }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** MediaPipe가 주는 열 우선 4x4 행렬에서 고개 각도와 위치를 꺼낸다. 위치 단위는 센티미터 근사값. */
export function headFromMatrix(m: ArrayLike<number>) {
  const s = Math.hypot(m[0], m[1], m[2]) || 1
  const r = (i: number) => m[i] / s
  // R = Ry(yaw) Rx(pitch) Rz(roll), 화면의 YXZ 순서와 같다.
  const pitch = Math.asin(clamp(-r(9), -1, 1))
  return { yaw: Math.atan2(r(8), r(10)), pitch, roll: Math.atan2(r(1), r(5)), x: m[12], y: m[13], z: m[14] }
}

export function averageCalibration(frames: RawFrame[]): Calibration {
  const n = frames.length || 1
  const out: Calibration = { shapes: {}, yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, z: 0 }
  for (const f of frames) {
    for (const [k, v] of Object.entries(f.shapes)) out.shapes[k] = (out.shapes[k] ?? 0) + v / n
    const h = headFromMatrix(f.matrix)
    for (const k of ['yaw', 'pitch', 'roll', 'x', 'y', 'z'] as const) out[k] += h[k] / n
  }
  return out
}

/** 카메라 원본 값 → 표정 값. 이름의 Left, Right는 사용자 본인 기준이다. */
export function toPose(raw: RawFrame, cal: Calibration | null, o: MapOptions): Pose {
  const v = (k: string) => {
    const n = Math.min(0.7, cal?.shapes[k] ?? 0)
    return clamp(((raw.shapes[k] ?? 0) - n) / (1 - n))
  }
  const h = headFromMatrix(raw.matrix)
  const p = neutralPose()
  // 깜빡임은 실제로 감아도 0.6 안팎에서 멈추는 일이 많아 앞당겨 1에 닿게 한다.
  const blink = (k: string) => clamp((v(k) - 0.08) / 0.5)
  const L = 'Left', R = 'Right'
  p.blinkL = blink('eyeBlink' + L); p.blinkR = blink('eyeBlink' + R)
  // 고개를 숙이거나 돌리면 한쪽 값만 흔들리므로, 차이가 작으면 양쪽을 같게 맞춘다.
  if (Math.abs(p.blinkL - p.blinkR) < 0.35) p.blinkL = p.blinkR = Math.max(p.blinkL, p.blinkR)
  p.wideL = v('eyeWide' + L); p.wideR = v('eyeWide' + R)
  p.squintL = v('eyeSquint' + L); p.squintR = v('eyeSquint' + R)
  p.browInner = v('browInnerUp')
  p.browOuterL = v('browOuterUp' + L); p.browOuterR = v('browOuterUp' + R)
  p.browDownL = v('browDown' + L); p.browDownR = v('browDown' + R)
  p.jaw = v('jawOpen')
  p.smileL = v('mouthSmile' + L); p.smileR = v('mouthSmile' + R)
  p.frown = (v('mouthFrown' + L) + v('mouthFrown' + R)) / 2
  p.pucker = v('mouthPucker'); p.funnel = v('mouthFunnel')
  p.stretch = (v('mouthStretch' + L) + v('mouthStretch' + R)) / 2
  p.press = (v('mouthPress' + L) + v('mouthPress' + R)) / 2
  p.mouthX = v('mouthLeft') - v('mouthRight')
  p.puff = v('cheekPuff'); p.sneer = (v('noseSneer' + L) + v('noseSneer' + R)) / 2
  if (!o.lockGaze) {
    // 사용자 왼쪽을 +로 둔다. 왼눈은 바깥, 오른눈은 안쪽으로 움직인다.
    const left = (v('eyeLookOut' + L) + v('eyeLookIn' + R)) / 2, right = (v('eyeLookOut' + R) + v('eyeLookIn' + L)) / 2
    p.gazeX = clamp((left - right) * o.gaze * 1.5, -1, 1) * (o.flipGazeX ? -1 : 1)
    p.gazeY = clamp(((v('eyeLookUp' + L) + v('eyeLookUp' + R)) / 2 - (v('eyeLookDown' + L) + v('eyeLookDown' + R)) / 2) * o.gaze * 1.3, -1, 1)
  }
  p.yaw = clamp(h.yaw - (cal?.yaw ?? 0), -1.1, 1.1)
  p.pitch = clamp(h.pitch - (cal?.pitch ?? 0) + (o.tilt ?? 0), -0.8, 0.8)
  p.roll = clamp(h.roll - (cal?.roll ?? 0), -0.8, 0.8)
  if (cal) {
    p.x = clamp((h.x - cal.x) / 14, -1, 1); p.y = clamp((h.y - cal.y) / 12, -1, 1); p.z = clamp((h.z - cal.z) / 25, -1, 1)
  }
  return o.mirror ? mirrorPose(p) : p
}

/** 거울처럼 보이게: 사용자의 왼쪽이 화면 왼쪽에 온다. */
export function mirrorPose(p: Pose): Pose {
  return {
    ...p,
    blinkL: p.blinkR, blinkR: p.blinkL, wideL: p.wideR, wideR: p.wideL, squintL: p.squintR, squintR: p.squintL,
    browOuterL: p.browOuterR, browOuterR: p.browOuterL, browDownL: p.browDownR, browDownR: p.browDownL,
    smileL: p.smileR, smileR: p.smileL, mouthX: -p.mouthX, gazeX: -p.gazeX, yaw: -p.yaw, roll: -p.roll, x: -p.x,
  }
}

const FAST = new Set<keyof Pose>(['blinkL', 'blinkR'])
const SLOW = new Set<keyof Pose>(['yaw', 'pitch', 'roll', 'x', 'y', 'z'])
export const MOUTH = new Set<keyof Pose>(['jaw', 'smileL', 'smileR', 'frown', 'pucker', 'funnel', 'stretch', 'press', 'mouthX', 'puff'])
/** 입 빠르기 0~1 → 따라가는 데 걸리는 시간(초). 말소리는 음절이 짧아 고개보다 훨씬 빨라야 한다. */
export const mouthTau = (speed: number) => 0.06 * Math.pow(0.1, speed)
/** 프레임 속도와 무관한 부드럽게 하기. amount 0은 즉시, 1은 가장 부드럽다. mouth는 입만 따로 정하는 시간이다. */
export class Smoother {
  readonly value = neutralPose()
  step(target: Pose, dt: number, amount: number, mouth: number) {
    for (const k of POSE_KEYS) {
      const base = FAST.has(k) ? 0.018 : SLOW.has(k) ? 0.075 : 0.045
      const tau = MOUTH.has(k) ? mouth : base * (0.15 + amount * 1.7)
      this.value[k] += (target[k] - this.value[k]) * (1 - Math.exp(-dt / tau))
    }
    return this.value
  }
}
