import type { Pose } from './pose'

export interface Voice { level: number; bright: number }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** 소리 크기(dB) → 입 벌림 0~1. 방 소음과 목소리 크기를 스스로 익혀 조용할 때는 0을 지킨다. */
export class VoiceMeter {
  private floor = -60; private peak = -28
  level(db: number, dt: number) {
    db = clamp(db, -90, 0)
    // 바닥은 조용해지면 빨리 내려가고 시끄러워지면 천천히 올라간다. 말하는 동안 바닥이 따라 올라오지 않는다.
    this.floor += (db - this.floor) * (1 - Math.exp(-dt / (db < this.floor ? 0.15 : 9)))
    this.peak = Math.max(db, this.peak - dt * 1.5, this.floor + 22)
    const open = this.floor + 9
    return clamp((db - open) / (this.peak - open))
  }
}

/**
 * 목소리로 입을 보강한다. 카메라가 있으면 모양은 카메라가 정하고 벌어지는 순간만 앞당긴다.
 * lips는 카메라에서 최근에 입이 움직인 정도로, 입을 다문 채 들리는 주변 소리에 크게 벌어지지 않게 막는다.
 */
export function applyVoice(p: Pose, v: Voice, gain: number, lips: number | null): Pose {
  const level = clamp(v.level * gain)
  if (lips !== null) return { ...p, jaw: Math.max(p.jaw, level * 0.45 * (0.25 + 0.75 * clamp(lips))) }
  const wide = clamp((v.bright - 0.5) * 2) * level, round = clamp((0.5 - v.bright) * 2) * level
  return { ...p, jaw: Math.max(p.jaw, level * 0.62 * (1 - wide * 0.35)), stretch: Math.max(p.stretch, wide * 0.8), pucker: Math.max(p.pucker, round * 0.6) }
}

/** 마이크 → 소리 크기와 밝기. 소리는 이 탭 안에서만 읽고 저장하거나 보내지 않는다. */
export class Microphone {
  private stream: MediaStream | null = null; private context: AudioContext | null = null; private analyser: AnalyserNode | null = null
  private wave = new Float32Array(1024); private bands = new Uint8Array(512)
  private meter = new VoiceMeter(); private closed = false; private bright = 0.5
  onEnded: (() => void) | null = null

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false } })
    if (this.closed) { this.stop(); return }
    this.stream.getAudioTracks()[0].addEventListener('ended', () => this.onEnded?.())
    this.context = new AudioContext({ latencyHint: 'interactive' }); await this.context.resume()
    if (this.closed) { this.stop(); return }
    this.analyser = this.context.createAnalyser(); this.analyser.fftSize = 1024; this.analyser.smoothingTimeConstant = 0
    this.context.createMediaStreamSource(this.stream).connect(this.analyser)
  }

  read(dt: number): Voice | null {
    const a = this.analyser
    if (!a || !this.context) return null
    a.getFloatTimeDomainData(this.wave); a.getByteFrequencyData(this.bands)
    // 가장 최근 절반만 읽어 반응을 앞당긴다.
    let sum = 0; for (let i = 512; i < 1024; i++) sum += this.wave[i] ** 2
    const db = 10 * Math.log10(sum / 512 + 1e-9)
    const hz = this.context.sampleRate / 1024, band = (from: number, to: number) => { let s = 0; const i0 = Math.ceil(from / hz), i1 = Math.floor(to / hz); for (let i = i0; i <= i1; i++) s += this.bands[i]; return s / Math.max(1, i1 - i0 + 1) }
    // "이, 에"는 2kHz 위가, "오, 우"는 1kHz 아래가 강하다.
    const low = band(250, 1000), high = band(1800, 3200)
    if (low + high > 40) this.bright += (clamp(0.5 + (high / (low + high) - 0.4) * 2) - this.bright) * (1 - Math.exp(-dt / 0.04))
    return { level: this.meter.level(db, dt), bright: this.bright }
  }

  stop() {
    this.closed = true; this.stream?.getTracks().forEach((t) => t.stop()); void this.context?.close()
    this.stream = null; this.context = null; this.analyser = null
  }
}
