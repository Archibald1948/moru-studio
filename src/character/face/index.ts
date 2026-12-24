import type { Pose } from '../../tracking/pose'
import { num, str, type Spec } from '../params'
import { FACE_SPAN } from '../surface'
import { drawArt } from './art'
import { drawBeard } from './beard'
import { drawBrow } from './brows'
import { drawEye } from './eyes'
import { drawMark, drawSkin } from './makeup'
import { drawMouth } from './mouth'

/** 매 프레임 얼굴 전체를 피부색 위에 다시 그린다. 캔버스는 불투명해서 머리 재질과 이음새가 생기지 않는다. */
export function paintFace(canvas: HTMLCanvasElement, s: Spec, p: Pose) {
  const c = canvas.getContext('2d', { alpha: false })!
  const px = canvas.width / (2 * FACE_SPAN)
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.fillStyle = str(s, 'head.skin'); c.fillRect(0, 0, canvas.width, canvas.height)
  c.setTransform(px, 0, 0, -px, canvas.width / 2, canvas.height / 2)
  if (str(s, 'head.pattern') === 'half') { c.fillStyle = str(s, 'head.patternColor'); c.fillRect(0, -2, 2, 4) }
  drawSkin(c, s)
  drawArt(c, s, false)
  if (str(s, 'mouth.nose') === 'dash') {
    c.strokeStyle = str(s, 'mouth.noseColor'); c.lineWidth = 0.02 * num(s, 'mouth.noseSize'); c.lineCap = 'round'
    const y = num(s, 'mouth.noseY'), k = num(s, 'mouth.noseSize')
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 0.035 * k, y + 0.012 * k); c.lineTo(d * 0.045 * k, y - 0.018 * k); c.stroke() }
  }
  drawBeard(c, s, p)
  drawMouth(c, s, p)
  drawMark(c, s)
  drawEye(c, s, p, 1); drawEye(c, s, p, -1)
  drawBrow(c, s, p, 1); drawBrow(c, s, p, -1)
  drawArt(c, s, true)
}
