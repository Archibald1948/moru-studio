import * as THREE from 'three'
import { cloth, hairMaterial, patternTexture, vinyl } from './materials'
import { bool, num, str, type Spec } from './params'
import { headShape, polar, shellGeometry, smooth, solveFront, surfaceNormal, surfacePoint, tube, type HeadShape } from './surface'

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const rad = THREE.MathUtils.degToRad
const lerp = THREE.MathUtils.lerp

/** 부위 하나. deps로 시작하는 항목이 바뀔 때만 다시 만든다. */
export interface Part { id: string; deps: string[]; mount: 'head' | 'body'; build: (s: Spec) => THREE.Object3D | null }

function mesh(g: THREE.BufferGeometry, m: THREE.Material, cast = true) {
  const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o
}
function group(...c: (THREE.Object3D | null | undefined)[]) { const g = new THREE.Group(); for (const o of c) if (o) g.add(o); return g }
/** 흔들리는 부품. userData.sway 값만큼 고개 움직임을 뒤따라간다. */
function swaying(o: THREE.Object3D, amount: number) { o.userData.sway = amount; o.userData.rest = o.rotation.clone(); return o }
function on(h: HeadShape, az: number, phi: number, lift = 0) {
  const d = polar(az, phi), n = surfaceNormal(h, d.x, d.y, d.z)
  return { p: surfacePoint(h, d.x, d.y, d.z).addScaledVector(n, lift), n }
}

// ── 머리카락 ─────────────────────────────────────────
const THICK = 0.13
const hairLift = (s: Spec) => {
  const st = str(s, 'hair.style')
  return st === 'none' ? 0 : st === 'buzz' ? 0.035 : THICK * num(s, 'hair.volume')
}
/** 모자 끝선. 이마 쪽은 눈을 가리지 않게 얕고 뒤통수 쪽은 깊다. */
const hatEdge = (s: Spec) => (az: number) => rad(lerp(56, 74, num(s, 'acc.hatDepth')) + 9 * (1 - Math.cos(az)))

function hairEdge(s: Spec) {
  const bangs = str(s, 'hair.bangs'), bl = num(s, 'hair.bangsLength'), buzz = str(s, 'hair.style') === 'buzz' || str(s, 'hair.style') === 'spiky'
  const clump = str(s, 'hair.style') === 'smooth' ? num(s, 'hair.clump') : 0
  const side = lerp(74, buzz ? 100 : 172, num(s, 'hair.side')), back = lerp(96, buzz ? 118 : 205, num(s, 'hair.back'))
  const len = lerp(50, 82, bl)
  return (az: number) => {
    const deg = (az * 180) / Math.PI, a = Math.abs(deg)
    let front = 42
    if (bangs === 'full') front = len + 2 * Math.cos(az * 9)
    if (bangs === 'side') front = lerp(len + 5, 44, smooth(-34, 40, deg)) + smooth(38, 58, a) * 6
    if (bangs === 'center') front = 40 + (len - 30) * smooth(1, 42, a)
    if (bangs === 'choppy') front = len + 7 * Math.abs(((deg / 17 + 40) % 1) * 2 - 1) - 5
    const s1 = smooth(48, 66, a), s2 = smooth(92, 125, a)
    let e = lerp(lerp(front, side, s1), back, s2)
    e += clump * 5 * Math.abs(Math.sin(az * 9 + 0.6)) * (0.4 + 0.6 * s1)
    return rad(e)
  }
}

function buildHair(s: Spec) {
  const style = str(s, 'hair.style')
  if (style === 'none') return null
  const h = headShape(s), edge = hairEdge(s), lift = hairLift(s), clump = num(s, 'hair.clump')
  const { mat, paint } = hairMaterial(str(s, 'hair.color'), style === 'smooth' || style === 'curly' ? str(s, 'hair.tip') : str(s, 'hair.color'), num(s, 'hair.gloss'))
  const hat = !['none', 'crown'].includes(str(s, 'acc.hat')), limit = hatEdge(s)
  const cover = (phi: number, az: number) => hat && phi < limit(az) + 0.03
  const thick = (az: number, t: number) => {
    const phi = edge(az) * t
    let k = lift * (style === 'curly' ? 0.6 : style === 'spiky' ? 0.45 : 1)
    if (style === 'smooth') k *= 1 - clump * 0.34 * (0.5 + 0.5 * Math.cos(az * 18 + 1.2)) * smooth(0.12, 0.55, t)
    return cover(phi, az) ? Math.min(k, 0.05) : k
  }
  const g = group(mesh(paint(shellGeometry(h, { edge, thick, hang: rad(104), az: 216 })), mat))

  if (style === 'curly' || style === 'spiky') {
    const curly = style === 'curly', count = curly ? 250 : 120
    const spots: { p: THREE.Vector3; n: THREE.Vector3; t: number }[] = []
    for (let i = 0; i < count; i++) {
      // 황금각 나선: 뭉치거나 줄지어 보이지 않게 고르게 퍼뜨린다.
      const y = 1 - (i / (count - 1)) * 1.62, phi = Math.acos(y), az = ((i * 2.399963) % (Math.PI * 2)) - Math.PI
      if (phi > edge(az) - 0.03 || cover(phi, az)) continue
      const { p, n } = on(h, az, Math.min(phi, rad(104)), lift * 0.35)
      if (phi > rad(104)) p.y -= phi - rad(104)
      spots.push({ p, n, t: phi / edge(az) })
    }
    const vol = num(s, 'hair.volume')
    let geo: THREE.BufferGeometry
    if (curly) geo = new THREE.IcosahedronGeometry(0.125, 3)
    else {
      geo = new THREE.LatheGeometry([[0.0, 0.62], [0.018, 0.6], [0.075, 0.38], [0.125, 0.15], [0.13, 0], [0, -0.06]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 14)
    }
    const im = new THREE.InstancedMesh(geo, vinyl('#ffffff', num(s, 'hair.gloss')), spots.length)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), dir = V(0, 0, 0), sc = V(1, 1, 1)
    const c1 = new THREE.Color(str(s, 'hair.color')), c2 = new THREE.Color(curly ? str(s, 'hair.tip') : str(s, 'hair.color')), c = new THREE.Color()
    spots.forEach(({ p, n, t }, i) => {
      const j = ((i * 7919) % 97) / 97
      if (curly) { q.identity(); sc.setScalar((0.75 + j * 0.5) * Math.sqrt(vol)) }
      else {
        dir.copy(n).add(V(0, 0.35, -0.12)).normalize(); q.setFromUnitVectors(up, dir)
        const k = 0.75 + j * 0.45; sc.set(1.05, k * vol * lerp(1, 0.55, t), 1.05)
      }
      im.setMatrixAt(i, m.compose(p, q, sc))
      im.setColorAt(i, c.copy(c1).lerp(c2, smooth(0.4, 1, t) * 0.9 + j * 0.1))
    })
    im.castShadow = im.receiveShadow = true
    g.add(im)
  }
  return g
}

function buildHairExtra(s: Spec) {
  const kind = str(s, 'hair.extra')
  if (kind === 'none') return null
  const h = headShape(s), k = num(s, 'hair.extraSize'), lift = hairLift(s)
  const { mat, paint } = hairMaterial(str(s, 'hair.color'), str(s, 'hair.tip'), num(s, 'hair.gloss'))
  const tie = () => mesh(new THREE.TorusGeometry(0.1 * k, 0.04, 12, 28), vinyl(str(s, 'hair.tie'), 0.3))
  if (kind === 'ahoge') {
    const { p } = on(h, 0.1, rad(4), lift * 0.7)
    const o = mesh(paint(tube([V(0, -0.05, 0), V(0.05, 0.2 * k, 0.02), V(0.2 * k, 0.33 * k, 0.05), V(0.33 * k, 0.24 * k, 0.08)], (t) => 0.042 * Math.sin(Math.PI * Math.min(1, 0.35 + t * 0.65)) + 0.002)), mat)
    const g = group(o); g.position.copy(p); return swaying(g, 1.4)
  }
  const tail = (dir: number) => {
    const g = group()
    const pts = [V(0, 0, 0), V(dir * 0.24 * k, 0.05 * k, -0.06), V(dir * 0.4 * k, -0.3 * k, -0.06), V(dir * 0.36 * k, -0.72 * k, 0), V(dir * 0.46 * k, -1.0 * k, 0.03)]
    g.add(mesh(paint(tube(pts, (t) => k * (0.075 + 0.15 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)) ** 0.8) * (t > 0.93 ? Math.max(0.03, (1 - t) / 0.07) : 1), 48, 20)), mat))
    const r = tie(); r.rotation.y = Math.PI / 2; r.position.set(dir * 0.05, 0.01, 0); g.add(r)
    return g
  }
  const g = group()
  if (kind === 'pony') {
    const { p } = on(h, Math.PI, rad(52), lift)
    const t = tail(1); t.rotation.y = Math.PI / 2; const o = group(t); o.position.copy(p); g.add(swaying(o, 1))
  } else if (kind === 'twin') for (const d of [-1, 1]) {
    const { p } = on(h, d * rad(104), rad(62), lift)
    const o = tail(d); o.position.copy(p); g.add(swaying(o, 1))
  } else for (const d of kind === 'bun' ? [0] : [-1, 1]) {
    const { p, n } = on(h, d ? d * rad(82) : Math.PI, rad(d ? 34 : 14), lift)
    const o = group(), b = mesh(new THREE.SphereGeometry(0.27 * k * (d ? 0.88 : 1), 36, 24), vinyl(str(s, 'hair.color'), num(s, 'hair.gloss')))
    b.position.y = 0.17 * k; b.scale.y = 0.9
    const r = tie(); r.scale.setScalar(1.35); r.rotation.x = Math.PI / 2
    o.add(b, r); o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), n); g.add(swaying(o, 0.35))
  }
  return g
}

// ── 귀 ────────────────────────────────────────────
/** 긴 옆머리가 사람 귀를 덮는지. 덮이면 머리카락을 뚫고 나오지 않게 귀를 만들지 않는다. */
export const earsCovered = (s: Spec) => ['smooth', 'curly'].includes(str(s, 'hair.style')) && hairEdge(s)(Math.PI / 2) > rad(100)
function buildEars(s: Spec) {
  const kind = str(s, 'ears.style')
  if (kind === 'none') return null
  const h = headShape(s), k = num(s, 'ears.size'), gloss = num(s, 'head.gloss')
  const col = bool(s, 'ears.own') ? str(s, 'ears.color') : str(s, 'head.skin')
  const mat = vinyl(col, gloss), inner = vinyl(str(s, 'ears.inner'), gloss)
  const g = group(), spread = num(s, 'ears.spread')
  if (kind === 'human' && earsCovered(s)) return null
  for (const d of [-1, 1]) {
    if (kind === 'human') {
      const { p } = on(h, d * rad(92), rad(96), 0)
      const o = group(), e = mesh(new THREE.SphereGeometry(0.17, 28, 20), mat); e.scale.set(0.62, 1.15, 0.82)
      const i = mesh(new THREE.SphereGeometry(0.105, 24, 16), inner, false); i.scale.set(0.5, 1.1, 0.75); i.position.set(d * 0.065, 0, 0.055)
      o.add(e, i); o.position.copy(p); o.rotation.y = d * -0.35; o.scale.setScalar(k); g.add(o); continue
    }
    const az = d * rad(kind === 'bunny' ? 78 : 84), phi = rad(kind === 'bunny' ? lerp(10, 30, spread) : kind === 'horn' ? lerp(16, 40, spread) : lerp(26, 50, spread))
    const { p, n } = on(h, az, phi, kind === 'horn' ? hairLift(s) * 0.5 : hairLift(s) * 0.35)
    const o = group()
    if (kind === 'bear') {
      const e = mesh(new THREE.SphereGeometry(0.27, 36, 26), mat); e.scale.z = 0.55; e.position.y = 0.12
      const i = mesh(new THREE.SphereGeometry(0.17, 30, 20), inner, false); i.scale.z = 0.4; i.position.set(0, 0.13, 0.105); o.add(e, i)
    } else if (kind === 'cat') {
      const prof = (r: number, t: number) => new THREE.LatheGeometry([[0, t], [0.022, t - 0.012], [0.05, t - 0.06], [r * 0.62, t * 0.5], [r * 0.96, 0.06], [r, -0.06], [r * 0.9, -0.16]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 40)
      const e = mesh(prof(0.29, 0.5), mat); e.scale.z = 0.5
      const i = mesh(prof(0.19, 0.35), inner, false); i.scale.z = 0.4; i.position.set(0, 0.02, 0.075); o.add(e, i)
    } else if (kind === 'bunny') {
      const e = mesh(new THREE.SphereGeometry(0.2, 36, 30), mat); e.scale.set(0.95, 2.5, 0.55); e.position.y = 0.4
      const i = mesh(new THREE.SphereGeometry(0.125, 30, 24), inner, false); i.scale.set(0.85, 2.7, 0.4); i.position.set(0, 0.42, 0.075); o.add(e, i)
    } else o.add(mesh(tube([V(0, -0.08, 0), V(d * 0.05, 0.12, 0), V(d * 0.08, 0.3, 0.03), V(d * 0.02, 0.44, 0.07)], (t) => 0.105 * (1 - t) ** 0.75 + 0.012, 28, 18), mat))
    o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), n.clone().lerp(V(0, 1, 0), 0.35).normalize()); o.scale.setScalar(k)
    const wrap = group(o); g.add(kind === 'bunny' ? swaying(wrap, 0.16) : wrap)
  }
  return g
}

function buildNose(s: Spec) {
  const kind = str(s, 'mouth.nose')
  if (kind === 'none' || kind === 'dash') return null
  const h = headShape(s), k = num(s, 'mouth.noseSize'), { point, normal } = solveFront(h, 0, num(s, 'mouth.noseY'))
  const mat = vinyl(str(s, 'mouth.noseColor'), kind === 'animal' ? 0.8 : num(s, 'head.gloss'))
  const o = mesh(new THREE.SphereGeometry(0.062, 28, 20), mat)
  if (kind === 'button') o.scale.set(k, k * 0.88, k * 0.8)
  if (kind === 'wide') o.scale.set(k * 1.65, k * 1.12, k)
  if (kind === 'animal') {
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (1 + (pos.getY(i) / 0.062) * 0.42))
    o.geometry.computeVertexNormals(); o.scale.set(k * 1.35, k * 0.88, k * 0.75)
  }
  o.position.copy(point).addScaledVector(normal, 0.012 * k)
  return o
}

// ── 몸과 옷 ─────────────────────────────────────────
const PROFILE = [[0.36, 0.1], [0.38, 0], [0.5, -0.09], [0.68, -0.19], [0.8, -0.34], [0.86, -0.6], [0.88, -1.0], [0.92, -1.5], [0.95, -2.1]]
function buildBody(s: Spec) {
  const style = str(s, 'outfit.style'), bare = style === 'none', w = num(s, 'outfit.shoulder')
  const color = bare ? str(s, 'head.skin') : str(s, 'outfit.color'), trim = str(s, 'outfit.trim'), pat = str(s, 'outfit.pattern')
  const mat = bare ? vinyl(color, num(s, 'head.gloss')) : cloth(pat === 'none' ? color : '#ffffff', pat === 'none' ? {} : { map: patternTexture(pat, color, trim, num(s, 'outfit.patternScale')) })
  const armMat = bare ? mat : cloth(color), trimMat = cloth(trim), g = group()
  const spline = new THREE.SplineCurve(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)).reverse())
  const torso = mesh(new THREE.LatheGeometry(spline.getSpacedPoints(54), 72), mat); torso.scale.set(w, 1, 0.74); torso.rotation.y = Math.PI; g.add(torso)
  for (const d of [-1, 1]) g.add(mesh(tube([V(d * 0.34 * w, -0.36, 0), V(d * 0.74 * w, -0.4, 0.01), V(d * 0.98 * w, -0.62, 0.03), V(d * 1.05 * w, -0.95, 0.06), V(d * 1.02 * w, -1.5, 0.16), V(d * 0.96 * w, -2.1, 0.26)], (t) => 0.2 + 0.03 * Math.sin(t * 3), 36, 22), armMat))
  const neck = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.8, 36), vinyl(str(s, 'head.skin'), num(s, 'head.gloss'))); neck.position.y = 0.3; neck.scale.z = 0.86; g.add(neck)
  const ring = (r: number, t: number, y: number, m: THREE.Material, tilt = 0) => {
    const o = mesh(new THREE.TorusGeometry(r, t, 18, 64), m); o.rotation.x = Math.PI / 2 + tilt; o.scale.set(1, 0.84, 1); o.position.y = y; return o
  }
  if (style === 'crew') g.add(ring(0.42, 0.055, 0.0, trimMat, 0.06))
  if (style === 'turtle') { const c = mesh(new THREE.CylinderGeometry(0.4, 0.43, 0.2, 48), trimMat); c.scale.z = 0.86; c.position.y = 0.06; g.add(c, ring(0.4, 0.06, 0.16, trimMat), ring(0.42, 0.05, -0.03, trimMat)) }
  if (style === 'hoodie') {
    // 목 뒤에서 두툼하고 앞으로 올수록 얇아지는 후드
    const pts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, b = (1 - Math.cos(a)) / 2; return V(Math.sin(a) * (0.5 + b * 0.12) * Math.sqrt(w), -0.06 + b * 0.14, Math.cos(a) * 0.42 - b * 0.14) })
    g.add(mesh(tube(pts, (t) => 0.1 + 0.14 * ((1 - Math.cos(t * Math.PI * 2)) / 2), 96, 22, true), armMat))
    for (const d of [-1, 1]) {
      g.add(mesh(tube([V(d * 0.15, -0.09, 0.5), V(d * 0.17, -0.3, 0.63), V(d * 0.16, -0.62, 0.66)], () => 0.018, 20, 10), trimMat))
      const tip = mesh(new THREE.CapsuleGeometry(0.026, 0.06, 6, 12), trimMat); tip.position.set(d * 0.16, -0.66, 0.66); g.add(tip)
    }
  }
  if (style === 'shirt') {
    for (const d of [-1, 1]) {
      const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.lineTo(d * 0.36, 0.1); sh.lineTo(d * 0.44, -0.1); sh.quadraticCurveTo(d * 0.3, -0.24, d * 0.17, -0.31); sh.closePath()
      const c = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), trimMat)
      c.position.set(d * 0.02, 0.0, 0.42); c.rotation.set(-0.42, d * 0.42, 0); g.add(c)
    }
    g.add(ring(0.4, 0.06, 0.03, trimMat))
    for (let i = 0; i < 4; i++) { const b = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 20), vinyl(trim, 0.6)); b.rotation.x = Math.PI / 2 - 0.1; const y = -0.5 - i * 0.24; b.position.set(0, y, 0.74 * (0.855 + (-y - 0.6) * 0.05) + 0.006); g.add(b) }
  }
  return g
}

function buildNeckwear(s: Spec) {
  const kind = str(s, 'acc.neck')
  if (kind === 'none') return null
  const m = cloth(str(s, 'acc.neckColor')), g = group()
  const y = str(s, 'outfit.style') === 'hoodie' ? -0.12 : -0.04, z = str(s, 'outfit.style') === 'hoodie' ? 0.6 : 0.5
  if (kind === 'bow') {
    for (const d of [-1, 1]) { const o = mesh(new THREE.SphereGeometry(0.15, 28, 20), m); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * lerp(0.45, 1.15, (p.getX(i) * d) / 0.3 + 0.5)); o.geometry.computeVertexNormals(); o.scale.z = 0.5; o.position.set(d * 0.15, y - 0.06, z); g.add(o) }
    const k = mesh(new THREE.SphereGeometry(0.06, 20, 16), m); k.scale.set(0.9, 1.1, 0.9); k.position.set(0, y - 0.06, z + 0.03); g.add(k)
  } else if (kind === 'scarf') {
    for (const [r, yy, t] of [[0.54, 0.0, 0.15], [0.5, 0.15, 0.13]]) { const o = mesh(new THREE.TorusGeometry(r, t, 20, 64), m); o.rotation.x = Math.PI / 2; o.scale.y = 0.86; o.position.y = yy; g.add(o) }
    const t = mesh(new THREE.CapsuleGeometry(0.12, 0.5, 10, 20), m); t.scale.z = 0.5; t.position.set(0.26, -0.36, 0.66); t.rotation.set(-0.12, 0.2, 0.08); g.add(t)
  } else {
    const o = mesh(new THREE.TorusGeometry(0.43, 0.035, 14, 64), m); o.rotation.x = Math.PI / 2 + 0.12; o.scale.y = 0.95; o.position.y = y + 0.05; g.add(o)
    const b = mesh(new THREE.SphereGeometry(0.095, 28, 20), new THREE.MeshPhysicalMaterial({ color: '#e8b64c', metalness: 0.75, roughness: 0.3 })); b.position.set(0, y - 0.1, z); g.add(b)
    const sl = mesh(new THREE.BoxGeometry(0.1, 0.014, 0.05), vinyl('#4a3415'), false); sl.position.set(0, y - 0.13, z + 0.07); g.add(sl)
  }
  return g
}

// ── 소품 ───────────────────────────────────────────
function buildGlasses(s: Spec) {
  const kind = str(s, 'acc.glasses')
  if (kind === 'none') return null
  const h = headShape(s), k = num(s, 'acc.glassesSize'), x = num(s, 'eyes.spacing'), y = num(s, 'eyes.y') - 0.01
  const r = Math.min(0.27 * k, x * 0.86), mat = vinyl(str(s, 'acc.glassesColor'), 0.75), g = group()
  const lens = new THREE.MeshPhysicalMaterial({ color: str(s, 'acc.lens'), transparent: true, opacity: Math.max(0.04, num(s, 'acc.lensAlpha')), roughness: 0.06, clearcoat: 1, depthWrite: false, envMapIntensity: 1.3 })
  const outline = (d: number) => Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a)
    if (kind === 'square') { const q = Math.pow(Math.abs(c) ** 5 + Math.abs(n) ** 5, -1 / 5); return V(c * q * r * 1.04, n * q * r * 0.8, 0) }
    if (kind === 'cat') { const o = c * d; return V(c * r * 1.08, n * r * 0.8 + Math.max(0, n) * Math.max(0, o) * r * 0.62, 0) }
    if (kind === 'heart') return V(r * 1.12 * n ** 3, (r * 1.12 * (13 * c - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 16 + r * 0.1, 0)
    return V(c * r, n * r, 0)
  })
  const at: THREE.Vector3[] = []
  for (const d of [-1, 1]) {
    const { point, normal } = solveFront(h, d * x, y), o = group(), pts = outline(d)
    o.add(mesh(tube(pts, () => 0.022, 96, 12, true), mat), mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)))), lens, false))
    // 얼굴 곡면에 파묻히지 않도록 렌즈 바깥쪽 끝까지 여유를 둔다.
    o.position.copy(point).add(V(0, 0, 0.085)); o.rotation.y = Math.atan2(normal.x, normal.z) * 0.75
    g.add(o); at.push(o.position.clone())
    const hinge = V(d * r * 1.02, r * 0.18, 0).applyEuler(o.rotation).add(o.position), ear = on(h, d * rad(96), rad(86), 0.03).p
    g.add(mesh(tube([hinge, V(lerp(hinge.x, ear.x, 0.6) + d * 0.09, hinge.y, lerp(hinge.z, ear.z, 0.45)), ear], () => 0.018, 24, 10), mat))
  }
  const half = x - r * 0.92, mz = solveFront(h, 0, y).point.z + 0.1
  g.add(mesh(tube([V(-half, y + r * 0.14, at[0].z + 0.02), V(0, y + r * 0.26, Math.max(mz, at[0].z + 0.04)), V(half, y + r * 0.14, at[1].z + 0.02)], () => 0.02, 20, 10), mat))
  return g
}

function buildHat(s: Spec) {
  const kind = str(s, 'acc.hat')
  if (kind === 'none') return null
  const h = headShape(s), edge = hatEdge(s), m = cloth(str(s, 'acc.hatColor')), t = cloth(str(s, 'acc.hatTrim')), g = group()
  const lift = 0.12
  // 정수리가 납작해 보이지 않게 위쪽을 띄운다.
  const dome = (extra = 0, mat: THREE.Material = m) => mesh(shellGeometry(h, { edge, thick: (_, k) => lift + extra * Math.cos(k * Math.PI * 0.5), az: 128 }), mat)
  const band = (a: number, b: number, th: number, mat: THREE.Material) => mesh(shellGeometry(h, { start: (az) => edge(az) - a, edge: (az) => edge(az) + b, thick: () => th, az: 144, rows: 20 }), mat)
  if (kind === 'beanie') {
    g.add(dome(0.2), mesh(shellGeometry(h, { start: (az) => edge(az) - 0.26, edge: (az) => edge(az) + 0.04, thick: (az) => 0.2 + 0.014 * Math.cos(az * 44), az: 440, rows: 20 }), m))
    const p = mesh(new THREE.IcosahedronGeometry(0.17, 4), t), a = on(h, 0, 0.001, lift + 0.3).p
    const pos = p.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const k = 1 + 0.07 * Math.sin(pos.getX(i) * 90) * Math.sin(pos.getY(i) * 90) * Math.sin(pos.getZ(i) * 90); pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k) }
    p.geometry.computeVertexNormals(); p.position.copy(a); g.add(swaying(group(p), 0.05))
  }
  if (kind === 'cap' || kind === 'bucket') {
    g.add(dome(kind === 'bucket' ? 0.24 : 0.16), band(0.12, 0.01, 0.15, t))
    const cap = kind === 'cap', A = 72, R = 10, P: number[] = [], I: number[] = []
    for (const top of [1, 0]) for (let a = 0; a <= A; a++) {
      const f = a / A, az = cap ? lerp(-1.05, 1.05, f) : f * Math.PI * 2, reach = cap ? 0.12 + 0.52 * Math.max(0, Math.cos((f - 0.5) * Math.PI)) ** 0.6 : 0.34
      const { p, n } = on(h, az, edge(az) - 0.03, 0.09), out = V(n.x, 0, n.z).normalize()
      for (let r = 0; r <= R; r++) {
        const u = r / R, q = p.clone().addScaledVector(out, u * reach)
        q.y += cap ? -0.1 * u * u - 0.09 * Math.abs(Math.sin(az)) ** 2 * u : -0.3 * u ** 1.15
        q.y += (top ? 0.016 : -0.016) * Math.sqrt(Math.max(0, 1 - u ** 6)); P.push(q.x, q.y, q.z)
      }
    }
    const row = R + 1, side = (A + 1) * row
    for (let a = 0; a < A; a++) for (let r = 0; r < R; r++) { const i = a * row + r, j = i + row; I.push(i, i + 1, j + 1, i, j + 1, j, side + i, side + j + 1, side + i + 1, side + i, side + j, side + j + 1) }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals()
    g.add(mesh(b, cap ? t : m))
    if (cap) { const n = mesh(new THREE.SphereGeometry(0.04, 18, 12), t); n.scale.y = 0.6; n.position.copy(on(h, 0, 0.001, lift + 0.17).p); g.add(n) }
  }
  if (kind === 'crown') {
    const gold = new THREE.MeshPhysicalMaterial({ color: str(s, 'acc.hatColor'), metalness: 0.55, roughness: 0.32, clearcoat: 0.4, side: THREE.DoubleSide }), N = 160, P: number[] = [], I: number[] = []
    const base = surfacePoint(h, 0, 1, 0).y + hairLift(s) * (str(s, 'hair.style') === 'spiky' ? 2.6 : 1) - 0.2, r0 = 0.44 * Math.min(h.w, h.d)
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, tip = Math.abs(((i / N) * 6 % 1) * 2 - 1), y = 0.24 + 0.24 * tip ** 1.4; P.push(Math.cos(a) * r0, base, Math.sin(a) * r0, Math.cos(a) * r0 * (1 + y * 0.45), base + y, Math.sin(a) * r0 * (1 + y * 0.45)); if (i < N) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2) } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); g.add(mesh(b, gold))
    const rim = mesh(new THREE.TorusGeometry(r0 * 1.01, 0.035, 14, 80), gold); rim.rotation.x = Math.PI / 2; rim.position.y = base + 0.03; g.add(rim)
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, o = mesh(new THREE.SphereGeometry(0.045, 18, 14), vinyl(str(s, 'acc.hatTrim'), 0.9)); o.position.set(Math.cos(a) * r0 * 1.22, base + 0.5, Math.sin(a) * r0 * 1.22); g.add(o) }
  }
  g.rotation.z = num(s, 'acc.hatTilt') * -0.26
  return g
}

function buildEarwear(s: Spec) {
  const kind = str(s, 'acc.ear')
  if (kind === 'none') return null
  const h = headShape(s), g = group(), color = str(s, 'acc.earColor')
  if (kind === 'headset') {
    const m = vinyl(color, 0.55), pad = vinyl('#2d2c2e', 0.2), lift = Math.max(hairLift(s), ['none', 'crown'].includes(str(s, 'acc.hat')) ? 0 : 0.3) + 0.07
    const pts = Array.from({ length: 15 }, (_, i) => { const a = lerp(-86, 86, i / 14); return on(h, a < 0 ? -Math.PI / 2 : Math.PI / 2, Math.max(0.001, rad(Math.abs(a))), lift).p })
    g.add(mesh(tube(pts, () => 0.05, 72, 16), m))
    for (const d of [-1, 1]) {
      const { p } = on(h, d * Math.PI / 2, rad(95), Math.max(0.09, hairLift(s) * (num(s, 'hair.side') > 0.25 ? 1 : 0.4)) + 0.06), o = group()
      const cup = mesh(new THREE.CapsuleGeometry(0.2, 0.05, 14, 36), m); cup.rotation.z = Math.PI / 2; cup.scale.y = 0.55; cup.position.x = d * 0.06
      const cu = mesh(new THREE.TorusGeometry(0.17, 0.07, 18, 40), pad); cu.rotation.y = Math.PI / 2
      o.add(cup, cu); o.position.copy(p); g.add(o)
    }
    return g
  }
  const metal = new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.25, clearcoat: 0.6 })
  for (const d of [-1, 1]) {
    const { p } = on(h, d * rad(86), rad(108), 0.08), o = group()
    if (kind === 'ball') { const b = mesh(new THREE.SphereGeometry(0.07, 24, 18), metal); b.position.y = -0.09; o.add(b) }
    else { const r = mesh(new THREE.TorusGeometry(0.11, 0.02, 14, 40), metal); r.position.y = -0.13; r.rotation.y = 0.5 * d; o.add(r) }
    o.position.copy(p); g.add(swaying(o, 0.8))
  }
  return g
}

export const PARTS: Part[] = [
  { id: 'hair', deps: ['head.', 'hair.', 'acc.hat', 'acc.hatDepth'], mount: 'head', build: buildHair },
  { id: 'hairExtra', deps: ['head.', 'hair.'], mount: 'head', build: buildHairExtra },
  { id: 'ears', deps: ['head.', 'ears.', 'hair.'], mount: 'head', build: buildEars },
  { id: 'nose', deps: ['head.', 'mouth.nose'], mount: 'head', build: buildNose },
  { id: 'glasses', deps: ['head.', 'acc.glasses', 'acc.lens', 'eyes.spacing', 'eyes.y'], mount: 'head', build: buildGlasses },
  { id: 'hat', deps: ['head.', 'acc.hat', 'hair.style', 'hair.volume'], mount: 'head', build: buildHat },
  { id: 'earwear', deps: ['head.', 'acc.ear', 'acc.hat', 'hair.style', 'hair.volume', 'hair.side'], mount: 'head', build: buildEarwear },
  { id: 'body', deps: ['head.skin', 'head.gloss', 'outfit.'], mount: 'body', build: buildBody },
  { id: 'neck', deps: ['acc.neck', 'outfit.style'], mount: 'body', build: buildNeckwear },
]
