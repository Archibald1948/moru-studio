import * as THREE from 'three'
import { FLOOR, around, box, floor, glow, group, mat, put, tint, wall, type StageSet } from './kit'

/** 화면에 띄우는 그림. 흰색으로 그려 두고 고른 색을 재질에서 곱한다. */
function graphic() {
  const cv = document.createElement('canvas'); cv.width = 660; cv.height = 420
  const c = cv.getContext('2d')!, g = c.createLinearGradient(0, 0, 660, 420)
  g.addColorStop(0, '#5f5f5f'); g.addColorStop(1, '#242424'); c.fillStyle = g; c.fillRect(0, 0, 660, 420)
  for (const [x, w, a] of [[60, 90, 0.16], [190, 34, 0.5], [260, 150, 0.1], [450, 20, 0.7], [500, 110, 0.14]]) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.moveTo(x + 120, 0); c.lineTo(x + 120 + w, 0); c.lineTo(x - 60 + w, 420); c.lineTo(x - 60, 420); c.fill() }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t
}
export function news(): StageSet {
  const back = mat('#ffffff', 0.8), panel = mat('#ffffff', 0.5), light = glow('#ffffff'), desk = mat('#ffffff', 0.35), screen = new THREE.MeshBasicMaterial({ map: graphic() })
  const root = group(wall(back, 11), floor(mat('#2b3238', 0.35)))
  // 세로 판과 빛줄기를 번갈아 세운 뒷벽
  for (let i = -7; i <= 7; i++) {
    const a = i * 0.24
    root.add(around(group(box(2.05, 8.5, 0.3, panel, 0, FLOOR + 4.25, 0)), a, 10.2), around(group(box(0.07, 8.5, 0.1, light, 0, FLOOR + 4.25, 0)), a + 0.12, 10))
  }
  for (const a of [-0.44, 0.44]) root.add(around(group(box(3.5, 2.3, 0.2, mat('#1b2024', 0.4), 0, 1.5, 0), put(new THREE.PlaneGeometry(3.3, 2.1), screen, 0, 1.5, 0.11)), a, 8.9))
  const top = new THREE.Shape(); top.absarc(0, 0, 3.3, Math.PI * 0.12, Math.PI * 0.88, false); top.absarc(0, 0, 1.05, Math.PI * 0.88, Math.PI * 0.12, true); top.closePath()
  const board = put(new THREE.ExtrudeGeometry(top, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 }), mat('#f0f2f2', 0.25), 0, -1.88, -0.1, true)
  board.rotation.x = Math.PI / 2
  const front = put(new THREE.CylinderGeometry(3.05, 2.85, 1.1, 72, 1, true, -Math.PI * 0.38, Math.PI * 0.76), Object.assign(desk, { side: THREE.DoubleSide }), 0, FLOOR + 0.5, -0.1)
  root.add(board, front)
  return { root, paint: (c) => { back.color.copy(tint(c, '#0b151c', 0.93)); panel.color.copy(tint(c, '#14242e', 0.84)); light.color.copy(tint(c, '#ffffff', 0.75)); screen.color.copy(tint(c, '#ffffff', 0.35)); desk.color.copy(tint(c, '#1c2f3b', 0.6)) } }
}
