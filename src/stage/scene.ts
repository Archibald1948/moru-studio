import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { GroupId } from '../character/params'

export type LightId = 'soft' | 'bright' | 'warm' | 'cool' | 'drama'
export type Framing = 'bust' | 'face' | 'wide'
export interface StageSettings {
  background: 'color' | 'fade' | 'green' | 'blue'
  color: string
  light: LightId; power: number; angle: number
  framing: Framing
  mirror: boolean; lockGaze: boolean; flipGazeX: boolean; gaze: number; smooth: number
}
export const defaultStage = (): StageSettings => ({
  background: 'fade', color: '#a9c3c0', light: 'soft', power: 1, angle: 0.4, framing: 'bust',
  mirror: true, lockGaze: false, flipGazeX: false, gaze: 1, smooth: 0.4,
})
export const LIGHTS: Record<LightId, { label: string; key: string; k: number; fill: string; f: number; rim: string; r: number; env: number }> = {
  soft: { label: '부드러운', key: '#fff4e6', k: 2.1, fill: '#dbe8ff', f: 0.55, rim: '#ffffff', r: 1.2, env: 0.62 },
  bright: { label: '환한', key: '#ffffff', k: 2.7, fill: '#ffffff', f: 1.1, rim: '#ffffff', r: 1, env: 0.85 },
  warm: { label: '노을', key: '#ffc48a', k: 2.7, fill: '#e6a5a0', f: 0.6, rim: '#ffd9a0', r: 2.4, env: 0.42 },
  cool: { label: '새벽', key: '#cfe2ff', k: 2.1, fill: '#7f9fd6', f: 0.8, rim: '#e8f2ff', r: 2.4, env: 0.42 },
  drama: { label: '극적인', key: '#fff0df', k: 3.4, fill: '#5d6b85', f: 0.2, rim: '#ffb48c', r: 3.2, env: 0.16 },
}

/** 카메라가 바라볼 높이, 보여 줄 세로와 가로 범위, 옆으로 도는 각도 */
export interface View { y: number; h: number; w: number; yaw: number; pitch: number }
export const FRAMES: Record<Framing, View> = {
  bust: { y: -0.12, h: 4.3, w: 3.1, yaw: 0, pitch: 0.03 },
  face: { y: 0.05, h: 3, w: 2.7, yaw: 0, pitch: 0.02 },
  wide: { y: -0.3, h: 5.6, w: 4, yaw: 0, pitch: 0.03 },
}
export const FOCUS: Record<GroupId, View> = {
  head: { y: 0, h: 3.5, w: 3, yaw: 0.22, pitch: 0.03 },
  eyes: { y: -0.02, h: 2.2, w: 2.1, yaw: 0, pitch: 0 },
  brows: { y: 0.1, h: 2.2, w: 2.1, yaw: 0, pitch: 0 },
  mouth: { y: -0.25, h: 2.2, w: 2.1, yaw: 0, pitch: 0 },
  makeup: { y: -0.1, h: 2.3, w: 2.2, yaw: 0.1, pitch: 0 },
  hair: { y: 0.05, h: 4, w: 3.3, yaw: 0.42, pitch: 0.08 },
  ears: { y: 0.35, h: 4.1, w: 3.1, yaw: 0.18, pitch: 0.03 },
  outfit: { y: -0.75, h: 3.9, w: 3, yaw: 0.12, pitch: 0.05 },
  acc: { y: 0.1, h: 4, w: 3.1, yaw: 0.2, pitch: 0.03 },
  expr: FRAMES.bust,
}
const FOV = 24
export function placeCamera(cam: THREE.PerspectiveCamera, v: View, aspect: number) {
  const h = Math.max(v.h, v.w / aspect), d = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  cam.fov = FOV; cam.aspect = aspect
  cam.position.set(Math.sin(v.yaw) * Math.cos(v.pitch) * d, v.y + Math.sin(v.pitch) * d, Math.cos(v.yaw) * Math.cos(v.pitch) * d)
  cam.lookAt(0, v.y, 0); cam.updateProjectionMatrix()
}

export function makeRenderer(canvas: HTMLCanvasElement, shadows: boolean) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1
  r.shadowMap.enabled = shadows; r.shadowMap.type = THREE.PCFShadowMap
  r.setClearColor(0, 0)
  return r
}

export class Lighting {
  readonly scene = new THREE.Scene()
  private key = new THREE.DirectionalLight(); private fill = new THREE.DirectionalLight(); private rim = new THREE.DirectionalLight()
  private env: THREE.WebGLRenderTarget
  constructor(renderer: THREE.WebGLRenderer, shadow: number) {
    const pm = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment()
    this.env = pm.fromScene(room, 0.05); room.dispose(); pm.dispose()
    this.scene.environment = this.env.texture
    this.scene.add(this.key, this.fill, this.rim)
    if (shadow) {
      this.key.castShadow = true; this.key.shadow.mapSize.set(shadow, shadow); this.key.shadow.radius = 5
      const c = this.key.shadow.camera; c.left = c.bottom = -3; c.right = c.top = 3; c.near = 1; c.far = 16
      this.key.shadow.bias = -0.0006; this.key.shadow.normalBias = 0.035
    }
  }
  apply(id: LightId, power: number, angle: number) {
    const l = LIGHTS[id], a = angle * 1.35
    this.key.color.set(l.key); this.key.intensity = l.k * power; this.key.position.set(Math.sin(a) * 6, 4.2, Math.cos(a) * 6)
    this.fill.color.set(l.fill); this.fill.intensity = l.f * power; this.fill.position.set(-Math.sin(a) * 5 - 1, 0.5, 5)
    this.rim.color.set(l.rim); this.rim.intensity = l.r * power; this.rim.position.set(-Math.sin(a) * 4 - 1.5, 3, -5)
    this.scene.environmentIntensity = l.env * power
  }
  dispose() { this.env.dispose(); this.key.dispose() }
}
