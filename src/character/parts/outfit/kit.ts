import * as THREE from 'three'
import { cloth, patternTexture, vinyl } from '../../materials'
import { num, str, type Spec } from '../../params'
import { smooth, tube } from '../../surface'
import { V, group, lerp, mesh } from '../shared'

const PROFILE = [[0.36, 0.1], [0.38, 0], [0.5, -0.09], [0.68, -0.19], [0.8, -0.34], [0.86, -0.6], [0.88, -1.0], [0.92, -1.5], [0.95, -2.1]]
export const BOTTOM = -2.1
const FLAT = 0.74

export interface PanelOptions {
  /** 방향별 위아래 끝. 방향은 정면 0, 등 뒤 ±π */
  top: (a: number) => number; bottom?: (a: number) => number
  /** 앞여밈이 벌어진 각도. 있으면 앞이 열린 옷이 된다. */
  open?: (y: number) => number
  lift?: number | ((a: number, y: number) => number)
}

/** 몸통 모양과 옷감. 모든 윗옷이 이 몸통 위에 덧입혀진다. */
export class Kit {
  readonly g = group(); readonly w: number; readonly arm: number; readonly bare: boolean
  readonly skin: THREE.Material; readonly main: THREE.Material; readonly plain: THREE.Material; readonly trim: THREE.Material; readonly inner: THREE.Material
  private readonly radii: THREE.Vector2[]
  constructor(readonly s: Spec) {
    const color = str(s, 'outfit.color'), trim = str(s, 'outfit.trim'), pat = str(s, 'outfit.pattern'), waist = num(s, 'outfit.waist')
    this.w = num(s, 'outfit.shoulder'); this.arm = num(s, 'outfit.arm'); this.bare = str(s, 'outfit.style') === 'none'
    this.skin = vinyl(str(s, 'head.skin'), num(s, 'head.gloss'))
    this.plain = cloth(color); this.trim = cloth(trim); this.inner = cloth(str(s, 'outfit.inner'))
    this.main = pat === 'none' ? this.plain : cloth('#ffffff', { map: patternTexture(pat, color, trim, num(s, 'outfit.patternScale')) })
    this.radii = new THREE.SplineCurve(PROFILE.map(([x, y]) => new THREE.Vector2(x, y)).reverse()).getSpacedPoints(72)
      .map((p) => new THREE.Vector2(p.x * (1 - waist * 0.26 * Math.exp(-(((p.y + 1.28) / 0.42) ** 2))), p.y))
  }
  add(...o: THREE.Object3D[]) { this.g.add(...o); return this }
  radius(y: number) {
    const r = this.radii
    if (y <= r[0].y) return r[0].x
    for (let i = 1; i < r.length; i++) if (y <= r[i].y) return lerp(r[i - 1].x, r[i].x, (y - r[i - 1].y) / (r[i].y - r[i - 1].y || 1))
    return r[r.length - 1].x
  }
  /** 몸통 표면 위 점. a는 정면 0, 화면 오른쪽 + */
  at(a: number, y: number, lift = 0) {
    const r = this.radius(y), n = V(Math.sin(a) / this.w, 0, Math.cos(a) / FLAT).normalize()
    return V(Math.sin(a) * r * this.w, y, Math.cos(a) * r * FLAT).addScaledVector(n, lift)
  }
  /** 정면에서 본 가로 위치로 몸통 앞면 위 점을 찾는다. */
  front(x: number, y: number, lift = 0) { return this.at(Math.asin(Math.max(-0.98, Math.min(0.98, x / (this.radius(y) * this.w)))), y, lift) }

  torso(m: THREE.Material) {
    const o = mesh(new THREE.LatheGeometry(this.radii, 72), m); o.scale.set(this.w, 1, FLAT); o.rotation.y = Math.PI; return this.add(o)
  }
  /** 몸통에 덧대는 옷감 한 겹. 가장자리는 안으로 말아 두께가 있어 보이게 한다. */
  panel(m: THREE.Material, o: PanelOptions) {
    const A = 112, R = 40, P: number[] = [], U: number[] = [], I: number[] = []
    const lift = typeof o.lift === 'function' ? o.lift : () => (o.lift as number | undefined) ?? 0.03
    for (let i = 0; i <= A; i++) {
      const f = i / A, base = o.open ? f * Math.PI * 2 : f * Math.PI * 2 - Math.PI
      for (let r = 0; r <= R; r++) {
        const t = r / R, wrapped = Math.atan2(Math.sin(base), Math.cos(base)), y = lerp(o.top(wrapped), o.bottom?.(wrapped) ?? BOTTOM, t)
        const gap = o.open?.(y) ?? 0, a = o.open ? lerp(gap, Math.PI * 2 - gap, f) : base
        const hem = Math.min(1, Math.sin(Math.PI * Math.min(0.5, t * 9)) * (o.bottom ? Math.sin(Math.PI * Math.min(0.5, (1 - t) * 9)) : 1) * (o.open ? Math.sin(Math.PI * Math.min(0.5, Math.min(f, 1 - f) * 40)) : 1))
        const p = this.at(a, y, lerp(-0.012, lift(a, y), Math.sqrt(Math.max(0, hem))))
        P.push(p.x, p.y, p.z); U.push(a / (Math.PI * 2), (y - BOTTOM) / 2.2)
        if (i < A && r < R) { const k = i * (R + 1) + r, l = k + R + 1; I.push(k, k + 1, l + 1, k, l + 1, l) }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals()
    return this.add(mesh(g, m))
  }

  private armCurve(d: number) {
    const w = this.w
    return new THREE.CatmullRomCurve3([V(d * 0.34 * w, -0.36, 0), V(d * 0.74 * w, -0.4, 0.01), V(d * 0.98 * w, -0.62, 0.03), V(d * 1.05 * w, -0.95, 0.06), V(d * 1.02 * w, -1.5, 0.16), V(d * 0.96 * w, -2.1, 0.26)])
  }
  armRadius(t: number) { return (0.2 + 0.03 * Math.sin(t * 3)) * lerp(1, this.arm, smooth(0.08, 0.3, t)) }
  /** 팔의 일부를 감싸는 소매. extra는 팔보다 얼마나 부푸는지 */
  sleeve(m: THREE.Material, from = 0, to = 1, extra: number | ((t: number) => number) = 0) {
    const more = typeof extra === 'number' ? () => extra : extra
    for (const d of [-1, 1]) {
      const c = this.armCurve(d), pts = Array.from({ length: 12 }, (_, i) => c.getPointAt(lerp(from, to, i / 11)))
      const cut = to < 1 ? 0.96 : 2
      this.add(mesh(tube(pts, (u) => { const t = lerp(from, to, u); return this.armRadius(t) + more(t) * (u > cut ? Math.max(0, (1 - u) / (1 - cut)) : 1) }, 44, 24), m))
    }
    return this
  }
  /** 소매 끝에 두르는 띠 */
  cuff(m: THREE.Material, t: number, thick = 0.035, extra = 0.02) {
    for (const d of [-1, 1]) {
      const c = this.armCurve(d), o = mesh(new THREE.TorusGeometry(this.armRadius(t) + extra, thick, 14, 40), m)
      o.position.copy(c.getPointAt(t)); o.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(t)); this.add(o)
    }
    return this
  }
  ring(r: number, t: number, y: number, m: THREE.Material, tilt = 0) {
    const o = mesh(new THREE.TorusGeometry(r, t, 18, 64), m); o.rotation.x = Math.PI / 2 + tilt; o.scale.set(1, 0.84, 1); o.position.y = y; return this.add(o)
  }
  /** 몸통 표면을 따라가는 끈 */
  strap(m: THREE.Material, path: [number, number][], r = 0.04, lift = 0.02) {
    return this.add(mesh(tube(path.map(([a, y]) => this.at(a, y, lift)), () => r, 40, 12), m))
  }
  /** 옷 한 바퀴를 따라 도는 선이나 프릴 */
  hem(m: THREE.Material, y: (a: number) => number, r: number | ((a: number) => number) = 0.03, lift = 0.03) {
    const rad = typeof r === 'number' ? () => r : r
    return this.add(mesh(tube(Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2; return this.at(a, y(Math.atan2(Math.sin(a), Math.cos(a))), lift) }), (t) => rad(t * Math.PI * 2), 220, 12, true), m))
  }
  buttons(m: THREE.Material, list: [number, number][], r = 0.028, lift = 0.05) {
    for (const [x, y] of list) { const b = mesh(new THREE.CylinderGeometry(r, r, 0.016, 20), m); b.rotation.x = Math.PI / 2 - 0.1; b.position.copy(this.front(x, y, lift)); this.add(b) }
    return this
  }
}
/** 정면에서 V자로 파인 목선 */
export const vNeck = (deep: number, wide = 0.55, high = -0.02) => (a: number) => lerp(deep, high, smooth(0, wide, Math.abs(a)))
/** 둥글게 파인 목선 */
export const scoop = (front: number, back: number, side: number) => (a: number) => { const b = Math.abs(a) / Math.PI; return b < 0.5 ? lerp(front, side, smooth(0.12, 0.5, b)) : lerp(side, back, smooth(0.5, 0.85, b)) }
