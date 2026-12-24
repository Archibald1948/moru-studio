import * as THREE from 'three'
import { Character } from '../character/character'
import { artPending } from '../character/face/art'
import type { Spec } from '../character/params'
import { EXPRESSIONS, neutralPose } from '../tracking/pose'
import { Lighting, makeRenderer, placeCamera } from './scene'
import type { View } from './shots'

/** 선택지마다 실제 캐릭터를 작게 그려 보여 준다. 렌더러 하나가 차례대로 처리하고 결과를 기억한다. */
const SIZE = 144
interface Job { key: string; spec: Spec; view: View; expression?: string; done: ((url: string) => void)[] }
const cache = new Map<string, string>(), queue = new Map<string, Job>()
let rig: { r: THREE.WebGLRenderer; l: Lighting; c: Character; cam: THREE.PerspectiveCamera } | null = null
let running = false

function run() {
  const job = queue.values().next().value
  if (!job) { running = false; return }
  const wait = artPending(job.spec)
  if (wait) { void wait.then(() => setTimeout(run, 0)); return }
  queue.delete(job.key)
  if (!rig) {
    const canvas = document.createElement('canvas'); const r = makeRenderer(canvas, false); r.setSize(SIZE, SIZE, false)
    const l = new Lighting(r, 0); l.apply('soft', 1.05, 0.4)
    const c = new Character(job.spec, 0.5); l.scene.add(c.root); rig = { r, l, c, cam: new THREE.PerspectiveCamera() }
  }
  rig.c.setSpec(job.spec)
  rig.c.setPose({ ...neutralPose(), ...EXPRESSIONS.find((e) => e.id === job.expression)?.pose }, 0)
  placeCamera(rig.cam, job.view, 1); rig.r.render(rig.l.scene, rig.cam)
  const url = rig.r.domElement.toDataURL('image/webp', 0.86)
  cache.set(job.key, url); if (cache.size > 400) cache.delete(cache.keys().next().value!)
  job.done.forEach((f) => f(url))
  setTimeout(run, 4)
}

/** 그림처럼 긴 값은 번호로 바꿔 열쇠가 커지지 않게 한다. */
const ids = new Map<string, number>()
const short = (v: unknown) => { if (typeof v !== 'string' || v.length < 64) return v; if (!ids.has(v)) ids.set(v, ids.size); return `#${ids.get(v)}` }

export function requestThumb(spec: Spec, view: View, done: (url: string) => void, expression?: string) {
  const key = Object.values(spec).map(short).join('|') + JSON.stringify(view) + (expression ?? '')
  const hit = cache.get(key)
  if (hit) { done(hit); return () => {} }
  const job = queue.get(key) ?? { key, spec, view, expression, done: [] }
  job.done.push(done); queue.set(key, job)
  if (!running) { running = true; setTimeout(run, 0) }
  return () => { job.done = job.done.filter((f) => f !== done); if (!job.done.length) queue.delete(key) }
}
