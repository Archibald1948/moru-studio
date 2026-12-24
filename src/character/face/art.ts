import { bool, num, str, type Spec } from '../params'
import type { Ctx } from './draw'

const cache = new Map<string, { img: HTMLImageElement; ready: Promise<void>; ok: boolean; settled: boolean }>()
function load(url: string) {
  let hit = cache.get(url)
  if (!hit) {
    const img = new Image(); img.src = url
    const item = { img, ok: false, settled: false, ready: Promise.resolve() }
    item.ready = img.decode().then(() => { item.ok = true }, () => {}).then(() => { item.settled = true })
    cache.set(url, item); if (cache.size > 24) cache.delete(cache.keys().next().value!)
    hit = item
  }
  return hit
}
/** 그림을 아직 읽는 중이면 기다릴 약속을, 다 읽었으면(실패 포함) null을 준다. */
export function artPending(s: Spec) { const url = str(s, 'makeup.art'); if (!url) return null; const a = load(url); return a.settled ? null : a.ready }

export function drawArt(c: Ctx, s: Spec, over: boolean) {
  const url = str(s, 'makeup.art')
  if (!url || bool(s, 'makeup.artOver') !== over) return
  const { img, ok } = load(url)
  if (!ok) return
  const size = num(s, 'makeup.artSize'), k = size / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k
  c.save(); c.globalAlpha = num(s, 'makeup.artAlpha')
  for (const d of bool(s, 'makeup.artMirror') ? [1, -1] : [1]) {
    c.save(); c.scale(d, 1); c.translate(num(s, 'makeup.artX'), num(s, 'makeup.artY')); c.rotate(-num(s, 'makeup.artTurn')); c.scale(1, -1)
    c.drawImage(img, -w / 2, -h / 2, w, h); c.restore()
  }
  c.restore()
}
