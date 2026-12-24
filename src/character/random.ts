import { PARAMS, PARAM_BY_KEY, type GroupId, type Spec } from './params'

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
  'makeup.beard': 0.88, 'outfit.emblem': 0.75, 'acc.hair': 0.65, 'acc.face': 0.9, 'acc.back': 0.82, 'acc.buddy': 0.85,
}

export function randomize(current: Spec, locked: ReadonlySet<GroupId>, rnd: () => number = Math.random): Spec {
  const next = { ...current }
  const pal = PALETTES[Math.floor(rnd() * PALETTES.length)]
  for (const p of PARAMS) {
    // 직접 올린 그림과 맞춰 둔 자리는 섞지 않는다.
    if (locked.has(p.group) || p.group === 'expr' || p.key.startsWith('makeup.art')) continue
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
    'mouth.lip': mix(pal.pop, 90, 0.15), 'makeup.beardColor': mix(pal.hair, 20, 0.15), 'outfit.inner': mix(pal.trim, 255, 0.4), 'outfit.emblemColor': pal.pop,
    'acc.hairColor': pal.pop, 'acc.faceColor': mix(pal.trim, 255, 0.4), 'acc.backColor': mix(pal.trim, 255, 0.3), 'acc.buddyColor': '#f7d35c',
  }
  for (const [k, v] of Object.entries(colors)) if (!locked.has(PARAM_BY_KEY.get(k)!.group)) next[k] = v
  if (!locked.has('ears')) next['ears.own'] = false
  // 모자와 머리 장식이 겹치면 지저분해서 하나만 남긴다.
  if (!locked.has('acc') && next['acc.hat'] !== 'none') next['acc.hair'] = 'none'
  return next
}
