// MediaPipe 실행 파일과 얼굴 모델을 public/에 둡니다. 실행 중에는 외부로 요청하지 않습니다.
import { cp, mkdir, stat, writeFile } from 'node:fs/promises'

const out = new URL('../public/mediapipe/', import.meta.url)
const wasm = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url)
const model = new URL('face_landmarker.task', out)
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task'

await mkdir(out, { recursive: true })
// 얼굴 추적에 쓰는 vision_wasm_* 파일만 복사합니다.
await cp(wasm, new URL('wasm/', out), { recursive: true, filter: (src) => !/\.\w+$/.test(src) || src.includes('vision_wasm') })

const exists = await stat(model).then((s) => s.size > 1_000_000, () => false)
if (!exists) {
  const res = await fetch(MODEL_URL)
  if (!res.ok) throw new Error(`얼굴 모델을 받지 못했습니다: HTTP ${res.status}`)
  await writeFile(model, Buffer.from(await res.arrayBuffer()))
}
console.log('MediaPipe 준비 완료')
