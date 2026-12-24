import type { Pose } from '../../tracking/pose'
import { num, str, type Spec } from '../params'
import type { Ctx } from './draw'

export function drawBrow(c: Ctx, s: Spec, p: Pose, side: 1 | -1) {
  const style = str(s, 'brows.style')
  if (style === 'none') return
  const gain = num(s, 'expr.brows'), L = side === 1
  const inner = p.browInner * gain, outer = (L ? p.browOuterL : p.browOuterR) * gain, down = (L ? p.browDownL : p.browDownR) * gain
  const len = 0.165 * num(s, 'brows.length') * (style === 'dot' ? 0.42 : 1)
  const th = 0.026 * num(s, 'brows.thickness') * (style === 'thick' ? 1.9 : style === 'dot' ? 1.7 : style === 'thin' ? 0.5 : 1)
  const y = num(s, 'eyes.y') + 0.31 * Math.max(0.8, num(s, 'eyes.size') * num(s, 'eyes.height')) + num(s, 'brows.y') + (inner + outer) * 0.045 - down * 0.05
  c.save()
  c.translate(side * (num(s, 'eyes.spacing') + 0.015), y); c.scale(side, 1)
  c.rotate(num(s, 'brows.angle') * 0.45 + (style === 'angry' ? 0.24 : style === 'sad' ? -0.26 : 0) + down * 0.34 - (inner - outer) * 0.28)
  const arch = style === 'arch' || style === 'thick' ? 0.05 : style === 'thin' ? 0.065 : style === 'sad' ? 0.035 : style === 'angry' ? 0.03 : 0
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
