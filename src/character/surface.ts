import * as THREE from 'three'
import { num, type Spec } from './params'

/** 머리 표면을 수식 하나로 정의한다. 얼굴, 머리카락, 모자, 안경이 전부 이 표면을 기준으로 놓인다. */
export interface HeadShape { w: number; h: number; d: number; square: number; jaw: number; crown: number; cheek: number }

export const headShape = (s: Spec): HeadShape => ({
  w: num(s, 'head.width'), h: num(s, 'head.height'), d: num(s, 'head.depth'),
  square: num(s, 'head.square'), jaw: num(s, 'head.jaw'), crown: num(s, 'head.crown'), cheek: num(s, 'head.cheek'),
})

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** 단위 방향 → 표면 위 점 */
export function surfacePoint(s: HeadShape, x: number, y: number, z: number, out = new THREE.Vector3()) {
  const n = 2 + s.square * 3
  const len = Math.hypot(x, y, z) || 1
  x /= len; y /= len; z /= len
  const r = Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, -1 / n)
  const lower = smooth(0.15, -0.95, y)
  const upper = smooth(-0.05, 0.95, y)
  const cheek = s.cheek * Math.exp(-(((y + 0.34) / 0.32) ** 2))
  const wx = 1 + s.jaw * 0.42 * lower + s.crown * 0.38 * upper + cheek * 0.16
  const wz = 1 + s.jaw * 0.14 * lower + s.crown * 0.16 * upper + cheek * 0.05
  return out.set(x * r * s.w * wx, y * r * s.h, z * r * s.d * wz)
}

const e = 0.004
const pa = new THREE.Vector3(), pb = new THREE.Vector3(), pc = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), dir = new THREE.Vector3()
export function surfaceNormal(s: HeadShape, x: number, y: number, z: number, out = new THREE.Vector3()) {
  dir.set(x, y, z).normalize()
  if (Math.abs(dir.y) > 0.9) t1.set(1, 0, 0); else t1.set(0, 1, 0)
  t1.cross(dir).normalize(); t2.copy(dir).cross(t1)
  surfacePoint(s, dir.x, dir.y, dir.z, pa)
  surfacePoint(s, dir.x + t1.x * e, dir.y + t1.y * e, dir.z + t1.z * e, pb).sub(pa)
  surfacePoint(s, dir.x + t2.x * e, dir.y + t2.y * e, dir.z + t2.z * e, pc).sub(pa)
  out.crossVectors(pb, pc).normalize()
  return out.dot(dir) < 0 ? out.negate() : out
}

/** 정면에서 본 (x, y) 위치에 해당하는 표면 점과 법선. 이목구비 배치에 쓴다. */
export function solveFront(s: HeadShape, x: number, y: number) {
  let dx = x / s.w, dy = y / s.h
  const p = new THREE.Vector3()
  let dz = 1
  for (let i = 0; i < 14; i++) {
    const l = dx * dx + dy * dy
    if (l > 0.985) { const k = Math.sqrt(0.985 / l); dx *= k; dy *= k }
    dz = Math.sqrt(Math.max(0.0001, 1 - dx * dx - dy * dy))
    surfacePoint(s, dx, dy, dz, p)
    dx += ((x - p.x) / s.w) * 0.8
    dy += ((y - p.y) / s.h) * 0.8
  }
  return { point: p, normal: surfaceNormal(s, dx, dy, dz) }
}

/** 방위각(정면 0, 오른쪽 +)과 극각(정수리 0) */
export const polar = (az: number, phi: number) =>
  new THREE.Vector3(Math.sin(phi) * Math.sin(az), Math.cos(phi), Math.sin(phi) * Math.cos(az))

export function headGeometry(s: HeadShape, detail = 1) {
  const g = new THREE.SphereGeometry(1, Math.round(96 * detail), Math.round(72 * detail))
  const pos = g.attributes.position, nor = g.attributes.normal
  const p = new THREE.Vector3(), n = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    surfacePoint(s, x, y, z, p); surfaceNormal(s, x, y, z, n)
    pos.setXYZ(i, p.x, p.y, p.z); nor.setXYZ(i, n.x, n.y, n.z)
  }
  return g
}

/** 얼굴 그림이 올라가는 앞면 조각. UV는 정면 투영이라 얼굴형이 바뀌어도 이목구비가 늘어나지 않는다. */
export const FACE_SPAN = 1.32
export function faceGeometry(s: HeadShape, detail = 1) {
  const rings = Math.round(44 * detail), segs = Math.round(84 * detail)
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = []
  const sil = new THREE.Vector3()
  for (let r = 0; r <= rings; r++) for (let a = 0; a <= segs; a++) {
    const th = (a / segs) * Math.PI * 2
    surfacePoint(s, Math.cos(th), Math.sin(th), 0, sil)
    const k = (r / rings) * 0.9
    const { point, normal } = solveFront(s, sil.x * k, sil.y * k)
    P.push(point.x + normal.x * 0.004, point.y + normal.y * 0.004, point.z + normal.z * 0.004)
    N.push(normal.x, normal.y, normal.z)
    U.push(0.5 + point.x / (2 * FACE_SPAN), 0.5 + point.y / (2 * FACE_SPAN))
    if (r < rings && a < segs) {
      const i = r * (segs + 1) + a, j = i + segs + 1
      I.push(i, j, j + 1, i, j + 1, i + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
  g.setIndex(I)
  return g
}

export interface ShellOptions {
  /** 방위각별 끝 위치(극각, 라디안) */
  edge: (az: number) => number
  /** 두께 */
  thick: (az: number, t: number) => number
  start?: number | ((az: number) => number)
  /** 이 극각을 넘으면 표면을 따라가지 않고 아래로 늘어진다 */
  hang?: number
  az?: number
  rows?: number
}
/** 머리 표면을 감싸는 껍질. 머리카락, 비니, 모자챙 띠에 함께 쓴다. uv.y는 뿌리 0 → 끝 1. */
export function shellGeometry(s: HeadShape, o: ShellOptions) {
  const A = o.az ?? 160, R = o.rows ?? 44, startAt = o.start ?? 0
  const P: number[] = [], U: number[] = [], I: number[] = []
  const p = new THREE.Vector3(), n = new THREE.Vector3()
  for (let a = 0; a < A; a++) {
    const az = -Math.PI + (a / A) * Math.PI * 2
    const end = o.edge(az), start = typeof startAt === 'number' ? startAt : startAt(az)
    for (let r = 0; r <= R + 2; r++) {
      const t = Math.min(1, r / R)
      const phi = start + (end - start) * t
      const h = o.hang ? Math.min(phi, o.hang) : phi
      const d = polar(az, h)
      surfacePoint(s, d.x, d.y, d.z, p); surfaceNormal(s, d.x, d.y, d.z, n)
      const round = t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) : 1
      const open = start > 0 && t < 0.14 ? Math.sqrt(Math.max(0, 1 - ((0.14 - t) / 0.14) ** 2)) : 1
      // 마지막 두 줄은 안쪽으로 접어 끝이 두툼하게 닫혀 보이게 한다.
      const k = r > R ? -0.03 * (r - R) : o.thick(az, t) * (0.25 + 0.75 * round) * (0.25 + 0.75 * open)
      p.addScaledVector(n, k)
      if (o.hang && phi > o.hang) {
        const drop = phi - o.hang
        p.y -= drop * 0.95
        const pull = 1 - 0.1 * drop * drop
        p.x *= pull; p.z *= pull
      }
      P.push(p.x, p.y, p.z); U.push(a / A, t)
      if (r < R + 2) {
        const i = a * (R + 3) + r, j = ((a + 1) % A) * (R + 3) + r
        I.push(i, i + 1, j + 1, i, j + 1, j)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
  g.setIndex(I)
  g.computeVertexNormals()
  if (startAt === 0) {
    // 정수리는 여러 정점이 겹치므로 법선을 하나로 맞춘다.
    const nor = g.attributes.normal
    const top = surfaceNormal(s, 0, 1, 0)
    for (let a = 0; a < A; a++) nor.setXYZ(a * (R + 3), top.x, top.y, top.z)
  }
  return g
}

/** 굵기가 변하는 관. 묶은 머리, 팔, 안경테, 끈에 쓴다. */
export function tube(points: THREE.Vector3[], radius: (t: number) => number, segs = 32, radial = 14, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed)
  const f = curve.computeFrenetFrames(segs, closed)
  const P: number[] = [], U: number[] = [], I: number[] = []
  const c = new THREE.Vector3()
  for (let i = 0; i <= segs; i++) {
    curve.getPointAt(i / segs, c)
    const r = radius(i / segs)
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r
      const N = f.normals[i], B = f.binormals[i]
      P.push(c.x + N.x * u + B.x * v, c.y + N.y * u + B.y * v, c.z + N.z * u + B.z * v)
      U.push(j / radial, i / segs)
      if (i < segs && j < radial) {
        const k = i * (radial + 1) + j, l = k + radial + 1
        I.push(k, k + 1, l, k + 1, l + 1, l)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
  g.setIndex(I); g.computeVertexNormals()
  return g
}
