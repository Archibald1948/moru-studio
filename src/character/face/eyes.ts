import type { Pose } from '../../tracking/pose'
import { bool, num, str, type Spec } from '../params'
import { clamp, heart, lerp, oval, petals, rgba, star, type Ctx } from './draw'

/** 눈 모양: 위아래 높이, 안쪽과 바깥쪽 꼬리 높이, 꼭짓점의 좌우 쏠림 */
const EYES: Record<string, { up: number; low: number; inner: number; outer: number; peak: number; full: number }> = {
  round: { up: 0.2, low: 0.17, inner: -0.02, outer: 0, peak: 0, full: 0.94 },
  almond: { up: 0.15, low: 0.105, inner: -0.03, outer: 0.03, peak: 0.02, full: 0.62 },
  droopy: { up: 0.17, low: 0.14, inner: 0.03, outer: -0.055, peak: -0.02, full: 0.78 },
  cat: { up: 0.17, low: 0.115, inner: -0.045, outer: 0.075, peak: 0.03, full: 0.66 },
  sleepy: { up: 0.085, low: 0.165, inner: 0.03, outer: 0.025, peak: 0, full: 0.86 },
  big: { up: 0.225, low: 0.175, inner: -0.03, outer: 0.02, peak: 0.01, full: 1 },
  fox: { up: 0.135, low: 0.085, inner: -0.06, outer: 0.085, peak: 0.035, full: 0.56 },
  button: { up: 0.17, low: 0.17, inner: 0, outer: 0, peak: 0, full: 1 },
}

export function drawEye(c: Ctx, s: Spec, p: Pose, side: 1 | -1) {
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
    case 'flower': petals(c, ix, iy, pr * 1.15); break
    case 'cross': c.beginPath(); c.roundRect(ix - pr * 0.28, iy - pr, pr * 0.56, pr * 2, pr * 0.2); c.roundRect(ix - pr, iy - pr * 0.28, pr * 2, pr * 0.56, pr * 0.2); break
    case 'ring': c.beginPath(); c.arc(ix, iy, pr, 0, Math.PI * 2); c.arc(ix, iy, pr * 0.55, 0, Math.PI * 2, true); break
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
  if (kind === 'liner' || kind === 'doll') {
    // 눈꼬리에서 바깥 위로 뻗는 아이라인
    const x = w * 0.9, y = outer + lineW * 0.4, l = len * (kind === 'liner' ? 1.7 : 0.9), d = closed ? 0.25 : 1
    c.fillStyle = color; c.beginPath(); c.moveTo(x - w * 0.3, y + (closed ? 0 : up * 0.3)); c.quadraticCurveTo(x + l * 0.3, y + l * 0.1 * d, x + l, y + l * 0.55 * d)
    c.quadraticCurveTo(x + l * 0.4, y - l * 0.12, x - w * 0.02, y - lineW * 0.9); c.closePath(); c.fill()
    if (kind === 'liner') return
    // 아래 속눈썹
    if (!closed) for (const t of [0.45, 0.68, 0.88]) hair(w * t, -up * 0.72 * Math.sqrt(1 - t * t) - 0.012, lerp(-1.4, -0.75, t), len * 0.42, 0.012)
  }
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
  const k = kind === 'big' ? 0.4 : 0.26, sx = x + d * rx * 0.36, sy = y + ry * 0.4
  if (kind === 'star') star(c, sx, sy, rx * 0.42)
  else if (kind === 'heart') heart(c, sx, sy - rx * 0.05, rx * 0.32)
  else oval(c, sx, sy, rx * k, ry * k)
  c.fill()
  if (kind !== 'one') { c.fillStyle = 'rgba(255,255,255,.8)'; oval(c, x - d * rx * 0.36, y - ry * 0.42, rx * 0.12, ry * 0.12); c.fill() }
}
