import { num, str, type Spec } from '../params'
import { drop, heart, moon, oval, petals, rgba, star, type Ctx } from './draw'

export function drawSkin(c: Ctx, s: Spec) {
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

export function drawMark(c: Ctx, s: Spec) {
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
  if (kind === 'moon') { moon(c, x, y, 0.065); c.fill(); return }
  if (kind === 'flower') { petals(c, x, y, 0.085); c.fill(); c.fillStyle = '#fff6df'; oval(c, x, y, 0.026, 0.026); c.fill(); return }
  if (kind === 'drop') { drop(c, x, y, 0.045); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; oval(c, x - 0.014, y - 0.012, 0.011, 0.016, 0.4); c.fill(); return }
  if (kind === 'star') { star(c, x, y, 0.07); c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = 0.018; c.fill(); c.stroke() } else { heart(c, x, y, 0.055); c.fill() }
}
