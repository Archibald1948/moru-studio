import type { Pose } from '../tracking/pose'
import { FACE_SPAN } from './surface'
import { bool, num, str, type Spec } from './params'

type Ctx = CanvasRenderingContext2D
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const rgba = (hex: string, a: number) =>
  `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`

function star(c: Ctx, x: number, y: number, r: number) {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.5 : r
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  c.closePath()
}
function heart(c: Ctx, x: number, y: number, r: number) {
  c.beginPath()
  c.moveTo(x, y - r)
  c.bezierCurveTo(x - r * 1.7, y + r * 0.1, x - r * 0.75, y + r * 1.35, x, y + r * 0.45)
  c.bezierCurveTo(x + r * 0.75, y + r * 1.35, x + r * 1.7, y + r * 0.1, x, y - r)
}
const oval = (c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) => {
  c.beginPath(); c.ellipse(x, y, Math.max(0.0001, rx), Math.max(0.0001, ry), rot, 0, Math.PI * 2)
}

/** 눈 모양: 위아래 높이, 안쪽과 바깥쪽 꼬리 높이, 꼭짓점의 좌우 쏠림 */
const EYES: Record<string, { up: number; low: number; inner: number; outer: number; peak: number; full: number }> = {
  round: { up: 0.2, low: 0.17, inner: -0.02, outer: 0, peak: 0, full: 0.94 },
  almond: { up: 0.15, low: 0.105, inner: -0.03, outer: 0.03, peak: 0.02, full: 0.62 },
  droopy: { up: 0.17, low: 0.14, inner: 0.03, outer: -0.055, peak: -0.02, full: 0.78 },
  cat: { up: 0.17, low: 0.115, inner: -0.045, outer: 0.075, peak: 0.03, full: 0.66 },
  sleepy: { up: 0.085, low: 0.165, inner: 0.03, outer: 0.025, peak: 0, full: 0.86 },
  button: { up: 0.17, low: 0.17, inner: 0, outer: 0, peak: 0, full: 1 },
}

function drawEye(c: Ctx, s: Spec, p: Pose, side: 1 | -1) {
  const style = str(s, 'eyes.style'), shape = EYES[style]
  const size = num(s, 'eyes.size'), gain = num(s, 'expr.eyes')
  const L = side === 1
  const blink = clamp((L ? p.blinkL : p.blinkR) * gain * 1.08)
  const wide = (L ? p.wideL : p.wideR) * gain
  const squint = clamp((L ? p.squintL : p.squintR) * gain)
  const smile = clamp((L ? p.smileL : p.smileR) * num(s, 'expr.smile'))
  const w = 0.175 * size * num(s, 'eyes.width')
  const hk = size * num(s, 'eyes.height')
  const line = str(s, 'eyes.line')

  c.save()
  // side를 곱해 +x가 항상 바깥쪽이 되게 하면 양쪽 눈을 같은 코드로 그릴 수 있다.
  c.translate(side * num(s, 'eyes.spacing'), num(s, 'eyes.y'))
  c.scale(side, 1)
  c.rotate(num(s, 'eyes.tilt') * 0.35)

  const iris = bool(s, 'eyes.odd') && !L ? str(s, 'eyes.irisB') : str(s, 'eyes.iris')
  const gx = clamp(p.gazeX, -1, 1) * side, gy = clamp(p.gazeY, -1, 1)

  if (style === 'button') {
    const open = clamp(1 - blink - squint * 0.18 + wide * 0.18, 0, 1.25)
    const ry = shape.up * hk
    if (open > 0.16) {
      const ox = gx * 0.03, oy = gy * 0.025
      c.fillStyle = iris
      oval(c, ox, oy, w * 0.82, ry * open); c.fill()
      drawShine(c, s, ox, oy, w * 0.8, ry * open, side)
    } else closedLine(c, w * 0.85, smile, squint, iris, 0.036 * size)
    c.restore(); return
  }

  const lid = clamp(blink + squint * 0.12)
  const inner = shape.inner * size, outer = shape.outer * size
  const closedY = -shape.low * hk * 0.35
  const up = lerp(shape.up * hk * (1 + wide * 0.24), closedY, lid)
  const low = lerp(-shape.low * hk * (1 - squint * 0.42), closedY, blink)
  const open = up - low
  const peak = shape.peak * size
  const topPath = (first: boolean, dy = 0) => {
    if (first) c.moveTo(-w, inner + dy)
    c.bezierCurveTo(-w * 0.86 + peak, up * 1.3 + dy, w * 0.72 + peak, up * 1.3 + dy, w, outer + dy)
  }

  const shadow = num(s, 'makeup.shadow')
  if (shadow > 0) {
    const g = c.createRadialGradient(0, up * 0.7, w * 0.3, 0, up * 0.7, w * 1.5)
    g.addColorStop(0, rgba(str(s, 'makeup.shadowColor'), shadow * 0.75)); g.addColorStop(1, rgba(str(s, 'makeup.shadowColor'), 0))
    c.fillStyle = g; oval(c, 0, up * 0.7, w * 1.5, w * 1.05); c.fill()
  }

  const lineW = lerp(0.014, 0.05, num(s, 'eyes.lineWidth')) * Math.sqrt(size)
  if (open < 0.035 * size) {
    closedLine(c, w, smile, squint, line, Math.max(lineW, 0.026))
    if (str(s, 'eyes.lash') !== 'none') lashes(c, s, w, -0.01, outer, size, true, lineW, line)
    c.restore(); return
  }

  c.save()
  c.beginPath(); topPath(true)
  c.bezierCurveTo(w * 0.8, low * 1.3, -w * 0.8, low * 1.3, -w, inner)
  c.closePath(); c.clip()
  c.fillStyle = str(s, 'eyes.white'); c.fillRect(-1, -1, 2, 2)

  const ir = Math.min(w * 0.93, shape.full * 0.18 * size) * num(s, 'eyes.irisSize')
  const ix = gx * (w - ir * 0.62) * 0.95, iy = (shape.up - shape.low) * hk * 0.45 + gy * 0.07 * size
  const iryk = Math.min(1.12, Math.max(1, num(s, 'eyes.height')))
  c.fillStyle = iris; oval(c, ix, iy, ir, ir * iryk); c.fill()
  const g = c.createLinearGradient(0, iy + ir, 0, iy - ir)
  g.addColorStop(0, 'rgba(20,8,8,.5)'); g.addColorStop(0.5, 'rgba(20,8,8,0)'); g.addColorStop(1, 'rgba(255,240,215,.4)')
  c.fillStyle = g; c.fill()
  c.strokeStyle = rgba(line, 0.55); c.lineWidth = ir * 0.09; oval(c, ix, iy, ir * 0.96, ir * 0.96 * iryk); c.stroke()

  c.fillStyle = 'rgb(28,16,16)'
  const pr = ir * num(s, 'eyes.pupilSize')
  switch (str(s, 'eyes.pupil')) {
    case 'slit': oval(c, ix, iy, pr * 0.34, Math.min(ir * 0.92, pr * 1.6)); break
    case 'star': star(c, ix, iy, pr * 1.25); break
    case 'heart': heart(c, ix, iy - pr * 0.1, pr * 0.85); break
    default: oval(c, ix, iy, pr, pr * iryk)
  }
  c.fill()
  // 윗눈꺼풀이 눈동자에 드리우는 그림자
  c.strokeStyle = 'rgba(50,20,20,.2)'; c.lineWidth = 0.085 * size
  c.beginPath(); topPath(true); c.stroke()
  drawShine(c, s, ix, iy, ir, ir * iryk, side)
  c.restore()

  c.strokeStyle = line; c.lineCap = 'round'; c.lineJoin = 'round'
  // 가운데가 굵고 끝이 가는 선이 되도록 두 곡선 사이를 채운다.
  c.fillStyle = line
  c.beginPath(); topPath(true, -lineW * 0.15)
  c.lineTo(w + lineW * 0.35, outer + lineW * 0.3)
  c.bezierCurveTo(w * 0.72 + peak, up * 1.3 + lineW * 1.35, -w * 0.86 + peak, up * 1.3 + lineW * 1.2, -w, inner)
  c.closePath(); c.fill(); c.lineWidth = lineW * 0.32; c.stroke()

  const fold = num(s, 'eyes.fold')
  if (fold > 0.02) {
    c.strokeStyle = rgba(line, 0.2 + fold * 0.35); c.lineWidth = 0.011 * size
    const dy = lineW + 0.022 + fold * 0.03
    c.beginPath(); c.moveTo(-w * 0.72, inner + dy + up * 0.42)
    c.bezierCurveTo(-w * 0.45, up * 1.12 + dy, w * 0.55, up * 1.12 + dy, w * 0.98, outer + dy * 0.9 + 0.01); c.stroke()
  }
  if (str(s, 'eyes.lash') !== 'none') lashes(c, s, w, up, outer, size, false, lineW, line)
  c.restore()
}

function closedLine(c: Ctx, w: number, smile: number, squint: number, color: string, lw: number) {
  // 웃으며 감으면 위로 휘고, 그냥 감으면 아래로 휜다.
  const bend = lerp(-0.075, 0.115, clamp(smile * 0.7 + squint * 0.55))
  c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'
  c.beginPath(); c.moveTo(-w, -bend * 0.55); c.quadraticCurveTo(0, bend * 1.5, w, -bend * 0.55); c.stroke()
}

function lashes(c: Ctx, s: Spec, w: number, up: number, outer: number, size: number, closed: boolean, lineW: number, color: string) {
  const len = 0.085 * num(s, 'eyes.lashLength') * size
  const kind = str(s, 'eyes.lash')
  c.strokeStyle = color; c.lineCap = 'round'
  const hair = (x: number, y: number, a: number, l: number, lw = 0.017) => {
    const dir = closed ? -1 : 1
    c.lineWidth = lw * Math.sqrt(size)
    c.beginPath(); c.moveTo(x, y)
    c.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.35 * dir, x + Math.cos(a) * l, y + Math.sin(a) * l * dir); c.stroke()
  }
  if (kind === 'wing') { hair(w * 0.98, outer + lineW * 0.3, 0.5, len * 1.15, 0.026); return }
  const count = kind === 'three' ? 3 : 6
  for (let i = 0; i < count; i++) {
    const t = lerp(kind === 'three' ? 0.72 : 0.3, 1, i / (count - 1))
    // 윗눈꺼풀 베지어 곡선 위의 점
    const u = 1 - t
    const x = -w * u ** 3 + 3 * -w * 0.86 * u * u * t + 3 * w * 0.72 * u * t * t + w * t ** 3
    const y = closed ? -0.03 * Math.sin(t * Math.PI) : 3 * up * 1.3 * u * u * t + 3 * up * 1.3 * u * t * t + outer * t ** 3
    hair(x, y + lineW * 0.5, lerp(1.75, 0.42, t), len * lerp(0.65, 1.1, t))
  }
}

function drawShine(c: Ctx, s: Spec, x: number, y: number, rx: number, ry: number, side: number) {
  const kind = str(s, 'eyes.shine')
  if (kind === 'none') return
  // 빛은 양쪽 눈 모두 화면의 같은 방향에서 온다.
  const d = -side
  c.fillStyle = 'rgba(255,255,255,.96)'
  const k = kind === 'big' ? 0.4 : 0.26
  oval(c, x + d * rx * 0.36, y + ry * 0.4, rx * k, ry * k); c.fill()
  if (kind !== 'one') { c.fillStyle = 'rgba(255,255,255,.8)'; oval(c, x - d * rx * 0.36, y - ry * 0.42, rx * 0.12, ry * 0.12); c.fill() }
}

function drawBrow(c: Ctx, s: Spec, p: Pose, side: 1 | -1) {
  const style = str(s, 'brows.style')
  if (style === 'none') return
  const gain = num(s, 'expr.brows'), L = side === 1
  const inner = p.browInner * gain, outer = (L ? p.browOuterL : p.browOuterR) * gain, down = (L ? p.browDownL : p.browDownR) * gain
  const len = 0.165 * num(s, 'brows.length') * (style === 'dot' ? 0.42 : 1)
  const th = 0.026 * num(s, 'brows.thickness') * (style === 'thick' ? 1.9 : style === 'dot' ? 1.7 : 1)
  const y = num(s, 'eyes.y') + 0.31 * Math.max(0.8, num(s, 'eyes.size') * num(s, 'eyes.height')) + num(s, 'brows.y') + (inner + outer) * 0.045 - down * 0.05
  c.save()
  c.translate(side * (num(s, 'eyes.spacing') + 0.015), y); c.scale(side, 1)
  c.rotate(num(s, 'brows.angle') * 0.45 + (style === 'angry' ? 0.24 : 0) + down * 0.34 - (inner - outer) * 0.28)
  const arch = style === 'arch' || style === 'thick' ? 0.05 : style === 'angry' ? 0.03 : 0
  const bend = arch + (inner + outer) * 0.018
  c.fillStyle = str(s, 'brows.color'); c.strokeStyle = c.fillStyle; c.lineJoin = 'round'; c.lineWidth = th * 0.8
  const tip = style === 'dot' || style === 'flat' ? 0.8 : 0.22
  c.beginPath(); c.moveTo(-len, -th * 0.6)
  c.quadraticCurveTo(0, bend * 2 - th * 0.6, len, -th * 0.6 * tip)
  c.lineTo(len, th * 0.6 * tip)
  c.quadraticCurveTo(0, bend * 2 + th * 0.8, -len, th * 0.6)
  c.closePath(); c.fill(); c.stroke()
  c.restore()
}

function drawMouth(c: Ctx, s: Spec, p: Pose) {
  const style = str(s, 'mouth.style'), gain = num(s, 'expr.mouth'), sg = num(s, 'expr.smile')
  const open = clamp(p.jaw * gain * 1.35 - p.press * 0.1, 0, 1.15)
  const round = clamp(p.pucker * 0.9 + p.funnel * 0.75)
  const mood = num(s, 'mouth.curve') * 0.38 + num(s, 'expr.mood') * 0.3
  const sl = p.smileL * sg + mood - p.frown * gain, sr = p.smileR * sg + mood - p.frown * gain
  const w = 0.165 * num(s, 'mouth.width') * (1 + clamp((p.smileL + p.smileR) * 0.5 * sg) * 0.42 + p.stretch * 0.25) * (1 - round * 0.55)
  const cx = p.mouthX * 0.09 * gain, y0 = num(s, 'mouth.y')
  const lift = 0.072
  const lx = -w, rx = w, ly = sr * lift, ry = sl * lift // 캔버스의 왼쪽은 캐릭터의 오른쪽
  const avg = (sl + sr) / 2
  const upMid = -avg * lift * 0.62 + open * 0.04 + round * 0.03
  const lowMid = upMid - open * (0.31 + round * 0.04)
  const color = str(s, 'mouth.line')

  c.save(); c.translate(cx, y0); c.lineCap = 'round'; c.lineJoin = 'round'
  const k = lerp(0.5, 0.72, round)
  const upper = (first: boolean) => {
    if (first) c.moveTo(lx, ly)
    if (style === 'cat') {
      const m = upMid + 0.028
      c.bezierCurveTo(lx * 0.8, ly - 0.085, lx * 0.2, m - 0.085, 0, m)
      c.bezierCurveTo(rx * 0.2, m - 0.085, rx * 0.8, ry - 0.085, rx, ry)
    } else c.bezierCurveTo(lx * k, upMid * 1.33 - ly * 0.33, rx * k, upMid * 1.33 - ry * 0.33, rx, ry)
  }
  const lower = () => c.bezierCurveTo(rx * lerp(0.86, 1, round), lowMid * 1.33 - ry * 0.33, lx * lerp(0.86, 1, round), lowMid * 1.33 - ly * 0.33, lx, ly)

  const isOpen = open > 0.05
  if (style === 'lips') {
    const lip = str(s, 'mouth.lip'), t = 0.036 * (1 - p.press * 0.5)
    c.fillStyle = lip
    c.beginPath(); c.moveTo(lx * 1.04, ly)
    c.bezierCurveTo(lx * 0.5, upMid + t * 1.9 + ly * 0.2, lx * 0.22, upMid + t * 2, 0, upMid + t * 1.05)
    c.bezierCurveTo(rx * 0.22, upMid + t * 2, rx * 0.5, upMid + t * 1.9 + ry * 0.2, rx * 1.04, ry)
    c.bezierCurveTo(rx * 0.8, (isOpen ? lowMid : upMid) * 1.33 - t * 2.4, lx * 0.8, (isOpen ? lowMid : upMid) * 1.33 - t * 2.4, lx * 1.04, ly)
    c.fill()
    c.fillStyle = 'rgba(255,255,255,.22)'; oval(c, w * 0.12, (isOpen ? lowMid : upMid) - t * 0.95, w * 0.28, t * 0.24); c.fill()
  }
  if (isOpen) {
    c.save(); c.beginPath(); upper(true); lower(); c.closePath(); c.clip()
    c.fillStyle = str(s, 'mouth.inside'); c.fillRect(-1, -1, 2, 2)
    const h = upMid - lowMid
    c.fillStyle = str(s, 'mouth.tongue'); oval(c, 0, lowMid - h * 0.02, w * 0.66, h * 0.42); c.fill()
    c.fillStyle = 'rgba(90,20,30,.18)'; oval(c, 0, lowMid + h * 0.12, w * 0.05, h * 0.2); c.fill()
    const teeth = str(s, 'mouth.teeth'), top = Math.max(ly, ry, upMid)
    c.fillStyle = '#fffaf1'
    if (teeth === 'upper' || teeth === 'both') {
      // 윗입술 곡선을 그대로 내려 어떤 표정에서도 이가 같은 폭으로 보이게 한다.
      c.save(); c.translate(0, -Math.min(h * 0.24, 0.07)); c.beginPath(); upper(true); c.lineTo(w, top + 0.3); c.lineTo(-w, top + 0.3); c.fill(); c.restore()
    }
    if (teeth === 'both') { c.beginPath(); c.moveTo(-w, lowMid - 0.1); c.lineTo(-w, lowMid + h * 0.3); c.quadraticCurveTo(0, lowMid + h * 0.1, w, lowMid + h * 0.3); c.lineTo(w, lowMid - 0.1); c.fill() }
    if (teeth === 'buck') for (const d of [-1, 1]) {
      const tw = w * 0.23; c.beginPath(); c.roundRect(d < 0 ? -tw - 0.004 : 0.004, upMid - Math.min(h * 0.5, 0.1), tw, 0.24, 0.018); c.fill()
    }
    c.restore()
    if (teeth === 'fang') fangs(c, w, upMid, ly, ry, Math.min(h * 0.5, 0.075))
  }
  c.strokeStyle = color; c.lineWidth = style === 'lips' ? 0.012 : 0.024
  c.beginPath(); upper(true)
  if (isOpen) { lower(); c.closePath() }
  c.stroke()
  if (!isOpen && str(s, 'mouth.teeth') === 'fang') fangs(c, w, upMid, ly, ry, 0.045)
  if (style === 'cat') { c.beginPath(); c.moveTo(0, upMid + 0.028); c.lineTo(0, Math.max(upMid + 0.05, num(s, 'mouth.noseY') - y0 - 0.06)); c.stroke() }
  // 웃을 때 입꼬리에 생기는 작은 주름
  c.lineWidth = 0.017
  for (const [x, y, v, d] of [[lx, ly, p.smileR * sg, -1], [rx, ry, p.smileL * sg, 1]] as const) if (v > 0.35) {
    c.globalAlpha = clamp((v - 0.35) * 1.6)
    c.beginPath(); c.moveTo(x + d * 0.012, y + 0.028); c.quadraticCurveTo(x + d * 0.032, y, x + d * 0.012, y - 0.026); c.stroke()
  }
  c.restore()
}
function fangs(c: Ctx, w: number, upMid: number, ly: number, ry: number, len: number) {
  c.fillStyle = '#fffaf1'
  for (const [d, cy] of [[-1, ly], [1, ry]] as const) {
    const x = d * w * 0.5, y = upMid * 0.75 + cy * 0.25
    c.beginPath(); c.moveTo(x - 0.024, y); c.lineTo(x + 0.024, y); c.quadraticCurveTo(x + 0.012, y - len * 0.6, x, y - len); c.quadraticCurveTo(x - 0.012, y - len * 0.6, x - 0.024, y); c.fill()
  }
}

function drawSkin(c: Ctx, s: Spec) {
  const color = str(s, 'head.patternColor'), x = num(s, 'eyes.spacing'), y = num(s, 'eyes.y')
  c.fillStyle = color
  switch (str(s, 'head.pattern')) {
    case 'muzzle': oval(c, 0, num(s, 'mouth.y') + 0.05, 0.42, 0.29); c.fill(); break
    case 'patch': for (const d of [-1, 1]) { oval(c, d * x * 1.04, y - 0.02, 0.27 * num(s, 'eyes.size'), 0.3 * num(s, 'eyes.size'), d * 0.45); c.fill() } break
    case 'half': break // 머리 전체에 걸치는 무늬라 재질에서 처리한다.
  }
  const blush = str(s, 'makeup.blush')
  if (blush !== 'none') {
    const col = str(s, 'makeup.blushColor'), a = num(s, 'makeup.blushAlpha'), r = 0.13 * num(s, 'makeup.blushSize'), by = num(s, 'makeup.blushY')
    for (const d of [-1, 1]) {
      const bx = d * (x + 0.17)
      if (blush === 'soft') {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.5)
        g.addColorStop(0, rgba(col, a)); g.addColorStop(0.5, rgba(col, a * 0.55)); g.addColorStop(1, rgba(col, 0))
        c.save(); c.translate(bx, by); c.scale(1.15, 0.85); c.fillStyle = g; oval(c, 0, 0, r * 1.5, r * 1.5); c.fill(); c.restore()
      } else if (blush === 'dot') { c.fillStyle = rgba(col, a); oval(c, bx, by, r * 0.9, r * 0.68); c.fill() }
      else if (blush === 'heart') { c.fillStyle = rgba(col, a); heart(c, bx, by, r * 0.62); c.fill() }
      else {
        c.strokeStyle = rgba(col, Math.min(1, a + 0.2)); c.lineWidth = 0.018; c.lineCap = 'round'
        for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(bx + i * r * 0.5 - 0.02, by - r * 0.38); c.lineTo(bx + i * r * 0.5 + 0.02, by + r * 0.38); c.stroke() }
      }
    }
  }
  const fr = num(s, 'makeup.freckles')
  if (fr > 0.02) {
    c.fillStyle = `rgba(120,62,36,${0.3 + fr * 0.35})`
    const spots = [[0.2, 0], [0.29, 0.045], [0.31, -0.045], [0.4, 0.01], [0.24, -0.075], [0.47, 0.055], [0.12, 0.05], [0.38, -0.085], [0.5, -0.03]]
    const n = Math.ceil(fr * spots.length)
    for (const d of [-1, 1]) spots.slice(0, n).forEach(([fx, fy], i) => {
      oval(c, d * (fx + (d > 0 ? 0.012 : 0)), num(s, 'makeup.blushY') + 0.03 + fy + (d > 0 && i % 2 ? 0.012 : 0), 0.0105 + (i % 3) * 0.0025, 0.0105 + (i % 2) * 0.002); c.fill()
    })
  }
}

function drawMark(c: Ctx, s: Spec) {
  const kind = str(s, 'makeup.mark')
  if (kind === 'none') return
  const x = num(s, 'makeup.markX'), y = num(s, 'makeup.markY'), col = str(s, 'makeup.markColor')
  if (kind === 'mole') { c.fillStyle = 'rgba(62,30,24,.85)'; oval(c, x, y, 0.016, 0.016); c.fill(); return }
  if (kind === 'band') {
    c.save(); c.translate(x, y); c.rotate(-0.38)
    c.fillStyle = col; c.beginPath(); c.roundRect(-0.125, -0.042, 0.25, 0.084, 0.042); c.fill()
    c.strokeStyle = 'rgba(80,40,20,.22)'; c.lineWidth = 0.007; c.stroke()
    c.fillStyle = 'rgba(120,70,40,.16)'; c.beginPath(); c.roundRect(-0.045, -0.042, 0.09, 0.084, 0.008); c.fill()
    c.restore(); return
  }
  c.fillStyle = col
  if (kind === 'star') { star(c, x, y, 0.07); c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = 0.018; c.fill(); c.stroke() } else { heart(c, x, y, 0.055); c.fill() }
}

/** 매 프레임 얼굴 전체를 피부색 위에 다시 그린다. 캔버스는 불투명해서 머리 재질과 이음새가 생기지 않는다. */
export function paintFace(canvas: HTMLCanvasElement, s: Spec, p: Pose) {
  const c = canvas.getContext('2d', { alpha: false })!
  const px = canvas.width / (2 * FACE_SPAN)
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = str(s, 'head.skin'); c.fillRect(0, 0, canvas.width, canvas.height)
  c.setTransform(px, 0, 0, -px, canvas.width / 2, canvas.height / 2)
  if (str(s, 'head.pattern') === 'half') { c.fillStyle = str(s, 'head.patternColor'); c.fillRect(0, -2, 2, 4) }
  drawSkin(c, s)
  if (str(s, 'mouth.nose') === 'dash') {
    c.strokeStyle = str(s, 'mouth.noseColor'); c.lineWidth = 0.02 * num(s, 'mouth.noseSize'); c.lineCap = 'round'
    const y = num(s, 'mouth.noseY'), k = num(s, 'mouth.noseSize')
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 0.035 * k, y + 0.012 * k); c.lineTo(d * 0.045 * k, y - 0.018 * k); c.stroke() }
  }
  drawMouth(c, s, p)
  drawMark(c, s)
  drawEye(c, s, p, 1); drawEye(c, s, p, -1)
  drawBrow(c, s, p, 1); drawBrow(c, s, p, -1)
}
