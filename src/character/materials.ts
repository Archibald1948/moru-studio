import * as THREE from 'three'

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

/** 뿌리에서 끝으로 색이 넘어가는 머리카락 재질 */
export function hairMaterial(root: string, tip: string, gloss: number) {
  const mat = vinyl('#ffffff', gloss, { vertexColors: true })
  const a = new THREE.Color(root), b = new THREE.Color(tip)
  const paint = (g: THREE.BufferGeometry) => {
    const uv = g.attributes.uv, n = uv.count, col = new Float32Array(n * 3), c = new THREE.Color()
    for (let i = 0; i < n; i++) {
      const t = uv.getY(i)
      c.copy(a).lerp(b, Math.min(1, Math.max(0, (t - 0.35) / 0.6)))
      c.toArray(col, i * 3)
    }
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
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8
  const k = 1 / scale
  t.repeat.set(Math.max(2, Math.round(14 * k)), 7 * k)
  return t
}
