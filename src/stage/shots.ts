/** 카메라가 바라볼 높이, 보여 줄 세로와 가로 범위, 옆으로 도는 각도 */
export interface View { y: number; h: number; w: number; yaw: number; pitch: number }
export type Framing = 'bust' | 'face' | 'wide'
export const FRAMES: Record<Framing, View> = {
  bust: { y: -0.12, h: 4.3, w: 3.1, yaw: 0, pitch: 0.03 },
  face: { y: 0.05, h: 3, w: 2.7, yaw: 0, pitch: 0.02 },
  wide: { y: -0.3, h: 5.6, w: 4, yaw: 0, pitch: 0.03 },
}

/** 정면에서 벗어난 정도. 마우스로 돌린 만큼과 프리셋이 같은 형태를 쓴다. */
export interface Orbit { yaw: number; pitch: number; zoom: number }
export interface Cut extends Orbit { framing: Framing }
export interface MyShot extends Cut { id: string; name: string }
export const MAX_MY_SHOTS = 4

export const SHOTS: { id: string; label: string; orbit: Orbit }[] = [
  { id: 'front', label: '정면', orbit: { yaw: 0, pitch: 0, zoom: 1 } },
  { id: 'left', label: '왼쪽', orbit: { yaw: -0.55, pitch: 0.02, zoom: 1 } },
  { id: 'right', label: '오른쪽', orbit: { yaw: 0.55, pitch: 0.02, zoom: 1 } },
  { id: 'side', label: '옆모습', orbit: { yaw: 1.35, pitch: 0, zoom: 1 } },
  { id: 'low', label: '아래에서', orbit: { yaw: 0.18, pitch: -0.22, zoom: 1 } },
  { id: 'high', label: '위에서', orbit: { yaw: -0.18, pitch: 0.46, zoom: 1.05 } },
]
/** 멀티캠을 처음 켰을 때의 네 화면 */
export const CUTS: Cut[] = [
  { framing: 'bust', ...SHOTS[0].orbit }, { framing: 'face', ...SHOTS[2].orbit },
  { framing: 'face', ...SHOTS[1].orbit }, { framing: 'wide', ...SHOTS[5].orbit },
]

const clamp = (v: unknown, min: number, max: number, def: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def)
export function sanitizeCut(raw: unknown, def: Cut): Cut {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Cut>
  return {
    framing: r.framing && Object.hasOwn(FRAMES, r.framing) ? r.framing : def.framing,
    yaw: clamp(r.yaw, -Math.PI, Math.PI, def.yaw), pitch: clamp(r.pitch, -0.5, 1, def.pitch), zoom: clamp(r.zoom, 0.45, 1.8, def.zoom),
  }
}
export const wrapAngle = (a: number) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2
export const withOrbit = (v: View, o: Orbit): View => ({ y: v.y, h: v.h * o.zoom, w: v.w * o.zoom, yaw: v.yaw + o.yaw, pitch: v.pitch + o.pitch })
export const cutView = (c: Cut) => withOrbit(FRAMES[c.framing], c)
export const sameOrbit = (a: Orbit, b: Orbit) => Math.abs(a.yaw - b.yaw) + Math.abs(a.pitch - b.pitch) + Math.abs(a.zoom - b.zoom) < 0.001

/** 화면을 나눈 자리. 왼쪽 위가 원점이고 전체를 1로 본다. */
export interface Pane { x: number; y: number; w: number; h: number }
export function panes(split: 1 | 2 | 4, tall: boolean): Pane[] {
  if (split === 1) return [{ x: 0, y: 0, w: 1, h: 1 }]
  if (split === 2) return tall ? [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }] : [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }]
  return [0, 1, 2, 3].map((i) => ({ x: (i % 2) * 0.5, y: Math.floor(i / 2) * 0.5, w: 0.5, h: 0.5 }))
}
export const paneAt = (list: Pane[], x: number, y: number) => Math.max(0, list.findIndex((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h))
