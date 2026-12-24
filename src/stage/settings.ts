import { CUTS, sanitizeCut, type Cut, type MyShot } from './shots'

export type LightId = 'soft' | 'bright' | 'warm' | 'cool' | 'drama'
export type BackgroundId = 'color' | 'fade' | 'set' | 'green' | 'blue'
export type SetId = 'room' | 'news' | 'show' | 'field'
export type Split = 1 | 2 | 4
export type Corner = 'tl' | 'tr' | 'bl' | 'br'
export type SelfSize = 's' | 'm' | 'l'

/** 캐릭터와 함께 저장해 두었다가 되살리는 배경과 조명 */
export interface Look { background: BackgroundId; color: string; set: SetId; light: LightId; power: number; angle: number }
export interface StageSettings extends Look {
  split: Split; cuts: Cut[]; myShots: MyShot[]
  mirror: boolean; lockGaze: boolean; flipGazeX: boolean; gaze: number; smooth: number
  /** 입이 따라오는 빠르기. 고개와 눈의 부드럽게와는 따로 움직인다. */
  mouthSpeed: number; voiceGain: number
  rangeTurn: number; rangeMove: number; rangeDepth: number
  /** 정면을 스스로 다시 맞출지, 그리고 손으로 더하는 고개 위아래 각도 */
  autoCenter: boolean; tilt: number
  /** 캐릭터 위에 띄우는 내 카메라 모습. selfGhost는 캐릭터만 보기(방송 화면)에서도 띄울지 */
  selfShow: boolean; selfGhost: boolean; selfCorner: Corner; selfSize: SelfSize; selfRound: boolean; selfAlpha: number
}

export const SETS: [SetId, string][] = [['room', '방'], ['news', '뉴스'], ['show', '무대'], ['field', '들판']]
const BACKGROUNDS: BackgroundId[] = ['color', 'fade', 'set', 'green', 'blue'], LIGHT_IDS: LightId[] = ['soft', 'bright', 'warm', 'cool', 'drama']

export const defaultLook = (): Look => ({ background: 'fade', color: '#a9c3c0', set: 'room', light: 'soft', power: 1, angle: 0.4 })
export const defaultStage = (): StageSettings => ({
  ...defaultLook(), split: 1, cuts: CUTS.map((c) => ({ ...c })), myShots: [],
  mirror: true, lockGaze: false, flipGazeX: false, gaze: 1, smooth: 0.4, mouthSpeed: 0.85, voiceGain: 1,
  rangeTurn: 1, rangeMove: 1, rangeDepth: 1, autoCenter: true, tilt: 0,
  selfShow: true, selfGhost: false, selfCorner: 'bl', selfSize: 'm', selfRound: false, selfAlpha: 1,
})

type Loose = Record<string, unknown>
const isObject = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v)
const pick = <T>(v: unknown, list: readonly T[], def: T) => (list.includes(v as T) ? (v as T) : def)
const within = (v: unknown, min: number, max: number, def: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def)
const flag = (v: unknown, def: boolean) => (typeof v === 'boolean' ? v : def)

export const lookOf = (s: Look): Look => ({ background: s.background, color: s.color, set: s.set, light: s.light, power: s.power, angle: s.angle })
export function sanitizeLook(raw: unknown): Look | undefined {
  if (!isObject(raw)) return undefined
  const d = defaultLook()
  return {
    background: pick(raw.background, BACKGROUNDS, d.background), set: pick(raw.set, SETS.map(([id]) => id), d.set), light: pick(raw.light, LIGHT_IDS, d.light),
    color: typeof raw.color === 'string' && /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color.toLowerCase() : d.color,
    power: within(raw.power, 0.4, 1.6, d.power), angle: within(raw.angle, -1, 1, d.angle),
  }
}

/** 저장된 장면을 읽는다. 카메라가 하나뿐이던 예전 설정(framing)도 이어받는다. */
export function sanitizeStage(raw: unknown): StageSettings {
  const d = defaultStage()
  if (!isObject(raw)) return d
  const cuts = d.cuts.map((c, i) => sanitizeCut(Array.isArray(raw.cuts) ? raw.cuts[i] : i === 0 ? { framing: raw.framing } : undefined, c))
  const myShots = (Array.isArray(raw.myShots) ? raw.myShots : []).filter(isObject).filter((m) => typeof m.id === 'string' && typeof m.name === 'string')
    .map((m) => ({ id: m.id as string, name: m.name as string, ...sanitizeCut(m, d.cuts[0]) }))
  return {
    ...sanitizeLook(raw)!, cuts, myShots, split: pick(raw.split, [1, 2, 4] as const, 1),
    mirror: flag(raw.mirror, d.mirror), lockGaze: flag(raw.lockGaze, d.lockGaze), flipGazeX: flag(raw.flipGazeX, d.flipGazeX),
    gaze: within(raw.gaze, 0, 2, d.gaze), smooth: within(raw.smooth, 0, 1, d.smooth), mouthSpeed: within(raw.mouthSpeed, 0, 1, d.mouthSpeed), voiceGain: within(raw.voiceGain, 0.3, 2, d.voiceGain),
    rangeTurn: within(raw.rangeTurn, 0, 1, 1), rangeMove: within(raw.rangeMove, 0, 1, 1), rangeDepth: within(raw.rangeDepth, 0, 1, 1),
    autoCenter: flag(raw.autoCenter, d.autoCenter), tilt: within(raw.tilt, -0.35, 0.35, d.tilt),
    selfShow: flag(raw.selfShow, d.selfShow), selfGhost: flag(raw.selfGhost, d.selfGhost), selfRound: flag(raw.selfRound, d.selfRound), selfAlpha: within(raw.selfAlpha, 0.2, 1, d.selfAlpha),
    selfCorner: pick(raw.selfCorner, ['tl', 'tr', 'bl', 'br'] as const, d.selfCorner), selfSize: pick(raw.selfSize, ['s', 'm', 'l'] as const, d.selfSize),
  }
}
