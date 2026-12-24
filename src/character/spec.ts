import { sanitizeLook, type Look } from '../stage/settings'
import { ART_LIMIT, PARAM_BY_KEY, defaultSpec, type Spec, type Value } from './params'

export const FORMAT = 'moru.character'
export const VERSION = 1
export interface CharacterFile { format: string; version: number; name: string; spec: Spec; look?: Look }

const HEX = /^#[0-9a-f]{6}$/i
const IMAGE = /^data:image\/(png|webp|jpeg);base64,[a-z0-9+/=]+$/i

/** 값 하나를 항목 정의에 맞춘다. 쓸 수 없는 값이면 undefined. */
export function sanitizeValue(key: string, v: unknown): Value | undefined {
  const p = PARAM_BY_KEY.get(key)
  if (!p) return undefined
  switch (p.type) {
    case 'num': return typeof v === 'number' && Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : undefined
    case 'color': return typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : undefined
    case 'choice': return p.options.some(([id]) => id === v) ? (v as string) : undefined
    case 'bool': return typeof v === 'boolean' ? v : undefined
    case 'image': return typeof v === 'string' && (v === '' || (v.length <= ART_LIMIT && IMAGE.test(v))) ? v : undefined
  }
}

/** 빠지거나 잘못된 항목은 기본값으로 채운다. 항목이 늘어난 뒤 예전 파일을 열어도 안전하다. */
export function completeSpec(partial: Record<string, unknown>): Spec {
  const out = defaultSpec()
  for (const [k, v] of Object.entries(partial)) {
    const ok = sanitizeValue(k, v)
    if (ok !== undefined) out[k] = ok
  }
  return out
}

export const toFile = (name: string, spec: Spec, look?: Look): CharacterFile => ({ format: FORMAT, version: VERSION, name, spec, look })

export function parseFile(text: string): CharacterFile {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('캐릭터 파일을 읽을 수 없습니다. JSON 형식이 아닙니다.') }
  const f = raw as Partial<CharacterFile> | null
  if (!f || f.format !== FORMAT || typeof f.spec !== 'object' || !f.spec) throw new Error('모루 스튜디오 캐릭터 파일이 아닙니다.')
  if (typeof f.version !== 'number' || f.version > VERSION) throw new Error('더 새로운 버전에서 만든 파일입니다. 앱을 업데이트해 주세요.')
  const name = typeof f.name === 'string' && f.name.trim() ? f.name.trim().slice(0, 24) : '이름 없음'
  return { format: FORMAT, version: VERSION, name, spec: completeSpec(f.spec), look: sanitizeLook(f.look) }
}
