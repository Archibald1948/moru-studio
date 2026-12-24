import * as THREE from 'three'
import { paneAt, panes, sanitizeCut, withOrbit, wrapAngle, type Cut, type Orbit, type Pane, type View } from './shots'
import { placeCamera } from './scene'

const still = (): Orbit => ({ yaw: 0, pitch: 0, zoom: 1 })

/** 카메라 여러 대의 각도와 화면 나누기. 마우스로 끈 화면의 카메라만 돌아간다. */
export class CameraRig {
  private camera = new THREE.PerspectiveCamera()
  private orbits = [still(), still(), still(), still()]
  private views: View[] = []
  private list: Pane[] = panes(1, false)

  constructor(private canvas: HTMLCanvasElement, signal: AbortSignal) { this.bindPointer(signal) }

  reset(i?: number) { if (i === undefined) this.orbits = this.orbits.map(still); else this.orbits[i] = still() }
  /** 프리셋에 마우스로 돌린 만큼을 더한 지금 각도 */
  current(i: number, cut: Cut): Cut {
    const o = this.orbits[i]
    return sanitizeCut({ framing: cut.framing, yaw: wrapAngle(cut.yaw + o.yaw), pitch: cut.pitch + o.pitch, zoom: cut.zoom * o.zoom }, cut)
  }

  render(r: THREE.WebGLRenderer, scene: THREE.Scene, goals: View[], width: number, height: number, ease: number) {
    this.list = panes(goals.length as 1 | 2 | 4, height > width)
    r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true // 그림자는 화면 수와 상관없이 한 번만 만든다.
    r.setScissorTest(goals.length > 1)
    goals.forEach((goal, i) => {
      const g = withOrbit(goal, this.orbits[i]), v = (this.views[i] ??= { ...g })
      for (const k of Object.keys(g) as (keyof View)[]) v[k] += (g[k] - v[k]) * ease
      const p = this.list[i], w = p.w * width, h = p.h * height, x = p.x * width, y = height - p.y * height - h
      r.setViewport(x, y, w, h); r.setScissor(x, y, w, h)
      placeCamera(this.camera, v, w / h); r.render(scene, this.camera)
    })
  }

  private bindPointer(signal: AbortSignal) {
    const o = { signal }, c = this.canvas
    const at = (e: MouseEvent) => { const b = c.getBoundingClientRect(); return paneAt(this.list, (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height) }
    let id = -1, x = 0, y = 0, pane = 0
    c.addEventListener('pointerdown', (e) => { if (id !== -1) return; id = e.pointerId; x = e.clientX; y = e.clientY; pane = at(e); c.setPointerCapture(id) }, o)
    c.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return
      const b = this.orbits[pane]
      b.yaw -= (e.clientX - x) * 0.008; b.pitch = THREE.MathUtils.clamp(b.pitch + (e.clientY - y) * 0.005, -0.5, 1)
      x = e.clientX; y = e.clientY
    }, o)
    const end = (e: PointerEvent) => { if (e.pointerId === id) id = -1 }
    c.addEventListener('pointerup', end, o); c.addEventListener('pointercancel', end, o)
    c.addEventListener('dblclick', (e) => this.reset(at(e)), o)
    c.addEventListener('wheel', (e) => { e.preventDefault(); const b = this.orbits[at(e)]; b.zoom = THREE.MathUtils.clamp(b.zoom * Math.exp(e.deltaY * 0.0012), 0.45, 1.8) }, { ...o, passive: false })
  }
}
