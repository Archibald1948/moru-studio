/**
 * 캐릭터를 이루는 모든 조절 항목의 단일 출처.
 * UI, 저장 파일 검증, 랜덤, 되돌리기가 모두 이 목록을 읽는다.
 * 항목을 추가하려면 여기에 한 줄을 넣고, 해당 부위의 build 함수에서 값을 읽으면 된다.
 */
export type Value = number | string | boolean
export type Spec = Record<string, Value>

export const GROUPS = [
  { id: 'head', label: '얼굴형' },
  { id: 'eyes', label: '눈' },
  { id: 'brows', label: '눈썹' },
  { id: 'mouth', label: '코와 입' },
  { id: 'makeup', label: '메이크업' },
  { id: 'hair', label: '머리' },
  { id: 'ears', label: '귀' },
  { id: 'outfit', label: '옷' },
  { id: 'acc', label: '소품' },
  { id: 'expr', label: '표정 성격' },
] as const
export type GroupId = (typeof GROUPS)[number]['id']

interface Base {
  key: string
  group: GroupId
  section: string
  label: string
  when?: (s: Spec) => boolean
}
export interface NumParam extends Base { type: 'num'; min: number; max: number; def: number }
export interface ColorParam extends Base { type: 'color'; def: string }
export interface ChoiceParam extends Base { type: 'choice'; options: [string, string][]; def: string }
export interface BoolParam extends Base { type: 'bool'; def: boolean }
/** 그림 한 장. 값은 data URL이고 비어 있으면 그림이 없다. */
export interface ImageParam extends Base { type: 'image'; def: string }
export const ART_LIMIT = 200_000
export type Param = NumParam | ColorParam | ChoiceParam | BoolParam | ImageParam

export const PARAMS: Param[] = []

function section(group: GroupId, name: string, sectionWhen?: (s: Spec) => boolean) {
  const base = (key: string, label: string, when?: (s: Spec) => boolean): Base => ({
    key: `${group}.${key}`, group, section: name, label,
    when: sectionWhen && when ? (s) => sectionWhen(s) && when(s) : (when ?? sectionWhen),
  })
  return {
    num: (key: string, label: string, min: number, max: number, def: number, when?: (s: Spec) => boolean) =>
      void PARAMS.push({ ...base(key, label, when), type: 'num', min, max, def }),
    color: (key: string, label: string, def: string, when?: (s: Spec) => boolean) =>
      void PARAMS.push({ ...base(key, label, when), type: 'color', def }),
    choice: (key: string, label: string, options: [string, string][], def: string, when?: (s: Spec) => boolean) =>
      void PARAMS.push({ ...base(key, label, when), type: 'choice', options, def }),
    bool: (key: string, label: string, def: boolean, when?: (s: Spec) => boolean) =>
      void PARAMS.push({ ...base(key, label, when), type: 'bool', def }),
    image: (key: string, label: string) => void PARAMS.push({ ...base(key, label), type: 'image', def: '' }),
  }
}
const not = (key: string, ...v: Value[]) => (s: Spec) => !v.includes(s[key])
const is = (key: string, ...v: Value[]) => (s: Spec) => v.includes(s[key])

// ── 얼굴형 ─────────────────────────────────────────
{
  const a = section('head', '피부')
  a.color('skin', '피부색', '#f2b799')
  a.num('gloss', '윤기', 0, 1, 0.3)
  a.choice('pattern', '무늬', [['none', '없음'], ['muzzle', '밝은 입가'], ['patch', '눈 주변'], ['half', '반반']], 'none')
  a.color('patternColor', '무늬색', '#fff1e2', not('head.pattern', 'none'))
  const b = section('head', '비율')
  b.num('width', '너비', 0.8, 1.35, 1.08)
  b.num('height', '높이', 0.8, 1.3, 0.98)
  b.num('depth', '앞뒤 두께', 0.75, 1.15, 0.92)
  b.num('size', '머리 크기', 0.8, 1.2, 1)
  const c = section('head', '윤곽')
  c.num('square', '각진 정도', 0, 1, 0.22)
  c.num('jaw', '턱 너비', -1, 1, 0.12)
  c.num('crown', '이마 너비', -1, 1, -0.05)
  c.num('cheek', '볼살', 0, 1, 0.42)
}
// ── 눈 ────────────────────────────────────────────
{
  const drawn = not('eyes.style', 'button')
  const a = section('eyes', '모양')
  a.choice('style', '눈 모양', [['round', '동그란'], ['almond', '아몬드'], ['droopy', '처진'], ['cat', '고양이'], ['sleepy', '졸린'], ['big', '초롱초롱'], ['fox', '여우'], ['button', '단추']], 'round')
  a.num('size', '크기', 0.5, 1.6, 1)
  a.num('width', '가로 비율', 0.65, 1.5, 1)
  a.num('height', '세로 비율', 0.65, 1.5, 1.08)
  a.num('spacing', '눈 사이', 0.22, 0.58, 0.37)
  a.num('y', '높이', -0.3, 0.3, -0.04)
  a.num('tilt', '기울기', -1, 1, 0)
  const b = section('eyes', '눈동자')
  b.color('iris', '눈동자색', '#5b3a29')
  b.bool('odd', '양쪽 색 다르게', false, drawn)
  b.color('irisB', '반대쪽 색', '#4f8a8b', (s) => drawn(s) && s['eyes.odd'] === true)
  b.num('irisSize', '눈동자 크기', 0.5, 1.3, 0.96, drawn)
  b.choice('pupil', '동공', [['round', '원'], ['slit', '세로'], ['star', '별'], ['heart', '하트'], ['flower', '꽃'], ['ring', '고리'], ['cross', '십자']], 'round', drawn)
  b.num('pupilSize', '동공 크기', 0.2, 0.8, 0.5, drawn)
  b.choice('shine', '반짝임', [['none', '없음'], ['one', '하나'], ['two', '둘'], ['big', '크게'], ['star', '별'], ['heart', '하트']], 'two')
  b.color('white', '흰자색', '#fffaf4', drawn)
  const c = section('eyes', '눈매')
  c.color('line', '눈매선색', '#3a2420')
  c.num('lineWidth', '눈매선 굵기', 0, 1, 0.45, drawn)
  c.choice('lash', '속눈썹', [['none', '없음'], ['wing', '꼬리'], ['three', '세 가닥'], ['full', '풍성'], ['liner', '아이라인'], ['doll', '인형']], 'wing')
  c.num('lashLength', '속눈썹 길이', 0.2, 1.4, 0.7, not('eyes.lash', 'none'))
  c.num('fold', '쌍꺼풀', 0, 1, 0.3, drawn)
}
// ── 눈썹 ───────────────────────────────────────────
{
  const a = section('brows', '모양')
  a.choice('style', '눈썹 모양', [['none', '없음'], ['arch', '아치'], ['flat', '일자'], ['dot', '짧은 점'], ['thick', '굵은'], ['angry', '날렵한'], ['thin', '가는'], ['sad', '처진']], 'arch')
  const on = not('brows.style', 'none')
  a.color('color', '눈썹색', '#5a3327', on)
  a.num('thickness', '굵기', 0.4, 2, 1, on)
  a.num('length', '길이', 0.4, 1.6, 0.9, on)
  a.num('y', '높이', -0.12, 0.2, 0.02, on)
  a.num('angle', '기울기', -1, 1, 0, on)
}
// ── 코와 입 ─────────────────────────────────────────
{
  const a = section('mouth', '코')
  a.choice('nose', '코 모양', [['none', '없음'], ['button', '콩알'], ['wide', '둥근'], ['animal', '동물'], ['dash', '선']], 'button')
  const on = not('mouth.nose', 'none')
  a.color('noseColor', '코 색', '#e79c80', on)
  a.num('noseSize', '코 크기', 0.5, 2, 1, on)
  a.num('noseY', '코 높이', -0.4, 0.05, -0.2, on)
  const b = section('mouth', '입')
  b.choice('style', '입 모양', [['line', '선'], ['lips', '입술'], ['full', '도톰한'], ['tint', '물든'], ['cat', '고양이']], 'line')
  b.num('width', '입 너비', 0.5, 1.8, 1)
  b.num('y', '입 높이', -0.65, -0.28, -0.43)
  b.num('curve', '기본 입꼬리', -1, 1, 0.35)
  b.color('line', '입 선색', '#5d2f2a')
  b.color('lip', '입술색', '#d9675f', is('mouth.style', 'lips', 'full', 'tint'))
  const c = section('mouth', '입 안')
  c.choice('teeth', '이', [['none', '없음'], ['upper', '윗니'], ['both', '위아래'], ['fang', '송곳니'], ['buck', '앞니 둘']], 'upper')
  c.color('inside', '입 안 색', '#6b2230')
  c.color('tongue', '혀 색', '#ec7f7d')
}
// ── 메이크업 ─────────────────────────────────────────
{
  const a = section('makeup', '볼터치')
  a.choice('blush', '볼터치 모양', [['none', '없음'], ['soft', '은은한'], ['dot', '동그라미'], ['line', '빗금'], ['heart', '하트']], 'soft')
  const on = not('makeup.blush', 'none')
  a.color('blushColor', '볼터치 색', '#f07a68', on)
  a.num('blushSize', '볼터치 크기', 0.4, 1.8, 1, on)
  a.num('blushAlpha', '볼터치 진하기', 0.1, 1, 0.5, on)
  a.num('blushY', '볼터치 높이', -0.45, 0.05, -0.27, on)
  const b = section('makeup', '눈화장')
  b.num('shadow', '아이섀도', 0, 1, 0)
  b.color('shadowColor', '섀도 색', '#c26a5a', (s) => Number(s['makeup.shadow']) > 0)
  const c = section('makeup', '포인트')
  c.num('freckles', '주근깨', 0, 1, 0)
  c.choice('mark', '점과 스티커', [['none', '없음'], ['mole', '매력점'], ['star', '별'], ['heart', '하트'], ['moon', '달'], ['flower', '꽃'], ['drop', '눈물'], ['band', '반창고']], 'none')
  c.color('markColor', '포인트 색', '#f4c542', not('makeup.mark', 'none', 'mole'))
  c.num('markX', '좌우 위치', -0.7, 0.7, 0.42, not('makeup.mark', 'none'))
  c.num('markY', '위아래 위치', -0.6, 0.5, -0.3, not('makeup.mark', 'none'))
  const e = section('makeup', '수염')
  e.choice('beard', '수염 모양', [['none', '없음'], ['stubble', '까슬한'], ['mustache', '콧수염'], ['curl', '말린 콧수염'], ['goatee', '턱수염'], ['full', '덥수룩한'], ['whisker', '고양이']], 'none')
  e.color('beardColor', '수염 색', '#5a3327', not('makeup.beard', 'none'))
  const d = section('makeup', '얼굴 그림'), art = not('makeup.art', '')
  d.image('art', '그림 올리기')
  d.num('artSize', '그림 크기', 0.1, 2.6, 0.6, art)
  d.num('artX', '그림 좌우 위치', -0.9, 0.9, 0, art)
  d.num('artY', '그림 위아래 위치', -0.9, 0.9, 0.35, art)
  d.num('artTurn', '그림 기울기', -Math.PI, Math.PI, 0, art)
  d.num('artAlpha', '그림 진하기', 0.1, 1, 1, art)
  d.bool('artMirror', '반대쪽에도 똑같이', false, art)
  d.bool('artOver', '눈과 입 위에 그리기', false, art)
}
// ── 머리 ───────────────────────────────────────────
{
  const on = not('hair.style', 'none')
  const long = is('hair.style', 'smooth', 'wave', 'bob', 'layer', 'curly', 'afro')
  const a = section('hair', '스타일')
  a.choice('style', '머리 모양', [['none', '없음'], ['buzz', '짧은'], ['smooth', '생머리'], ['wave', '웨이브'], ['bob', '안으로 만'], ['layer', '층낸'], ['curly', '곱슬'], ['afro', '아프로'], ['spiky', '삐죽']], 'smooth')
  a.color('color', '머리색', '#6b3a2a', on)
  a.color('tip', '섞는 색', '#8a4b33', long)
  a.choice('mix', '색 섞기', [['tip', '끝으로 갈수록'], ['low', '아래만'], ['half', '반반'], ['streak', '브릿지'], ['front', '앞머리만']], 'tip', long)
  a.num('volume', '볼륨', 0.3, 1.8, 1, on)
  a.num('gloss', '윤기', 0, 1, 0.45, on)
  a.num('clump', '머릿결', 0, 1, 0.45, is('hair.style', 'smooth', 'wave', 'layer'))
  const b = section('hair', '앞머리', on)
  b.choice('bangs', '앞머리 모양', [['none', '넘김'], ['full', '일자'], ['side', '옆가르마'], ['center', '가운데'], ['choppy', '층진'], ['see', '시스루'], ['round', '둥근'], ['curtain', '커튼'], ['cover', '한쪽 가림']], 'side')
  b.num('bangsLength', '앞머리 길이', 0, 1, 0.5, not('hair.bangs', 'none'))
  const c = section('hair', '길이', on)
  c.num('side', '옆머리', 0, 1, 0.4)
  c.num('back', '뒷머리', 0, 1, 0.35)
  c.num('lock', '애교머리', 0, 1, 0)
  const d = section('hair', '묶음')
  d.choice('extra', '묶음 모양', [['none', '없음'], ['pony', '포니테일'], ['side', '한쪽 묶음'], ['twin', '양갈래'], ['lowside', '낮은 한쪽'], ['lowtwin', '낮은 양갈래'], ['braid', '땋은 머리'], ['braids', '양갈래 땋기'], ['drills', '롤 양갈래'], ['bun', '당고'], ['buns', '당고 둘'], ['lowbun', '낮은 당고'], ['apple', '사과머리'], ['ahoge', '더듬이']], 'none')
  d.num('extraSize', '묶음 크기', 0.5, 1.7, 1, not('hair.extra', 'none'))
  d.color('tie', '머리끈 색', '#e2563a', not('hair.extra', 'none', 'ahoge'))
}
// ── 귀 ────────────────────────────────────────────
{
  const on = not('ears.style', 'none')
  const animal = not('ears.style', 'none', 'human', 'elf')
  const a = section('ears', '귀')
  a.choice('style', '귀 모양', [['none', '없음'], ['human', '사람'], ['bear', '곰'], ['cat', '고양이'], ['bunny', '토끼'], ['fox', '여우'], ['dog', '강아지'], ['mouse', '생쥐'], ['elf', '요정'], ['horn', '뿔'], ['ram', '양 뿔'], ['deer', '사슴 뿔'], ['unicorn', '유니콘'], ['feeler', '더듬이']], 'human')
  a.num('size', '크기', 0.5, 1.8, 1, on)
  a.num('spread', '벌어짐', 0, 1, 0.5, animal)
  a.bool('own', '색 따로 정하기', false, on)
  a.color('color', '귀 색', '#6b3a2a', (s) => on(s) && s['ears.own'] === true)
  a.color('inner', '귀 안쪽 색', '#f0a08c', not('ears.style', 'none', 'horn', 'ram', 'deer', 'dog'))
}
// ── 옷 ────────────────────────────────────────────
{
  const on = not('outfit.style', 'none')
  const a = section('outfit', '윗옷')
  a.choice('style', '윗옷 모양', [['none', '없음'], ['tee', '반팔'], ['crew', '맨투맨'], ['hoodie', '후드'], ['zipup', '후드 집업'], ['turtle', '목폴라'], ['shirt', '셔츠'], ['tank', '민소매'], ['halter', '홀터넥'], ['offshoulder', '오프숄더'], ['blouse', '블라우스'], ['dress', '원피스'], ['bustier', '뷔스티에'], ['sailor', '세일러'], ['cardigan', '가디건'], ['vest', '니트 조끼'], ['blazer', '재킷'], ['varsity', '야구 점퍼'], ['padding', '패딩'], ['overalls', '멜빵'], ['hanbok', '한복']], 'hoodie')
  a.color('color', '옷 색', '#3f6f63', on)
  a.color('trim', '포인트 색', '#f3e4c8', on)
  a.color('inner', '안쪽 옷 색', '#f6f1e7', is('outfit.style', 'zipup', 'cardigan', 'vest', 'blazer', 'varsity', 'overalls', 'bustier', 'sailor', 'hanbok'))
  a.choice('pattern', '무늬', [['none', '없음'], ['stripe', '줄무늬'], ['pin', '세로줄'], ['dot', '물방울'], ['check', '체크'], ['gingham', '깅엄'], ['argyle', '마름모'], ['heart', '하트'], ['star', '별'], ['flower', '꽃']], 'none', on)
  a.num('patternScale', '무늬 크기', 0.5, 2, 1, (s) => on(s) && s['outfit.pattern'] !== 'none')
  const e = section('outfit', '가슴 장식', on)
  e.choice('emblem', '장식 모양', [['none', '없음'], ['heart', '하트'], ['star', '별'], ['moon', '달'], ['bolt', '번개'], ['petal', '꽃'], ['smile', '스마일'], ['pocket', '주머니']], 'none')
  e.color('emblemColor', '장식 색', '#d9583b', not('outfit.emblem', 'none'))
  const b = section('outfit', '체형')
  b.num('shoulder', '어깨 너비', 0.7, 1.35, 1)
  b.num('waist', '허리선', 0, 1, 0)
  b.num('arm', '팔 굵기', 0.65, 1.25, 1)
  b.num('neck', '목 길이', 0, 1, 0.15)
}
// ── 소품 ───────────────────────────────────────────
{
  const g = section('acc', '안경')
  g.choice('glasses', '안경 모양', [['none', '없음'], ['round', '동그란'], ['square', '네모'], ['oval', '타원'], ['aviator', '보잉'], ['half', '반무테'], ['cat', '캣아이'], ['heart', '하트'], ['star', '별'], ['flower', '꽃'], ['mono', '외알'], ['patch', '안대']], 'none')
  const go = not('acc.glasses', 'none')
  g.color('glassesColor', '안경테 색', '#2f2b2a', go)
  g.color('lens', '렌즈 색', '#9fc4c9', go)
  g.num('lensAlpha', '렌즈 진하기', 0, 0.95, 0.12, go)
  g.num('glassesSize', '안경 크기', 0.7, 1.4, 1, go)
  const h = section('acc', '모자')
  h.choice('hat', '모자 모양', [['none', '없음'], ['beanie', '비니'], ['cap', '캡모자'], ['bucket', '버킷햇'], ['beret', '베레모'], ['newsboy', '빵모자'], ['straw', '밀짚모자'], ['crown', '왕관'], ['tiara', '티아라'], ['wreath', '화관'], ['halo', '천사 고리'], ['party', '고깔'], ['witch', '마녀'], ['santa', '산타'], ['chef', '요리사'], ['grad', '학사모'], ['bear', '곰 모자'], ['frog', '개구리']], 'none')
  const ho = not('acc.hat', 'none')
  h.color('hatColor', '모자 색', '#d9583b', ho)
  h.color('hatTrim', '모자 포인트 색', '#f6ead3', ho)
  h.num('hatTilt', '모자 기울기', -1, 1, 0, ho)
  h.num('hatDepth', '눌러쓰기', 0, 1, 0.4, ho)
  const e = section('acc', '귀 소품')
  e.choice('ear', '귀 소품 모양', [['none', '없음'], ['headset', '헤드셋'], ['catset', '고양이 헤드셋'], ['muff', '귀마개'], ['bud', '이어폰'], ['ball', '구슬'], ['ring', '링'], ['drop', '물방울'], ['heart', '하트'], ['star', '별'], ['moon', '달'], ['flower', '꽃']], 'none')
  e.color('earColor', '귀 소품 색', '#ece8e1', not('acc.ear', 'none'))
  const n = section('acc', '목 소품')
  n.choice('neck', '목 소품 모양', [['none', '없음'], ['tie', '넥타이'], ['bow', '나비넥타이'], ['ribbon', '긴 리본'], ['choker', '초커'], ['pearl', '진주'], ['heart', '하트 목걸이'], ['star', '별 목걸이'], ['chain', '체인'], ['scarf', '목도리'], ['bandana', '반다나'], ['bell', '방울'], ['medal', '메달']], 'none')
  n.color('neckColor', '목 소품 색', '#d9583b', not('acc.neck', 'none'))
  const r = section('acc', '머리 장식'), ro = not('acc.hair', 'none')
  r.choice('hair', '머리 장식 모양', [['none', '없음'], ['ribbon', '리본'], ['bigbow', '큰 리본'], ['pin', '실핀'], ['pearls', '진주 핀'], ['star', '별 핀'], ['heart', '하트 핀'], ['moon', '달 핀'], ['flower', '꽃'], ['band', '머리띠'], ['bandbow', '리본 머리띠'], ['catband', '고양이 머리띠'], ['bunnyband', '토끼 머리띠'], ['maid', '프릴 머리띠']], 'none')
  r.color('hairColor', '머리 장식 색', '#d9583b', not('acc.hair', 'none', 'maid'))
  r.num('hairSize', '머리 장식 크기', 0.6, 1.6, 1, ro)
  r.bool('hairSide', '반대쪽에 달기', false, is('acc.hair', 'ribbon', 'pin', 'pearls', 'star', 'heart', 'moon', 'flower', 'bandbow'))
  const f = section('acc', '입가 소품')
  f.choice('face', '입가 소품 모양', [['none', '없음'], ['mask', '마스크'], ['candy', '막대사탕'], ['bubble', '풍선껌'], ['rose', '꽃 한 송이'], ['leaf', '풀잎']], 'none')
  f.color('faceColor', '입가 소품 색', '#f0a3a8', not('acc.face', 'none'))
  const w = section('acc', '등 소품')
  w.choice('back', '등 소품 모양', [['none', '없음'], ['angel', '천사 날개'], ['bat', '박쥐 날개'], ['fairy', '요정 날개'], ['bow', '큰 리본'], ['cape', '망토'], ['bag', '가방'], ['tail', '꼬리']], 'none')
  w.color('backColor', '등 소품 색', '#fbf6ee', not('acc.back', 'none'))
  w.num('backSize', '등 소품 크기', 0.6, 1.4, 1, not('acc.back', 'none'))
  const y = section('acc', '어깨 친구')
  y.choice('buddy', '친구 모양', [['none', '없음'], ['chick', '병아리'], ['cat', '고양이'], ['ghost', '유령'], ['slime', '슬라임']], 'none')
  y.color('buddyColor', '친구 색', '#f7d35c', not('acc.buddy', 'none'))
  y.bool('buddySide', '반대쪽 어깨', false, not('acc.buddy', 'none'))
}
// ── 표정 성격 ────────────────────────────────────────
{
  const a = section('expr', '표정 크기')
  a.num('eyes', '눈 반응', 0.3, 2, 1.1)
  a.num('brows', '눈썹 반응', 0, 2.5, 1.3)
  a.num('mouth', '입 반응', 0.3, 2, 1.15)
  a.num('smile', '미소 반응', 0, 2, 1.2)
  const b = section('expr', '움직임')
  b.num('head', '고개 반응', 0.2, 1.6, 1)
  b.num('bounce', '출렁임', 0, 2, 1)
  b.num('mood', '기본 기분', -1, 1, 0.15)
}

export const PARAM_BY_KEY = new Map(PARAMS.map((p) => [p.key, p]))
export const num = (s: Spec, k: string) => s[k] as number
export const str = (s: Spec, k: string) => s[k] as string
export const bool = (s: Spec, k: string) => s[k] as boolean
export const defaultSpec = (): Spec => Object.fromEntries(PARAMS.map((p) => [p.key, p.def]))
