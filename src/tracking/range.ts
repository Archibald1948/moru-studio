import type { Pose } from './pose'

export interface MoveRange { rangeTurn: number; rangeMove: number; rangeDepth: number }
/** 한계 가까이에서 서서히 느려져 벽에 부딪힌 듯 멈추지 않는다. */
export function softLimit(v: number, limit: number) {
  if (limit <= 0) return 0
  const a = Math.abs(v), free = limit * 0.6
  return a <= free ? v : Math.sign(v) * (free + (limit - free) * Math.tanh((a - free) / (limit - free)))
}
/** 캐릭터가 화면 밖으로 나가지 않도록 고개와 몸의 이동 범위를 줄인다. 1이면 제한하지 않는다. */
export function limitPose(p: Pose, r: MoveRange): Pose {
  const cap = (v: number, range: number, max: number) => (range >= 1 ? v : softLimit(v, range * max))
  return {
    ...p, yaw: cap(p.yaw, r.rangeTurn, 1.1), pitch: cap(p.pitch, r.rangeTurn, 0.8), roll: cap(p.roll, r.rangeTurn, 0.8),
    x: cap(p.x, r.rangeMove, 1), y: cap(p.y, r.rangeMove, 1), z: cap(p.z, r.rangeDepth, 1),
  }
}
