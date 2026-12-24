import * as THREE from 'three'
import { heart, oval, star, type Ctx } from './face/draw'

export const vinyl = (color: THREE.ColorRepresentation, gloss = 0.3, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({
    color, roughness: 0.78 - gloss * 0.42, clearcoat: gloss * 0.55, clearcoatRoughness: 0.42, envMapIntensity: 0.75, ...extra,
  })

export const cloth = (color: THREE.ColorRepresentation, extra: THREE.MeshPhysicalMaterialParameters = {}) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff').multiplyScalar(0.35), envMapIntensity: 0.55, ...extra })

export interface DeformUniforms { uJaw: { value: number }; uPuff: { value: number }; uHead: { value: THREE.Vector2 } }
export const deformUniforms = (): DeformUniforms => ({ uJaw: { value: 0 }, uPuff: { value: 0 }, uHead: { value: new THREE.Vector2(1, 1) } })

/** 입을 벌리면 턱이 내려가고 볼을 부풀리면 옆이 나온다. 머리와 얼굴 조각이 같은 변형을 쓰므로 어긋나지 않는다. */
export function withDeform<T extends THREE.Material>(mat: T, u: DeformUniforms, half?: { color: THREE.Color }): T {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, half ? { uHalf: { value: half.color } } : {})
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uJaw; uniform float uPuff; uniform vec2 uHead; varying float vSideX;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSideX = position.x;
        float jw = 1.0 - smoothstep(-0.95, -0.15, transformed.y / uHead.y);
        transformed.y -= uJaw * 0.17 * jw;
        float ck = exp(-pow((transformed.y / uHead.y + 0.36) / 0.24, 2.0)) * smoothstep(0.25, 0.7, abs(transformed.x) / uHead.x);
        transformed.xz *= 1.0 + uPuff * 0.13 * ck;`)
    if (half) shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uHalf; varying float vSideX;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uHalf, smoothstep(-0.002, 0.002, vSideX));')
  }
  mat.customProgramCacheKey = () => `deform-${half ? 'half' : 'plain'}`
  return mat
}

/** 머리카락 재질. mix는 끝 색을 어디에 섞을지: 끝, 반쪽, 브릿지, 안쪽, 앞머리 */
export function hairMaterial(root: string, tip: string, gloss: number, mix = 'tip') {
  const mat = vinyl('#ffffff', gloss, { vertexColors: true })
  const a = new THREE.Color(root), b = new THREE.Color(tip)
  const at = (u: number, t: number, x: number, y: number) => {
    const az = Math.abs(u - 0.5) * 2 // 정면 0, 뒤 1
    if (mix === 'half') return x > 0 ? 1 : 0
    if (mix === 'streak') return Math.cos(u * Math.PI * 2 * 7) > 0.62 ? 1 : 0
    if (mix === 'front') return az < 0.3 ? 1 - Math.max(0, (az - 0.24) / 0.06) : 0
    if (mix === 'low') return Math.min(1, Math.max(0, (-0.16 - y) / 0.07))
    return Math.min(1, Math.max(0, (t - 0.35) / 0.6))
  }
  const paint = (g: THREE.BufferGeometry) => {
    const uv = g.attributes.uv, pos = g.attributes.position, n = uv.count, col = new Float32Array(n * 3), c = new THREE.Color()
    for (let i = 0; i < n; i++) c.copy(a).lerp(b, at(uv.getX(i), uv.getY(i), pos.getX(i), pos.getY(i))).toArray(col, i * 3)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }
  return { mat, paint }
}

export function patternTexture(kind: string, base: string, mark: string, scale: number) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const c = cv.getContext('2d')!
  c.fillStyle = base; c.fillRect(0, 0, 128, 128); c.fillStyle = mark
  if (kind === 'stripe') c.fillRect(0, 0, 128, 52)
  if (kind === 'dot') for (const [x, y] of [[32, 32], [96, 96]]) { c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill() }
  if (kind === 'check') { c.globalAlpha = 0.5; c.fillRect(0, 0, 64, 128); c.fillRect(0, 0, 128, 64) }
  if (kind === 'pin') for (const x of [16, 80]) c.fillRect(x, 0, 12, 128)
  if (kind === 'gingham') { c.globalAlpha = 0.45; for (const i of [0, 64]) { c.fillRect(i, 0, 32, 128); c.fillRect(0, i, 128, 32) } }
  if (kind === 'heart' || kind === 'star' || kind === 'flower') for (const [x, y] of [[32, 32], [96, 96]]) {
    // 캔버스는 아래가 +라서 뒤집어 그린다.
    c.save(); c.translate(x, y); c.scale(1, -1)
    if (kind === 'heart') { heart(c as Ctx, 0, 0, 13); c.fill() } else if (kind === 'star') { star(c as Ctx, 0, 0, 19); c.fill() }
    else { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; oval(c as Ctx, Math.sin(a) * 10, Math.cos(a) * 10, 8, 8); c.fill() } c.fillStyle = base; oval(c as Ctx, 0, 0, 5, 5); c.fill(); c.fillStyle = mark }
    c.restore()
  }
  if (kind === 'argyle') { c.globalAlpha = 0.55; for (const [x, y] of [[32, 64], [96, 0], [96, 128]]) { c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x + 30, y); c.lineTo(x, y + 60); c.lineTo(x - 30, y); c.fill() } }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8
  const k = 1 / scale
  t.repeat.set(Math.max(2, Math.round(14 * k)), 7 * k)
  return t
}
