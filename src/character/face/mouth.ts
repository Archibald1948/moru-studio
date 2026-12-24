import type { Pose } from '../../tracking/pose'
import { num, str, type Spec } from '../params'
import { clamp, lerp, oval, rgba, type Ctx } from './draw'

export function drawMouth(c: Ctx, s: Spec, p: Pose) {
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
  if (style === 'tint') {
    // 가운데만 물들고 가장자리로 갈수록 옅어진다.
    const y = isOpen ? (upMid + lowMid) / 2 : upMid, h = 0.06 + (isOpen ? (upMid - lowMid) / 2 : 0), g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, rgba(str(s, 'mouth.lip'), 0.85)); g.addColorStop(0.55, rgba(str(s, 'mouth.lip'), 0.5)); g.addColorStop(1, rgba(str(s, 'mouth.lip'), 0))
    c.save(); c.translate(0, y); c.scale(w * 0.95, h); c.fillStyle = g; oval(c, 0, 0, 1, 1); c.fill(); c.restore()
  }
  const lips = style === 'lips' || style === 'full'
  if (lips) {
    const lip = str(s, 'mouth.lip'), t = (style === 'full' ? 0.056 : 0.036) * (1 - p.press * 0.5)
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
  c.strokeStyle = color; c.lineWidth = lips ? 0.012 : 0.024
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
