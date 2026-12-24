import type { FaceLandmarker } from '@mediapipe/tasks-vision'
import type { RawFrame } from './signals'

export type CameraProblem = 'denied' | 'missing' | 'busy' | 'model' | 'unknown'
export class CameraError extends Error { constructor(readonly kind: CameraProblem) { super(kind) } }

/** 웹캠 → 표정 원본 값. 영상은 이 탭 안에서만 처리하고 저장하거나 보내지 않는다. */
export class Webcam {
  readonly video = document.createElement('video')
  private stream: MediaStream | null = null
  private landmarker: FaceLandmarker | null = null
  private lastTime = -1; private stamp = 0; private closed = false
  onEnded: (() => void) | null = null
  constructor() { this.video.playsInline = true; this.video.muted = true
    // 화면에서 떼어 내면 브라우저가 영상을 멈춘다. 내 모습을 숨겨도 추적이 이어지게 다시 튼다.
    this.video.addEventListener('pause', () => { if (!this.closed && this.stream) void this.video.play().catch(() => {}) })
  }

  async start(deviceId?: string) {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 60 }, ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }) },
      })
    } catch (e) {
      const n = (e as DOMException).name
      throw new CameraError(n === 'NotAllowedError' ? 'denied' : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'missing' : n === 'NotReadableError' ? 'busy' : 'unknown')
    }
    if (this.closed) { this.stop(); return }
    this.stream.getVideoTracks()[0].addEventListener('ended', () => this.onEnded?.())
    this.video.srcObject = this.stream
    await this.video.play()
    if (this.landmarker) return
    try {
      const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision')
      const files = await FilesetResolver.forVisionTasks('/mediapipe/wasm')
      const make = (delegate: 'GPU' | 'CPU') => FaceLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: '/mediapipe/face_landmarker.task', delegate },
        runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
      })
      const lm = await make('GPU').catch(() => make('CPU'))
      if (this.closed) lm.close(); else this.landmarker = lm
    } catch (e) { console.error(e); this.stop(); throw new CameraError('model') }
  }

  /** 새 영상 프레임이 없으면 undefined, 얼굴이 안 보이면 null */
  read(): RawFrame | null | undefined {
    const v = this.video
    if (!this.landmarker || v.readyState < 2 || v.currentTime === this.lastTime) return undefined
    this.lastTime = v.currentTime
    this.stamp = Math.max(this.stamp + 1, performance.now())
    const r = this.landmarker.detectForVideo(v, this.stamp)
    const b = r.faceBlendshapes?.[0], m = r.facialTransformationMatrixes?.[0]
    if (!b || !m) return null
    return { shapes: Object.fromEntries(b.categories.map((c) => [c.categoryName, c.score])), matrix: m.data }
  }

  stop() {
    this.closed = true
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = null; this.video.srcObject = null
    this.landmarker?.close(); this.landmarker = null
  }
}
export const listCameras = async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput')
