import { neutralPose, POSE_KEYS, type Pose } from '../tracking/pose'

export const RATE = 30
export const MAX_SECONDS = 600
/** 표정 기록 한 번. 값은 keys 순서로 이어 붙인 표정이며 1초에 RATE장이다. */
export interface Take { id: string; name: string; at: number; seconds: number; keys: string[]; frames: Float32Array }
export type TakeInfo = Pick<Take, 'id' | 'name' | 'at' | 'seconds'>

/** 화면 속도가 들쭉날쭉해도 같은 간격으로 담는다. */
export class Recorder {
  private data: number[] = []; private count = 0; private clock = 0
  private before: Pose | null = null
  get seconds() { return this.clock }
  get full() { return this.clock >= MAX_SECONDS }
  add(p: Pose, dt: number) {
    const from = this.before ?? p, start = this.clock
    if (this.before) this.clock += dt
    while (this.count / RATE <= this.clock + 1e-9) {
      const t = this.clock > start ? (this.count / RATE - start) / (this.clock - start) : 1
      for (const k of POSE_KEYS) this.data.push(from[k] + (p[k] - from[k]) * t)
      this.count++
    }
    this.before = { ...p }
  }
  finish(name: string): Take {
    return { id: crypto.randomUUID(), name, at: Date.now(), seconds: Math.max(0, (this.count - 1) / RATE), keys: [...POSE_KEYS], frames: new Float32Array(this.data) }
  }
}

/** 기록에서 t초의 표정. 표정 항목이 늘거나 줄어도 이름으로 찾아 읽는다. */
export function sampleTake(take: Take, t: number): Pose {
  const n = take.keys.length, last = take.frames.length / n - 1, f = Math.min(last, Math.max(0, t * RATE))
  const a = Math.floor(f), b = Math.min(last, a + 1), k = f - a, out = neutralPose()
  take.keys.forEach((key, i) => { if (key in out) out[key as keyof Pose] = take.frames[a * n + i] * (1 - k) + take.frames[b * n + i] * k })
  return out
}
