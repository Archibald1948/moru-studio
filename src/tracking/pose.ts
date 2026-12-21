/** 캐릭터가 이해하는 표정 값. 카메라든 휴대폰이든 녹화든 입력은 전부 이 형태로 바꿔 넣는다. L은 캐릭터 기준 왼쪽(화면 오른쪽). */
export interface Pose {
  blinkL: number; blinkR: number; wideL: number; wideR: number; squintL: number; squintR: number
  gazeX: number; gazeY: number
  browInner: number; browOuterL: number; browOuterR: number; browDownL: number; browDownR: number
  jaw: number; smileL: number; smileR: number; frown: number; pucker: number; funnel: number
  stretch: number; press: number; mouthX: number; puff: number; sneer: number
  yaw: number; pitch: number; roll: number; x: number; y: number; z: number
}
export const neutralPose = (): Pose => ({
  blinkL: 0, blinkR: 0, wideL: 0, wideR: 0, squintL: 0, squintR: 0, gazeX: 0, gazeY: 0,
  browInner: 0, browOuterL: 0, browOuterR: 0, browDownL: 0, browDownR: 0,
  jaw: 0, smileL: 0, smileR: 0, frown: 0, pucker: 0, funnel: 0, stretch: 0, press: 0, mouthX: 0, puff: 0, sneer: 0,
  yaw: 0, pitch: 0, roll: 0, x: 0, y: 0, z: 0,
})
export const POSE_KEYS = Object.keys(neutralPose()) as (keyof Pose)[]

export const EXPRESSIONS: { id: string; label: string; pose: Partial<Pose> }[] = [
  { id: 'neutral', label: '무표정', pose: {} },
  { id: 'smile', label: '미소', pose: { smileL: 0.85, smileR: 0.85, squintL: 0.35, squintR: 0.35, browInner: 0.15 } },
  { id: 'laugh', label: '웃음', pose: { smileL: 1, smileR: 1, jaw: 0.62, blinkL: 0.95, blinkR: 0.95, squintL: 1, squintR: 1, browOuterL: 0.5, browOuterR: 0.5, pitch: -0.1 } },
  { id: 'wow', label: '놀람', pose: { jaw: 0.6, funnel: 0.7, wideL: 1, wideR: 1, browInner: 1, browOuterL: 1, browOuterR: 1 } },
  { id: 'angry', label: '화남', pose: { browDownL: 1, browDownR: 1, squintL: 0.5, squintR: 0.5, frown: 0.75, press: 0.5, pitch: 0.12 } },
  { id: 'wink', label: '윙크', pose: { blinkR: 1, squintR: 0.9, smileR: 0.9, smileL: 0.5, roll: 0.14, browOuterL: 0.5 } },
  { id: 'talk', label: '말하기', pose: { jaw: 0.32, smileL: 0.3, smileR: 0.3, browInner: 0.2 } },
]
