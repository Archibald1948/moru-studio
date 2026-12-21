import * as THREE from 'three'
import { Character } from '../character/character'
import { useStore } from '../store'
import { Idle } from '../tracking/idle'
import { EXPRESSIONS, neutralPose, type Pose } from '../tracking/pose'
import { averageCalibration, Smoother, toPose, type Calibration, type RawFrame } from '../tracking/signals'
import { CameraError, Webcam } from '../tracking/webcam'
import { FOCUS, FRAMES, Lighting, makeRenderer, placeCamera, type View } from './scene'

const CALIBRATION_FRAMES = 40
const HEAD_KEYS = new Set<keyof Pose>(['yaw', 'pitch', 'roll', 'x', 'y', 'z', 'gazeX', 'gazeY'])

/** 화면 한 장을 그리는 모든 과정: 표정 읽기 → 부드럽게 → 캐릭터 → 카메라 → 렌더 */
export class Engine {
  private renderer: THREE.WebGLRenderer; private light: Lighting; private character: Character
  private camera = new THREE.PerspectiveCamera()
  private view: View = { ...FRAMES.bust }
  private orbit = { yaw: 0, pitch: 0, zoom: 1 }
  private raf = 0; private last = 0; private dead = false
  private idle = new Idle(); private smoother = new Smoother()
  private cam: Webcam | null = null
  private cal: Calibration | null = null; private samples: RawFrame[] | null = null
  private tracked: Pose | null = null; private seenAt = 0
  private calm = matchMedia('(prefers-reduced-motion: reduce)')
  private resize: ResizeObserver; private unsub: () => void
  private abort = new AbortController()

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = makeRenderer(canvas, true)
    this.light = new Lighting(this.renderer, 1024)
    const s = useStore.getState()
    this.character = new Character(s.spec); this.light.scene.add(this.character.root)
    this.light.apply(s.stage.light, s.stage.power, s.stage.angle)
    this.unsub = useStore.subscribe((n, p) => {
      if (n.spec !== p.spec) this.character.setSpec(n.spec)
      if (n.stage !== p.stage) this.light.apply(n.stage.light, n.stage.power, n.stage.angle)
      if (n.tab !== p.tab || n.ghost !== p.ghost || n.stage.framing !== p.stage.framing) this.resetView()
    })
    this.resize = new ResizeObserver(() => this.fit()); this.resize.observe(canvas.parentElement!)
    this.fit(); this.bindPointer()
    this.view = this.goal()
    this.raf = requestAnimationFrame(this.frame)
  }

  private fit() {
    const b = this.canvas.parentElement!.getBoundingClientRect()
    if (!b.width || !b.height) return
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio)); this.renderer.setSize(b.width, b.height)
    this.camera.aspect = b.width / b.height
  }

  resetView() { this.orbit = { yaw: 0, pitch: 0, zoom: 1 } }
  private goal(): View {
    const { tab, ghost, stage } = useStore.getState()
    const v = !ghost && tab in FOCUS && tab !== 'expr' ? FOCUS[tab as keyof typeof FOCUS] : FRAMES[stage.framing]
    return { y: v.y, h: v.h * this.orbit.zoom, w: v.w * this.orbit.zoom, yaw: v.yaw + this.orbit.yaw, pitch: v.pitch + this.orbit.pitch }
  }

  private bindPointer() {
    const o = { signal: this.abort.signal }, c = this.canvas
    let id = -1, x = 0, y = 0
    c.addEventListener('pointerdown', (e) => { if (id !== -1) return; id = e.pointerId; x = e.clientX; y = e.clientY; c.setPointerCapture(id) }, o)
    c.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return
      this.orbit.yaw -= (e.clientX - x) * 0.008
      this.orbit.pitch = THREE.MathUtils.clamp(this.orbit.pitch + (e.clientY - y) * 0.005, -0.5, 1)
      x = e.clientX; y = e.clientY
    }, o)
    const end = (e: PointerEvent) => { if (e.pointerId === id) id = -1 }
    c.addEventListener('pointerup', end, o); c.addEventListener('pointercancel', end, o)
    c.addEventListener('dblclick', () => this.resetView(), o)
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.orbit.zoom = THREE.MathUtils.clamp(this.orbit.zoom * Math.exp(e.deltaY * 0.0012), 0.45, 1.8) }, { ...o, passive: false })
  }

  // ── 카메라 추적 ──
  get video() { return this.cam?.video ?? null }
  async startCamera(deviceId?: string) {
    this.stopCamera()
    const cam = new Webcam(); this.cam = cam
    useStore.setState({ camera: 'loading', problem: null })
    cam.onEnded = () => { if (this.cam === cam) { this.stopCamera(); useStore.setState({ camera: 'error', problem: 'missing' }) } }
    try {
      await cam.start(deviceId)
      if (this.cam === cam) this.calibrate()
    } catch (e) {
      if (this.cam !== cam) return
      cam.stop(); this.cam = null
      useStore.setState({ camera: 'error', problem: e instanceof CameraError ? e.kind : 'unknown' })
    }
  }
  stopCamera() { this.cam?.stop(); this.cam = null; this.tracked = null; this.cal = null; this.samples = null; useStore.setState({ camera: 'off', problem: null }) }
  calibrate() { if (this.cam) { this.samples = []; useStore.setState({ camera: 'calibrating', expression: 'neutral' }) } }

  private readCamera(now: number) {
    const raw = this.cam?.read()
    const st = useStore.getState()
    if (raw) {
      this.seenAt = now
      if (this.samples) {
        this.samples.push(raw)
        if (this.samples.length >= CALIBRATION_FRAMES) { this.cal = averageCalibration(this.samples); this.samples = null; useStore.setState({ camera: 'on' }) }
      } else if (st.camera === 'lost') useStore.setState({ camera: 'on' })
      this.tracked = this.samples && !this.cal ? null : toPose(raw, this.cal, st.stage)
    } else if (raw === null && now - this.seenAt > 900 && st.camera === 'on') { this.tracked = null; useStore.setState({ camera: 'lost' }) }
  }

  private frame = (ms: number) => {
    if (this.dead) return
    this.raf = requestAnimationFrame(this.frame)
    const t = ms / 1000, dt = Math.min(0.1, t - this.last || 0.016); this.last = t
    const { stage, expression } = useStore.getState()
    if (this.cam) this.readCamera(ms)

    const pose = { ...(this.tracked ?? this.idle.pose(t, this.calm.matches)) }
    if (!this.tracked && stage.lockGaze) pose.gazeX = pose.gazeY = 0
    const ex = expression === 'neutral' ? undefined : EXPRESSIONS.find((e) => e.id === expression)
    if (ex) {
      // 골라 둔 표정은 얼굴만 바꾸고 고개와 시선은 원래 움직임을 따른다.
      const base = { ...neutralPose(), ...ex.pose }
      for (const k of Object.keys(base) as (keyof Pose)[]) pose[k] = HEAD_KEYS.has(k) ? pose[k] + base[k] : k.startsWith('blink') ? Math.max(pose[k], base[k]) : base[k]
      if (ex.id === 'talk') { const w = Math.abs(Math.sin(t * 7.3) * 0.6 + Math.sin(t * 11.9) * 0.4); pose.jaw = 0.05 + w * 0.5; pose.pucker = Math.max(0, Math.sin(t * 4.1)) * 0.45 }
    }
    this.character.setPose(this.smoother.step(pose, dt, this.tracked ? stage.smooth : 0.6), dt)

    const g = this.goal(), k = this.calm.matches ? 1 : 1 - Math.exp(-dt * 11)
    for (const key of Object.keys(g) as (keyof View)[]) this.view[key] += (g[key] - this.view[key]) * k
    placeCamera(this.camera, this.view, this.camera.aspect)
    this.renderer.render(this.light.scene, this.camera)
  }

  /** 배경 없는 PNG */
  snapshot(): Promise<Blob | null> {
    this.renderer.render(this.light.scene, this.camera)
    return new Promise((r) => this.canvas.toBlob(r, 'image/png'))
  }
  get stats() { return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures } }

  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf); this.unsub(); this.resize.disconnect(); this.abort.abort()
    this.stopCamera(); this.character.dispose(); this.light.dispose(); this.renderer.dispose()
  }
}
