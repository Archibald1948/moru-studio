import * as THREE from 'three'
import { neutralPose, type Pose } from '../tracking/pose'
import { paintFace } from './face'
import { deformUniforms, vinyl, withDeform } from './materials'
import { num, str, type Spec } from './params'
import { PARTS } from './parts'
import { faceGeometry, headGeometry, headShape } from './surface'

const signature = (s: Spec, deps: string[]) =>
  Object.keys(s).filter((k) => deps.some((d) => k.startsWith(d))).map((k) => s[k]).join('|')

function dispose(o: THREE.Object3D) {
  o.traverse((c) => {
    const m = c as THREE.Mesh
    if (!m.isMesh) return
    m.geometry.dispose()
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      (mat as THREE.MeshPhysicalMaterial).map?.dispose(); mat.dispose()
    }
    if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose()
  })
}

export class Character {
  readonly root = new THREE.Group()
  private readonly head = new THREE.Group()
  private readonly body = new THREE.Group()
  private readonly canvas = document.createElement('canvas')
  private readonly texture: THREE.CanvasTexture
  private readonly deform = deformUniforms()
  private readonly built = new Map<string, { sig: string; obj: THREE.Object3D | null }>()
  private skull: { sig: string; obj: THREE.Group } | null = null
  private spec!: Spec
  private swayX = 0; private swayZ = 0; private velX = 0; private velZ = 0
  private lastYaw = 0; private lastPitch = 0; private lastRoll = 0
  private swayParts: THREE.Object3D[] = []

  constructor(spec: Spec, private readonly detail = 1) {
    this.canvas.width = this.canvas.height = detail >= 1 ? 1280 : 512
    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8
    this.texture.generateMipmaps = false; this.texture.minFilter = THREE.LinearFilter
    this.root.add(this.body, this.head)
    this.setSpec(spec)
    this.setPose(neutralPose(), 0)
  }

  setSpec(s: Spec) {
    this.spec = s
    const sig = signature(s, ['head.'])
    if (this.skull?.sig !== sig) {
      if (this.skull) {
        this.head.remove(this.skull.obj)
        this.skull.obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } })
      }
      const h = headShape(s), gloss = num(s, 'head.gloss')
      this.deform.uHead.value.set(h.w, h.h)
      const half = str(s, 'head.pattern') === 'half' ? { color: new THREE.Color(str(s, 'head.patternColor')) } : undefined
      const back = new THREE.Mesh(headGeometry(h, this.detail >= 1 ? 1 : 0.5), withDeform(vinyl(str(s, 'head.skin'), gloss, { specularIntensity: 0.45, clearcoat: gloss * 0.22 }), this.deform, half))
      const face = new THREE.Mesh(faceGeometry(h, this.detail >= 1 ? 1 : 0.5), withDeform(vinyl('#ffffff', gloss, { map: this.texture, specularIntensity: 0.45, clearcoat: gloss * 0.22 }), this.deform))
      back.castShadow = back.receiveShadow = face.receiveShadow = true
      const obj = new THREE.Group(); obj.add(back, face)
      this.head.add(obj); this.skull = { sig, obj }
    }
    for (const p of PARTS) {
      const next = signature(s, p.deps), prev = this.built.get(p.id)
      if (prev?.sig === next) continue
      const mount = p.mount === 'head' ? this.head : this.body
      if (prev?.obj) { mount.remove(prev.obj); dispose(prev.obj) }
      const obj = p.build(s)
      if (obj) mount.add(obj)
      this.built.set(p.id, { sig: next, obj })
    }
    this.swayParts = []
    this.head.traverse((o) => { if (o.userData.sway) this.swayParts.push(o) })
    this.head.scale.setScalar(num(s, 'head.size'))
    // 머리 크기와 높이가 바뀌어도 턱이 목 위에 자연스럽게 얹히게 한다.
    this.head.position.y = num(s, 'head.height') * num(s, 'head.size') * 0.93 - 0.93 + num(s, 'outfit.neck') * 0.3
    this.body.position.y = -0.96
  }

  setPose(p: Pose, dt: number) {
    const s = this.spec, k = num(s, 'expr.head')
    const yaw = p.yaw * k, pitch = p.pitch * k, roll = p.roll * k
    this.head.rotation.set(pitch, yaw, roll, 'YXZ')
    this.head.position.x = p.x * 0.25 * k
    this.body.rotation.set(pitch * 0.08, yaw * 0.22, roll * 0.16)
    this.root.position.set(p.x * 0.35 * k, p.y * 0.3 * k, p.z * 0.4 * k)
    this.deform.uJaw.value = Math.min(1.1, p.jaw * num(s, 'expr.mouth'))
    this.deform.uPuff.value = p.puff * num(s, 'expr.mouth')

    if (dt > 0) {
      // 스프링: 고개가 움직인 반대 방향으로 밀렸다가 되돌아온다.
      const h = Math.min(dt, 1 / 30), b = num(s, 'expr.bounce')
      const pushX = (pitch - this.lastPitch) / h, pushZ = (yaw - this.lastYaw + roll - this.lastRoll) / h
      this.velX += (-150 * this.swayX - 11 * this.velX - pushX * 14) * h
      this.velZ += (-150 * this.swayZ - 11 * this.velZ - pushZ * 14) * h
      this.swayX = THREE.MathUtils.clamp(this.swayX + this.velX * h, -0.6, 0.6)
      this.swayZ = THREE.MathUtils.clamp(this.swayZ + this.velZ * h, -0.6, 0.6)
      for (const o of this.swayParts) {
        const a = (o.userData.sway as number) * b, r = o.userData.rest as THREE.Euler
        o.rotation.set(r.x + this.swayX * a, r.y, r.z + this.swayZ * a - roll * Math.min(1, a) * 0.5)
      }
    }
    this.lastYaw = yaw; this.lastPitch = pitch; this.lastRoll = roll
    paintFace(this.canvas, s, p)
    this.texture.needsUpdate = true
  }

  dispose() {
    for (const { obj } of this.built.values()) if (obj) dispose(obj)
    if (this.skull) dispose(this.skull.obj)
    this.texture.dispose()
  }
}
