import type { Pose } from '../../tracking/pose'
import { num, str, type Spec } from '../params'
import { oval, rgba, type Ctx } from './draw'

/** 수염. 입보다 먼저 그려서 입술과 이가 위에 온다. */
export function drawBeard(c: Ctx, s: Spec, p: Pose) {
  const kind = str(s, 'makeup.beard')
  if (kind === 'none') return
  const col = str(s, 'makeup.beardColor'), my = num(s, 'mouth.y'), w = 0.165 * num(s, 'mouth.width'), jaw = p.jaw * num(s, 'expr.mouth') * 0.3
  c.save(); c.translate(p.mouthX * 0.05, my); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'
  if (kind === 'whisker') {
    c.lineWidth = 0.014
    for (const d of [-1, 1]) for (const i of [-1, 0, 1]) { c.beginPath(); c.moveTo(d * 0.36, 0.13 + i * 0.05); c.quadraticCurveTo(d * 0.5, 0.14 + i * 0.075, d * 0.64, 0.12 + i * 0.12); c.stroke() }
  }
  if (kind === 'stubble') {
    // 턱을 따라 고르게 박힌 짧은 점. 자리는 늘 같아서 떨리지 않는다.
    c.fillStyle = rgba(col, 0.5)
    for (let i = 0; i < 150; i++) {
      const a = i * 2.39996, r = Math.sqrt(i / 150), x = Math.cos(a) * r * 0.5, y = -0.06 + Math.sin(a) * r * 0.27
      if (Math.abs(x) < w * 1.25 && y > -0.07 - jaw && y < 0.05) continue
      oval(c, x, y - (y < 0 ? jaw * 0.5 : 0), 0.0065, 0.0085); c.fill()
    }
  }
  const stache = (reach: number, drop: number) => {
    for (const d of [-1, 1]) {
      c.beginPath(); c.moveTo(0, 0.105); c.bezierCurveTo(d * reach * 0.3, 0.17, d * reach * 0.7, 0.12, d * reach, drop)
      c.bezierCurveTo(d * reach * 0.65, 0.045, d * reach * 0.3, 0.03, 0, 0.052); c.closePath(); c.fill()
    }
  }
  if (kind === 'mustache') stache(w * 1.25, 0.03)
  if (kind === 'curl') {
    stache(w * 1.35, 0.075); c.lineWidth = 0.022
    for (const d of [-1, 1]) { const x = d * w * 1.3; c.beginPath(); c.moveTo(x, 0.076); c.bezierCurveTo(x + d * 0.07, 0.06, x + d * 0.11, 0.13, x + d * 0.055, 0.145); c.stroke() }
  }
  const low = -0.13 - jaw
  if (kind === 'goatee') { c.beginPath(); c.moveTo(-0.085, low + 0.03); c.quadraticCurveTo(0, low + 0.055, 0.085, low + 0.03); c.quadraticCurveTo(0.07, low - 0.14, 0, low - 0.17); c.quadraticCurveTo(-0.07, low - 0.14, -0.085, low + 0.03); c.fill() }
  if (kind === 'full') {
    c.beginPath(); c.moveTo(-0.78, 0.36); c.bezierCurveTo(-0.62, 0.14, -0.42, 0.06, -w * 1.5, 0.12); c.quadraticCurveTo(0, 0.2, w * 1.5, 0.12); c.bezierCurveTo(0.42, 0.06, 0.62, 0.14, 0.78, 0.36)
    c.bezierCurveTo(0.74, -0.12, 0.42, -0.4 - jaw * 0.3, 0, -0.41 - jaw * 0.3); c.bezierCurveTo(-0.42, -0.4 - jaw * 0.3, -0.74, -0.12, -0.78, 0.36); c.closePath(); c.fill()
    // 입 둘레는 비워 두어야 표정이 보인다.
    c.fillStyle = str(s, 'head.skin'); oval(c, 0, -0.01 - jaw * 0.5, w * 1.3, 0.062 + jaw * 0.55); c.fill()
  }
  c.restore()
}
