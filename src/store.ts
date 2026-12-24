import { create } from 'zustand'
import { PARAMS, type GroupId, type Spec, type Value } from './character/params'
import { randomize } from './character/random'
import { completeSpec, sanitizeValue } from './character/spec'
import { STARTERS } from './character/starters'
import { lookOf, sanitizeLook, sanitizeStage, type Look, type StageSettings } from './stage/settings'
import type { Cut } from './stage/shots'
import type { CameraProblem } from './tracking/webcam'

export interface Saved { id: string; name: string; spec: Spec; at: number; look?: Look }
export type Tab = GroupId | 'stage' | 'shoot' | 'track' | 'library'
export type CameraState = 'off' | 'loading' | 'calibrating' | 'on' | 'lost' | 'error'
export type VoiceState = 'off' | 'loading' | 'on'
/** look은 장면까지 함께 바뀐 순간에만 남긴다. */
interface Snapshot { name: string; spec: Spec; look?: Look }

const DRAFT = 'moru.draft', SAVED = 'moru.saved', STAGE = 'moru.stage', WITH_LOOK = 'moru.withLook'
function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T } catch { return fallback }
}
const store = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); return true } catch { return false } }

const draft = load<Partial<Snapshot> & { id?: string }>(DRAFT, {})
const HISTORY = 120
let lastKey = '', lastAt = 0

interface State extends Omit<Snapshot, 'look'> {
  currentId?: string
  past: Snapshot[]; future: Snapshot[]
  locked: Set<GroupId>
  tab: Tab; ghost: boolean; notice: string
  saved: Saved[]; stage: StageSettings
  camera: CameraState; problem: CameraProblem | null; expression: string; voice: VoiceState
  /** 저장한 캐릭터를 열 때 배경과 조명도 함께 되살릴지 */
  withLook: boolean
  set: (key: string, v: Value) => void
  /** 여러 항목을 한 단계로 바꾼다. */
  apply: (patch: Spec) => void
  resetGroup: (g: GroupId) => void
  replace: (name: string, spec: Spec, id?: string, look?: Look) => void
  rename: (name: string) => void
  random: () => void
  undo: () => void; redo: () => void
  toggleLock: (g: GroupId) => void
  setWithLook: (on: boolean) => void
  /** i번 카메라의 구도나 각도를 바꾼다. */
  setCut: (i: number, p: Partial<Cut>) => void
  setStage: (p: Partial<StageSettings>) => void
  save: () => void; remove: (id: string) => void
  say: (notice: string) => void
}

export const useStore = create<State>((set, get) => {
  /** 되돌리기 기록을 남긴다. 슬라이더를 끄는 동안의 연속 변경은 하나로 묶는다. */
  const change = (next: Partial<State>, key = '', look?: Look) => {
    const { name, spec, past } = get(), now = Date.now()
    const merge = key !== '' && key === lastKey && now - lastAt < 700
    lastKey = key; lastAt = now
    set({ ...next, future: [], past: merge ? past : [...past.slice(-HISTORY + 1), { name, spec, look }] })
  }
  /** 되돌리기와 다시 하기: 장면이 함께 바뀐 단계였다면 장면도 돌려놓는다. */
  const step = (to: Snapshot) => {
    const { name, spec, stage } = get(); lastKey = ''
    return { next: { name: to.name, spec: to.spec, ...(to.look && { stage: { ...stage, ...to.look } }) }, now: { name, spec, look: to.look && lookOf(stage) } }
  }
  return {
    name: draft.name ?? STARTERS[0].name, spec: completeSpec(draft.spec ?? STARTERS[0].spec), currentId: draft.id,
    past: [], future: [], locked: new Set(), tab: 'head', ghost: false, notice: '',
    saved: load<Saved[]>(SAVED, []).map((s) => ({ ...s, spec: completeSpec(s.spec), look: sanitizeLook(s.look) })),
    stage: sanitizeStage(load<unknown>(STAGE, {})), withLook: load<boolean>(WITH_LOOK, true),
    camera: 'off', problem: null, expression: 'neutral', voice: 'off',
    set: (key, v) => {
      const ok = sanitizeValue(key, v)
      if (ok !== undefined && ok !== get().spec[key]) change({ spec: { ...get().spec, [key]: ok } }, key)
    },
    apply: (patch) => {
      const ok = Object.entries(patch).flatMap(([k, v]) => { const x = sanitizeValue(k, v); return x === undefined ? [] : [[k, x] as const] })
      if (ok.some(([k, v]) => get().spec[k] !== v)) change({ spec: { ...get().spec, ...Object.fromEntries(ok) } })
    },
    resetGroup: (g) => change({ spec: { ...get().spec, ...Object.fromEntries(PARAMS.filter((p) => p.group === g).map((p) => [p.key, p.def])) } }),
    replace: (name, spec, id, look) => {
      const { stage, withLook } = get()
      if (look && withLook) change({ name, spec, currentId: id, stage: { ...stage, ...look } }, '', lookOf(stage))
      else change({ name, spec, currentId: id })
    },
    rename: (name) => change({ name: name.slice(0, 24) }, 'name'),
    random: () => change({ spec: randomize(get().spec, get().locked) }),
    undo: () => { const { past, future } = get(), p = past.at(-1); if (p) { const { next, now } = step(p); set({ ...next, past: past.slice(0, -1), future: [now, ...future] }) } },
    redo: () => { const { past, future } = get(), f = future[0]; if (f) { const { next, now } = step(f); set({ ...next, future: future.slice(1), past: [...past, now] }) } },
    toggleLock: (g) => { const s = new Set(get().locked); if (!s.delete(g)) s.add(g); set({ locked: s }) },
    setWithLook: (withLook) => { store(WITH_LOOK, withLook); set({ withLook }) },
    setCut: (i, p) => { const { stage } = get(); set({ stage: { ...stage, cuts: stage.cuts.map((c, n) => (n === i ? { ...c, ...p } : c)) } }) },
    setStage: (p) => set({ stage: { ...get().stage, ...p } }),
    save: () => {
      const { name, spec, saved, currentId, stage } = get()
      // 같은 캐릭터라도 이름을 바꾸면 새로 저장해 원본을 지킨다.
      const old = saved.find((s) => s.id === currentId && s.name === name)
      const item: Saved = { id: old?.id ?? crypto.randomUUID(), name: name.trim() || '이름 없음', spec, at: Date.now(), look: lookOf(stage) }
      const next = [item, ...saved.filter((s) => s.id !== item.id)]
      if (!store(SAVED, next)) { get().say('저장 공간이 부족합니다. 파일로 내보내 주세요.'); return }
      set({ saved: next, currentId: item.id, name: item.name }); get().say(old ? '저장한 캐릭터를 갱신했습니다.' : '보관함에 저장했습니다.')
    },
    remove: (id) => { const next = get().saved.filter((s) => s.id !== id); store(SAVED, next); set({ saved: next }) },
    say: (notice) => { set({ notice }); setTimeout(() => { if (get().notice === notice) set({ notice: '' }) }, 2600) },
  }
})

let timer = 0
useStore.subscribe((s, p) => {
  if (s.spec !== p.spec || s.name !== p.name || s.currentId !== p.currentId) {
    clearTimeout(timer); timer = window.setTimeout(() => { const n = useStore.getState(); store(DRAFT, { name: n.name, spec: n.spec, id: n.currentId }) }, 300)
  }
  if (s.stage !== p.stage) store(STAGE, s.stage)
})
