import { create } from 'zustand'
import { PARAMS, type GroupId, type Spec, type Value } from './character/params'
import { completeSpec, randomize, sanitizeValue, STARTERS } from './character/spec'
import { defaultStage, type StageSettings } from './stage/scene'
import type { CameraProblem } from './tracking/webcam'

export interface Saved { id: string; name: string; spec: Spec; at: number }
export type Tab = GroupId | 'stage' | 'library'
export type CameraState = 'off' | 'loading' | 'calibrating' | 'on' | 'lost' | 'error'
interface Snapshot { name: string; spec: Spec }

const DRAFT = 'moru.draft', SAVED = 'moru.saved', STAGE = 'moru.stage'
function load<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T } catch { return fallback }
}
const store = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); return true } catch { return false } }

const draft = load<Partial<Snapshot> & { id?: string }>(DRAFT, {})
const HISTORY = 120
let lastKey = '', lastAt = 0

interface State extends Snapshot {
  currentId?: string
  past: Snapshot[]; future: Snapshot[]
  locked: Set<GroupId>
  tab: Tab; ghost: boolean; notice: string
  saved: Saved[]; stage: StageSettings
  camera: CameraState; problem: CameraProblem | null; expression: string
  set: (key: string, v: Value) => void
  /** 여러 항목을 한 단계로 바꾼다. */
  apply: (patch: Spec) => void
  resetGroup: (g: GroupId) => void
  replace: (name: string, spec: Spec, id?: string) => void
  rename: (name: string) => void
  random: () => void
  undo: () => void; redo: () => void
  toggleLock: (g: GroupId) => void
  setStage: (p: Partial<StageSettings>) => void
  save: () => void; remove: (id: string) => void
  say: (notice: string) => void
}

export const useStore = create<State>((set, get) => {
  /** 되돌리기 기록을 남긴다. 슬라이더를 끄는 동안의 연속 변경은 하나로 묶는다. */
  const change = (next: Partial<State>, key = '') => {
    const { name, spec, past } = get(), now = Date.now()
    const merge = key !== '' && key === lastKey && now - lastAt < 700
    lastKey = key; lastAt = now
    set({ ...next, future: [], past: merge ? past : [...past.slice(-HISTORY + 1), { name, spec }] })
  }
  return {
    name: draft.name ?? STARTERS[0].name, spec: completeSpec(draft.spec ?? STARTERS[0].spec), currentId: draft.id,
    past: [], future: [], locked: new Set(), tab: 'head', ghost: false, notice: '',
    saved: load<Saved[]>(SAVED, []).map((s) => ({ ...s, spec: completeSpec(s.spec) })),
    stage: { ...defaultStage(), ...load<Partial<StageSettings>>(STAGE, {}) },
    camera: 'off', problem: null, expression: 'neutral',
    set: (key, v) => {
      const ok = sanitizeValue(key, v)
      if (ok !== undefined && ok !== get().spec[key]) change({ spec: { ...get().spec, [key]: ok } }, key)
    },
    apply: (patch) => {
      const ok = Object.entries(patch).flatMap(([k, v]) => { const x = sanitizeValue(k, v); return x === undefined ? [] : [[k, x] as const] })
      if (ok.some(([k, v]) => get().spec[k] !== v)) change({ spec: { ...get().spec, ...Object.fromEntries(ok) } })
    },
    resetGroup: (g) => change({ spec: { ...get().spec, ...Object.fromEntries(PARAMS.filter((p) => p.group === g).map((p) => [p.key, p.def])) } }),
    replace: (name, spec, id) => change({ name, spec, currentId: id }),
    rename: (name) => change({ name: name.slice(0, 24) }, 'name'),
    random: () => change({ spec: randomize(get().spec, get().locked) }),
    undo: () => { const { past, future, name, spec } = get(), p = past.at(-1); lastKey = ''; if (p) set({ ...p, past: past.slice(0, -1), future: [{ name, spec }, ...future] }) },
    redo: () => { const { past, future, name, spec } = get(), f = future[0]; lastKey = ''; if (f) set({ ...f, future: future.slice(1), past: [...past, { name, spec }] }) },
    toggleLock: (g) => { const s = new Set(get().locked); if (!s.delete(g)) s.add(g); set({ locked: s }) },
    setStage: (p) => set({ stage: { ...get().stage, ...p } }),
    save: () => {
      const { name, spec, saved, currentId } = get()
      // 같은 캐릭터라도 이름을 바꾸면 새로 저장해 원본을 지킨다.
      const old = saved.find((s) => s.id === currentId && s.name === name)
      const item: Saved = { id: old?.id ?? crypto.randomUUID(), name: name.trim() || '이름 없음', spec, at: Date.now() }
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
