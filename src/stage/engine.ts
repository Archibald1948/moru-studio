import * as THREE from 'three'
import { Character } from '../character/character'
import { useStore } from '../store'
import { deckStep } from '../takes/deck'
import { Idle } from '../tracking/idle'
import { EXPRESSIONS, neutralPose, type Pose } from '../tracking/pose'
import { limitPose } from '../tracking/range'
import { Center } from '../tracking/center'
import { mouthTau, Smoother, toPose } from '../tracking/signals'
import { applyVoice, Microphone } from '../tracking/voice'
import { CameraError, Webcam } from '../tracking/webcam'
import { CameraRig } from './rig'
import { FOCUS, Lighting, makeRenderer } from './scene'
import { Backdrop } from './sets'
import { cutView, type View } from './shots'

const HEAD_KEYS = new Set<keyof Pose>(['yaw', 'pitch', 'roll', 'x', 'y', 'z', 'gazeX', 'gazeY'])

/** 화면 한 장을 그리는 모든 과정: 표정 읽기 → 목소리 → 부드럽게 → 기록과 재생 → 이동 범위 → 캐릭터 → 카메라 → 렌더 */
export class Engine {
  private renderer: THREE.WebGLRenderer; private light: Lighting; private backdrop: Backdrop; private character: Character
  private rig: CameraRig
  private width = 1; private height = 1
  private raf = 0; private last = 0; private dead = false
  private idle = new Idle(); private smoother = new Smoother()
  private cam: Webcam | null = null; private mic: Microphone | null = null
  private center = new Center()
  private tracked: Pose | null = null; private seenAt = 0; private lips = 0
  private calm = matchMedia('(prefers-reduced-motion: reduce)')
  private resize: ResizeObserver; private unsub: () => void
  private abort = new AbortController()

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = makeRenderer(canvas, true)
    this.light = new Lighting(this.renderer, 1024)
    const s = useStore.getState()
    this.character = new Character(s.spec); this.light.scene.add(this.character.root)
    this.backdrop = new Backdrop(this.light.scene); this.backdrop.apply(s.stage)
    this.light.apply(s.stage.light, s.stage.power, s.stage.angle)
    this.rig = new CameraRig(canvas, this.abort.signal)
    this.unsub = useStore.subscribe((n, p) => {
      if (n.spec !== p.spec) this.character.setSpec(n.spec)
      if (n.stage !== p.stage) { this.light.apply(n.stage.light, n.stage.power, n.stage.angle); this.backdrop.apply(n.stage) }
      if (n.tab !== p.tab || n.ghost !== p.ghost || n.stage.split !== p.stage.split) this.rig.reset()
      else if (n.stage.cuts !== p.stage.cuts) n.stage.cuts.forEach((c, i) => { if (c !== p.stage.cuts[i]) this.rig.reset(i) })
    })
    this.resize = new ResizeObserver(() => this.fit()); this.resize.observe(canvas.parentElement!)
    this.fit()
    this.raf = requestAnimationFrame(this.frame)
  }

  private fit() {
    const b = this.canvas.parentElement!.getBoundingClientRect()
    if (!b.width || !b.height) return
    this.width = b.width; this.height = b.height
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio)); this.renderer.setSize(b.width, b.height)
  }

  /** 부위를 편집하는 동안에는 그 부위만 크게, 아니면 정해 둔 카메라대로 보여 준다. */
  private goals(): View[] {
    const { tab, ghost, stage } = useStore.getState()
    if (!ghost && tab in FOCUS && tab !== 'expr') return [FOCUS[tab as keyof typeof FOCUS]]
    return stage.cuts.slice(0, stage.split).map(cutView)
  }
  /** 마우스로 돌려 둔 각도까지 포함한 i번 카메라 */
  cut(i: number) { return this.rig.current(i, useStore.getState().stage.cuts[i]) }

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
  stopCamera() { this.cam?.stop(); this.cam = null; this.tracked = null; this.center = new Center(); useStore.setState({ camera: 'off', problem: null }) }
  calibrate() { if (this.cam) { this.center.restart(); useStore.setState({ camera: 'calibrating', expression: 'neutral' }) } }

  // ── 목소리 ──
  async startVoice() {
    this.stopVoice()
    const mic = new Microphone(); this.mic = mic
    useStore.setState({ voice: 'loading' })
    const fail = (text: string) => { if (this.mic === mic) { this.stopVoice(); useStore.getState().say(text) } }
    mic.onEnded = () => fail('마이크 연결이 끊겼습니다. 다시 켜 주세요.')
    try { await mic.start(); if (this.mic === mic) useStore.setState({ voice: 'on' }) } catch (e) {
      const n = (e as DOMException).name
      fail(n === 'NotAllowedError' ? '마이크 권한이 꺼져 있습니다. 주소창 왼쪽 설정에서 허용해 주세요.' : n === 'NotFoundError' ? '마이크를 찾지 못했습니다. 연결을 확인해 주세요.' : '마이크를 켜지 못했습니다. 다시 시도해 주세요.')
    }
  }
  stopVoice() { this.mic?.stop(); this.mic = null; useStore.setState({ voice: 'off' }) }

  private readCamera(now: number) {
    const raw = this.cam?.read()
    const st = useStore.getState()
    if (raw) {
      this.seenAt = now
      this.center.push(raw, now, st.stage.autoCenter)
      if (!this.center.learning && st.camera !== 'on') useStore.setState({ camera: 'on' })
      this.tracked = this.center.value && toPose(raw, this.center.value, st.stage)
    } else if (raw === null && now - this.seenAt > 900 && st.camera === 'on') { this.tracked = null; useStore.setState({ camera: 'lost' }) }
  }

  /** 카메라, 고른 표정, 목소리를 합친 이번 순간의 표정 */
  private livePose(t: number, dt: number): Pose {
    const { stage, expression } = useStore.getState()
    let pose = { ...(this.tracked ?? this.idle.pose(t, this.calm.matches)) }
    if (!this.tracked && stage.lockGaze) pose.gazeX = pose.gazeY = 0
    const ex = expression === 'neutral' ? undefined : EXPRESSIONS.find((e) => e.id === expression)
    if (ex) {
      // 골라 둔 표정은 얼굴만 바꾸고 고개와 시선은 원래 움직임을 따른다.
      const base = { ...neutralPose(), ...ex.pose }
      for (const k of Object.keys(base) as (keyof Pose)[]) pose[k] = HEAD_KEYS.has(k) ? pose[k] + base[k] : k.startsWith('blink') ? Math.max(pose[k], base[k]) : base[k]
      if (ex.id === 'talk') { const w = Math.abs(Math.sin(t * 7.3) * 0.6 + Math.sin(t * 11.9) * 0.4); pose.jaw = 0.05 + w * 0.5; pose.pucker = Math.max(0, Math.sin(t * 4.1)) * 0.45 }
    }
    if (this.tracked) this.lips = Math.max(this.lips * Math.exp(-dt / 0.35), Math.min(1, this.tracked.jaw * 6 + (this.tracked.pucker + this.tracked.funnel) * 1.5))
    const voice = this.mic?.read(dt)
    if (voice) pose = applyVoice(pose, voice, stage.voiceGain, this.tracked ? this.lips : null)
    // 말하고 있을 때만 입을 빠르게 하고, 버튼으로 고른 표정은 자연스럽게 넘어가게 둔다.
    const quick = this.tracked || voice || ex?.id === 'talk'
    return this.smoother.step(pose, dt, this.tracked ? stage.smooth : 0.6, quick ? mouthTau(stage.mouthSpeed) : 0.05)
  }

  private frame = (ms: number) => {
    if (this.dead) return
    this.raf = requestAnimationFrame(this.frame)
    const t = ms / 1000, dt = Math.min(0.1, t - this.last || 0.016); this.last = t
    if (this.cam) this.readCamera(ms)
    const pose = deckStep(this.livePose(t, dt), dt)
    this.character.setPose(limitPose(pose, useStore.getState().stage), dt)
    this.draw(this.calm.matches ? 1 : 1 - Math.exp(-dt * 11))
  }
  private draw(ease: number) { this.rig.render(this.renderer, this.light.scene, this.goals(), this.width, this.height, ease) }

  /** 배경 없는 PNG */
  snapshot(): Promise<Blob | null> {
    this.backdrop.visible = false; this.draw(0)
    const done = new Promise<Blob | null>((r) => this.canvas.toBlob(r, 'image/png'))
    this.backdrop.visible = true
    return done
  }
  get stats() { return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles, geometries: this.renderer.info.memory.geometries, textures: this.renderer.info.memory.textures } }

  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf); this.unsub(); this.resize.disconnect(); this.abort.abort()
    this.stopCamera(); this.stopVoice(); this.character.dispose(); this.backdrop.dispose(); this.light.dispose(); this.renderer.dispose()
  }
}
