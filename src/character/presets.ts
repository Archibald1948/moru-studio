import type { Spec } from './params'

/** 여러 항목을 한 번에 바꾸는 묶음. 피부색, 머리색, 옷 색은 건드리지 않는다. */
export interface Preset { id: string; label: string; patch: Spec }

const HAIR: Spec = { 'hair.style': 'smooth', 'hair.volume': 1, 'hair.clump': 0.4, 'hair.bangs': 'side', 'hair.bangsLength': 0.5, 'hair.side': 0.4, 'hair.back': 0.35, 'hair.lock': 0, 'hair.extra': 'none', 'hair.extraSize': 1 }
const hair = (id: string, label: string, patch: Spec): Preset => ({ id, label, patch: { ...HAIR, ...patch } })

export const HAIR_PRESETS: Preset[] = [
  hair('long', '긴 생머리', { 'hair.bangs': 'see', 'hair.bangsLength': 0.5, 'hair.side': 1, 'hair.back': 1, 'hair.clump': 0.25 }),
  hair('wave', '긴 웨이브', { 'hair.style': 'wave', 'hair.bangs': 'curtain', 'hair.side': 1, 'hair.back': 1, 'hair.volume': 1.1 }),
  hair('bob', '단발', { 'hair.style': 'bob', 'hair.bangs': 'see', 'hair.side': 0.54, 'hair.back': 0.58 }),
  hair('hime', '히메컷', { 'hair.bangs': 'full', 'hair.bangsLength': 0.52, 'hair.side': 0.72, 'hair.back': 1, 'hair.clump': 0.1 }),
  hair('ponytail', '포니테일', { 'hair.bangs': 'see', 'hair.side': 0.3, 'hair.back': 0.2, 'hair.lock': 0.55, 'hair.extra': 'pony', 'hair.extraSize': 1.3 }),
  hair('twintail', '양갈래', { 'hair.bangs': 'full', 'hair.bangsLength': 0.45, 'hair.side': 0.3, 'hair.back': 0.2, 'hair.lock': 0.45, 'hair.extra': 'twin', 'hair.extraSize': 1.25 }),
  hair('braids', '양갈래 땋기', { 'hair.bangs': 'curtain', 'hair.side': 0.35, 'hair.back': 0.3, 'hair.extra': 'braids', 'hair.extraSize': 1.1 }),
  hair('lowbun', '낮은 당고', { 'hair.bangs': 'curtain', 'hair.side': 0.35, 'hair.back': 0.3, 'hair.lock': 0.6, 'hair.extra': 'lowbun', 'hair.extraSize': 1.2 }),
  hair('buns', '당고 둘', { 'hair.bangs': 'round', 'hair.side': 0.3, 'hair.back': 0.2, 'hair.lock': 0.5, 'hair.extra': 'buns' }),
  hair('drills', '롤 양갈래', { 'hair.bangs': 'full', 'hair.side': 0.35, 'hair.back': 0.3, 'hair.extra': 'drills', 'hair.extraSize': 1.1 }),
  hair('pixie', '숏컷', { 'hair.style': 'layer', 'hair.bangs': 'side', 'hair.bangsLength': 0.45, 'hair.side': 0.36, 'hair.back': 0.32 }),
  hair('dandy', '댄디컷', { 'hair.style': 'layer', 'hair.bangs': 'choppy', 'hair.bangsLength': 0.4, 'hair.side': 0.14, 'hair.back': 0.14 }),
  hair('comma', '가르마', { 'hair.bangs': 'curtain', 'hair.bangsLength': 0.2, 'hair.side': 0.12, 'hair.back': 0.14, 'hair.volume': 1.15 }),
  hair('slick', '올백', { 'hair.bangs': 'none', 'hair.side': 0.1, 'hair.back': 0.12 }),
  hair('wolf', '울프컷', { 'hair.style': 'layer', 'hair.bangs': 'choppy', 'hair.bangsLength': 0.55, 'hair.side': 0.4, 'hair.back': 0.7, 'hair.volume': 1.15 }),
  hair('perm', '곱슬 파마', { 'hair.style': 'curly', 'hair.bangs': 'full', 'hair.bangsLength': 0.4, 'hair.side': 0.2, 'hair.back': 0.2 }),
]

const pick = (id: string) => HAIR_PRESETS.find((p) => p.id === id)!.patch
/** 인상을 만드는 항목 전부. 어떤 인상에서 넘어와도 앞의 값이 남지 않게 모두 적는다. */
const FACE: Spec = {
  'head.width': 1.08, 'head.height': 0.98, 'head.square': 0.15, 'head.jaw': 0, 'head.crown': 0, 'head.cheek': 0.4,
  'eyes.style': 'round', 'eyes.size': 1, 'eyes.width': 1, 'eyes.height': 1.08, 'eyes.tilt': 0, 'eyes.spacing': 0.37, 'eyes.y': -0.04, 'eyes.irisSize': 0.96, 'eyes.shine': 'two', 'eyes.lineWidth': 0.45, 'eyes.lash': 'none', 'eyes.lashLength': 0.7, 'eyes.fold': 0.3,
  'brows.style': 'arch', 'brows.thickness': 1, 'brows.length': 0.9, 'brows.angle': 0, 'brows.y': 0.02,
  'mouth.nose': 'button', 'mouth.noseSize': 1, 'mouth.style': 'line', 'mouth.width': 1, 'mouth.curve': 0.35,
  'makeup.blush': 'soft', 'makeup.blushAlpha': 0.45, 'makeup.shadow': 0, 'makeup.beard': 'none',
  'ears.style': 'human', 'outfit.shoulder': 1, 'outfit.waist': 0, 'outfit.arm': 1, 'outfit.neck': 0.15,
}
const face = (id: string, label: string, hairId: string, patch: Spec): Preset => ({ id, label, patch: { ...FACE, ...pick(hairId), ...patch } })
const SLIM: Spec = { 'outfit.shoulder': 0.84, 'outfit.waist': 0.6, 'outfit.arm': 0.78, 'outfit.neck': 0.35 }

export const FACE_PRESETS: Preset[] = [
  face('girl-soft', '여자, 순한', 'long', { ...SLIM, 'head.jaw': -0.3, 'head.square': 0.05, 'head.cheek': 0.45, 'eyes.style': 'big', 'eyes.size': 1.06, 'eyes.lash': 'doll', 'eyes.lashLength': 0.6, 'eyes.shine': 'big', 'eyes.fold': 0.5, 'brows.style': 'thin', 'brows.thickness': 1.2, 'mouth.noseSize': 0.65, 'mouth.style': 'tint', 'mouth.width': 0.76, 'makeup.blushAlpha': 0.55, 'outfit.style': 'cardigan' }),
  face('girl-sharp', '여자, 또렷한', 'wave', { ...SLIM, 'head.jaw': -0.42, 'head.square': 0.05, 'head.cheek': 0.2, 'eyes.style': 'fox', 'eyes.size': 1.08, 'eyes.height': 1.2, 'eyes.lash': 'liner', 'eyes.lashLength': 0.8, 'eyes.fold': 0.65, 'brows.style': 'thin', 'brows.thickness': 1.5, 'brows.angle': 0.18, 'mouth.noseSize': 0.65, 'mouth.style': 'full', 'mouth.width': 0.72, 'makeup.shadow': 0.45, 'makeup.blushAlpha': 0.35, 'outfit.style': 'offshoulder' }),
  face('girl-short', '여자, 산뜻한', 'bob', { ...SLIM, 'head.jaw': -0.22, 'head.cheek': 0.55, 'eyes.style': 'round', 'eyes.size': 1.04, 'eyes.lash': 'three', 'eyes.lashLength': 0.6, 'brows.style': 'flat', 'brows.thickness': 0.7, 'brows.length': 0.75, 'mouth.noseSize': 0.7, 'mouth.style': 'tint', 'mouth.width': 0.8, 'outfit.style': 'sailor' }),
  face('boy-soft', '남자, 순한', 'dandy', { 'head.jaw': 0.1, 'head.square': 0.25, 'eyes.style': 'droopy', 'eyes.size': 0.9, 'brows.style': 'flat', 'brows.thickness': 1.35, 'mouth.width': 0.95, 'makeup.blushAlpha': 0.25, 'outfit.shoulder': 1.08, 'outfit.style': 'crew' }),
  face('boy-sharp', '남자, 또렷한', 'comma', { 'head.jaw': 0.05, 'head.square': 0.45, 'head.height': 1.05, 'head.cheek': 0.1, 'eyes.style': 'almond', 'eyes.size': 0.9, 'eyes.lineWidth': 0.6, 'brows.style': 'angry', 'brows.thickness': 1.4, 'makeup.blush': 'none', 'outfit.shoulder': 1.2, 'outfit.arm': 1.08, 'outfit.neck': 0.25, 'outfit.style': 'blazer' }),
  face('boy-rough', '남자, 거친', 'slick', { 'head.jaw': 0.35, 'head.square': 0.6, 'head.height': 1.04, 'head.cheek': 0.1, 'eyes.style': 'sleepy', 'eyes.size': 0.88, 'brows.style': 'thick', 'mouth.nose': 'wide', 'mouth.width': 1.15, 'makeup.blush': 'none', 'makeup.beard': 'stubble', 'outfit.shoulder': 1.28, 'outfit.arm': 1.2, 'outfit.style': 'varsity' }),
]

export const matches = (spec: Spec, p: Preset) => Object.entries(p.patch).every(([k, v]) => spec[k] === v)
