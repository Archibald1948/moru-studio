import { averageCalibration, headFromMatrix, type Calibration, type RawFrame } from './signals'

/** 정면을 정하는 규칙. 버튼을 누르느라 아래를 보던 자세가 정면으로 굳지 않게, 앞을 보고 가만히 있을 때만 배운다. */
const TURN = ['yaw', 'pitch', 'roll'] as const, MOVE = ['x', 'y', 'z'] as const
const FRONT = { yaw: 0.25, pitch: 0.18, roll: 0.2 }
/** 이보다 크게 기울이면 일부러 취한 자세로 보고 따라가지 않는다. */
const NEAR = { yaw: 0.15, pitch: 0.3, roll: 0.15 }
const WINDOW = 1000, MIN_FRAMES = 12, SETTLE = 1200, GIVE_UP = 6000, FOLLOW = 5

type Head = ReturnType<typeof headFromMatrix>
interface Seen { at: number; raw: RawFrame; head: Head }
const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v))
const lookingDown = (r: RawFrame) => ((r.shapes.eyeLookDownLeft ?? 0) + (r.shapes.eyeLookDownRight ?? 0)) / 2 > 0.5
const still = (list: Seen[]) => TURN.every((k) => { const v = list.map((s) => s.head[k]); return Math.max(...v) - Math.min(...v) < 0.07 })
const limited = (c: Calibration): Calibration => ({ ...c, yaw: clamp(c.yaw, FRONT.yaw), pitch: clamp(c.pitch, FRONT.pitch), roll: clamp(c.roll, FRONT.roll) })

export class Center {
  value: Calibration | null = null
  private seen: Seen[] = []; private since = -1; private last = 0
  learning = true
  /** 정면을 처음부터 다시 배운다. 새로 정할 때까지는 이전 기준을 쓴다. */
  restart() { this.learning = true; this.since = -1; this.seen = [] }

  /** 영상 한 장을 넣는다. follow가 켜져 있으면 가만히 앞을 보는 동안 기준을 천천히 맞춘다. */
  push(raw: RawFrame, now: number, follow: boolean) {
    const dt = Math.min(0.2, Math.max(0, (now - this.last) / 1000)); this.last = now
    if (this.since < 0) this.since = now
    this.seen.push({ at: now, raw, head: headFromMatrix(raw.matrix) })
    while (this.seen.length > MIN_FRAMES && now - this.seen[0].at > WINDOW) this.seen.shift()
    if (this.seen.length < MIN_FRAMES) return
    if (this.learning) this.learn(now); else if (follow) this.follow(dt)
  }

  private learn(now: number) {
    const cal = averageCalibration(this.seen.map((s) => s.raw)), waited = now - this.since
    const front = TURN.every((k) => Math.abs(cal[k]) < FRONT[k]) && !this.seen.some((s) => lookingDown(s.raw))
    if (waited > GIVE_UP || (waited > SETTLE && front && still(this.seen))) { this.value = limited(cal); this.learning = false }
  }
  private follow(dt: number) {
    const cal = this.value!, { head, raw } = this.seen.at(-1)!
    if (lookingDown(raw) || !still(this.seen) || TURN.some((k) => Math.abs(head[k] - cal[k]) > NEAR[k])) return
    const a = 1 - Math.exp(-dt / FOLLOW), next = { ...cal }
    for (const k of [...TURN, ...MOVE]) next[k] += (head[k] - cal[k]) * a
    this.value = limited(next)
  }
}
