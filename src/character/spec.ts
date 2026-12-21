import { PARAMS, PARAM_BY_KEY, defaultSpec, type GroupId, type Spec, type Value } from './params'

export const FORMAT = 'moru.character'
export const VERSION = 1
export interface CharacterFile { format: string; version: number; name: string; spec: Spec }

const HEX = /^#[0-9a-f]{6}$/i

/** 값 하나를 항목 정의에 맞춘다. 쓸 수 없는 값이면 undefined. */
export function sanitizeValue(key: string, v: unknown): Value | undefined {
  const p = PARAM_BY_KEY.get(key)
  if (!p) return undefined
  switch (p.type) {
    case 'num': return typeof v === 'number' && Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : undefined
    case 'color': return typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : undefined
    case 'choice': return p.options.some(([id]) => id === v) ? (v as string) : undefined
    case 'bool': return typeof v === 'boolean' ? v : undefined
  }
}

/** 빠지거나 잘못된 항목은 기본값으로 채운다. 항목이 늘어난 뒤 예전 파일을 열어도 안전하다. */
export function completeSpec(partial: Record<string, unknown>): Spec {
  const out = defaultSpec()
  for (const [k, v] of Object.entries(partial)) {
    const ok = sanitizeValue(k, v)
    if (ok !== undefined) out[k] = ok
  }
  return out
}

export const toFile = (name: string, spec: Spec): CharacterFile => ({ format: FORMAT, version: VERSION, name, spec })

export function parseFile(text: string): CharacterFile {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('캐릭터 파일을 읽을 수 없습니다. JSON 형식이 아닙니다.') }
  const f = raw as Partial<CharacterFile> | null
  if (!f || f.format !== FORMAT || typeof f.spec !== 'object' || !f.spec) throw new Error('모루 스튜디오 캐릭터 파일이 아닙니다.')
  if (typeof f.version !== 'number' || f.version > VERSION) throw new Error('더 새로운 버전에서 만든 파일입니다. 앱을 업데이트해 주세요.')
  const name = typeof f.name === 'string' && f.name.trim() ? f.name.trim().slice(0, 24) : '이름 없음'
  return { format: FORMAT, version: VERSION, name, spec: completeSpec(f.spec) }
}

/** 서로 어울리도록 미리 맞춘 색 묶음. 랜덤이 색을 제각각 고르지 않게 한다. */
const PALETTES = [
  { skin: '#f2b799', hair: '#6b3a2a', tip: '#8a4b33', cloth: '#3f6f63', trim: '#f3e4c8', pop: '#d9583b', iris: '#5b3a29' },
  { skin: '#8d5a3f', hair: '#2a1d1a', tip: '#4a2c22', cloth: '#e0a63a', trim: '#fff3da', pop: '#2f6f8f', iris: '#3a2318' },
  { skin: '#f6d2bd', hair: '#e58a6b', tip: '#f3b08f', cloth: '#27384a', trim: '#f2d9cc', pop: '#e5604d', iris: '#4b7a5a' },
  { skin: '#a9c7a0', hair: '#3f5f46', tip: '#6d8f5f', cloth: '#f0e6d2', trim: '#c9583c', pop: '#c9583c', iris: '#6a3f22' },
  { skin: '#f0e7dc', hair: '#33363b', tip: '#5a6068', cloth: '#b8433a', trim: '#f0e7dc', pop: '#33363b', iris: '#39617a' },
  { skin: '#c98a63', hair: '#d8d2c6', tip: '#f4f0e6', cloth: '#4b5d86', trim: '#f1c9a5', pop: '#f0b43c', iris: '#6b4a2a' },
  { skin: '#9fbfd1', hair: '#24445a', tip: '#3b6a82', cloth: '#f3d36b', trim: '#24445a', pop: '#ef7a5a', iris: '#24445a' },
  { skin: '#eab8b4', hair: '#8c2f3b', tip: '#b8505a', cloth: '#5d7a56', trim: '#fbeadf', pop: '#f2c14e', iris: '#5a3a30' },
]
const mix = (hex: string, to: number, amt: number) =>
  '#' + [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16)
    return Math.round(c + (to - c) * amt).toString(16).padStart(2, '0')
  }).join('')

/** 소품이나 튀는 장식이 매번 나오지 않도록 "없음"에 무게를 둔다. */
const QUIET: Record<string, number> = {
  'head.pattern': 0.7, 'makeup.mark': 0.7, 'hair.extra': 0.5, 'acc.glasses': 0.65,
  'acc.hat': 0.65, 'acc.ear': 0.65, 'acc.neck': 0.7, 'outfit.pattern': 0.55, 'hair.style': 0.08,
  'mouth.nose': 0.1, 'brows.style': 0.08, 'ears.style': 0.12, 'outfit.style': 0.03,
}

export function randomize(current: Spec, locked: ReadonlySet<GroupId>, rnd: () => number = Math.random): Spec {
  const next = { ...current }
  const pal = PALETTES[Math.floor(rnd() * PALETTES.length)]
  for (const p of PARAMS) {
    if (locked.has(p.group) || p.group === 'expr') continue
    if (p.type === 'num') {
      // 가운데로 모이는 분포: 극단값은 드물게만 나온다.
      const t = (rnd() + rnd() + rnd()) / 3 - 0.5
      next[p.key] = Math.min(p.max, Math.max(p.min, p.def + t * (p.max - p.min) * 0.8))
    } else if (p.type === 'choice') {
      const quiet = QUIET[p.key]
      const rest = p.options.filter(([id]) => id !== 'none')
      next[p.key] = quiet !== undefined && rnd() < quiet ? 'none' : rest[Math.floor(rnd() * rest.length)][0]
    } else if (p.type === 'bool') {
      next[p.key] = p.key === 'eyes.odd' ? rnd() < 0.08 : false
    }
  }
  const colors: Spec = {
    'head.skin': pal.skin, 'head.patternColor': mix(pal.skin, 255, 0.55),
    'eyes.iris': pal.iris, 'eyes.irisB': pal.pop, 'eyes.line': mix(pal.hair, 20, 0.6), 'eyes.white': '#fffaf4',
    'brows.color': mix(pal.hair, 20, 0.25), 'mouth.noseColor': mix(pal.skin, 60, 0.18), 'mouth.line': mix(pal.hair, 30, 0.45),
    'makeup.blushColor': '#ee7565', 'makeup.shadowColor': pal.pop, 'makeup.markColor': pal.pop,
    'hair.color': pal.hair, 'hair.tip': pal.tip, 'hair.tie': pal.pop, 'ears.inner': mix(pal.pop, 255, 0.45),
    'outfit.color': pal.cloth, 'outfit.trim': pal.trim, 'acc.glassesColor': mix(pal.hair, 20, 0.5),
    'acc.hatColor': pal.pop, 'acc.hatTrim': pal.trim, 'acc.earColor': pal.trim, 'acc.neckColor': pal.pop,
  }
  for (const [k, v] of Object.entries(colors)) if (!locked.has(PARAM_BY_KEY.get(k)!.group)) next[k] = v
  if (!locked.has('ears')) next['ears.own'] = false
  return next
}

const make = (name: string, patch: Spec) => ({ name, spec: completeSpec(patch) })
export const STARTERS = [
  make('모루', {}),
  make('복숭아', {
    'head.skin': '#f8cdbb', 'head.width': 1.16, 'head.height': 0.9, 'head.cheek': 0.8, 'eyes.style': 'button', 'eyes.size': 0.86, 'eyes.iris': '#3b2524', 'eyes.spacing': 0.43, 'eyes.y': -0.1,
    'brows.style': 'dot', 'brows.color': '#c0695a', 'mouth.nose': 'none', 'mouth.style': 'cat', 'mouth.width': 0.8, 'mouth.y': -0.34, 'makeup.blush': 'dot', 'makeup.blushSize': 1.1, 'makeup.blushY': -0.26,
    'hair.style': 'none', 'ears.style': 'bunny', 'ears.inner': '#f29a91', 'outfit.style': 'crew', 'outfit.color': '#e5604d', 'outfit.trim': '#fff0e4', 'outfit.pattern': 'stripe',
  }),
  make('밤톨', {
    'head.skin': '#9a6547', 'head.square': 0.35, 'head.width': 1.12, 'eyes.iris': '#2f1c14', 'eyes.height': 1.15, 'eyes.lash': 'three', 'mouth.noseColor': '#7d4c34', 'makeup.blushColor': '#d9583b', 'mouth.teeth': 'buck',
    'hair.style': 'curly', 'hair.color': '#33211c', 'hair.tip': '#573226', 'hair.volume': 1.2, 'hair.bangs': 'center', 'hair.side': 0.45, 'hair.back': 0.4, 'ears.style': 'human', 'outfit.style': 'turtle', 'outfit.color': '#e0a63a', 'outfit.trim': '#c98722', 'acc.glasses': 'round', 'acc.glassesColor': '#f2e6cf',
    'eyes.line': '#24130f', 'brows.color': '#2c1a15', 'brows.style': 'thick',
  }),
  make('이끼', {
    'head.skin': '#a9c7a0', 'head.jaw': 0.5, 'head.crown': -0.4, 'head.pattern': 'muzzle', 'head.patternColor': '#dfe8c8', 'eyes.style': 'sleepy', 'eyes.iris': '#b5712d', 'eyes.pupil': 'slit', 'eyes.spacing': 0.42, 'eyes.line': '#2f4434', 'brows.style': 'none', 'mouth.nose': 'dash', 'mouth.noseColor': '#5f7f5c', 'mouth.line': '#38503c', 'mouth.width': 1.4, 'mouth.teeth': 'fang', 'eyes.lash': 'none',
    'hair.style': 'none', 'ears.style': 'horn', 'ears.own': true, 'ears.color': '#f0e6d2', 'outfit.style': 'hoodie', 'outfit.color': '#f0e6d2', 'outfit.trim': '#c9583c', 'makeup.freckles': 0.5, 'makeup.blushColor': '#d98a5c',
  }),
  make('우유', {
    'head.skin': '#f4e6da', 'eyes.style': 'cat', 'eyes.iris': '#39718a', 'eyes.odd': true, 'eyes.irisB': '#c98a2e', 'eyes.line': '#2a2c31', 'hair.style': 'smooth', 'hair.color': '#33363b', 'hair.tip': '#4c5158', 'hair.bangs': 'full', 'hair.bangsLength': 0.55, 'hair.side': 0.85, 'hair.back': 0.8, 'hair.clump': 0.25,
    'ears.style': 'cat', 'ears.own': true, 'ears.color': '#33363b', 'brows.style': 'flat', 'brows.color': '#33363b', 'mouth.style': 'lips', 'mouth.lip': '#c4504c', 'mouth.width': 0.8, 'mouth.noseColor': '#e3bda9', 'outfit.style': 'shirt', 'outfit.color': '#b8433a', 'outfit.trim': '#fbf4ea', 'acc.neck': 'bow', 'acc.neckColor': '#33363b', 'makeup.shadow': 0.4,
  }),
  make('숯', {
    'head.skin': '#c98a63', 'head.jaw': 0.4, 'head.square': 0.45, 'head.height': 1.05, 'eyes.style': 'almond', 'eyes.iris': '#6b4a2a', 'eyes.size': 0.88, 'eyes.height': 0.9, 'eyes.lash': 'none', 'brows.style': 'angry', 'brows.color': '#8f897c', 'hair.style': 'spiky', 'hair.color': '#dcd6ca', 'hair.volume': 1.1, 'hair.side': 0.15, 'hair.back': 0.2, 'hair.bangs': 'choppy', 'hair.bangsLength': 0.25,
    'outfit.style': 'hoodie', 'outfit.color': '#34435f', 'outfit.trim': '#f0b43c', 'acc.ear': 'headset', 'acc.earColor': '#f0b43c', 'mouth.nose': 'wide', 'mouth.noseColor': '#b87650', 'makeup.blush': 'none', 'makeup.mark': 'band', 'makeup.markColor': '#f3dcb9',
  }),
]
