import { create } from 'zustand'
import { useStore } from '../store'
import type { Pose } from '../tracking/pose'
import { allTakes, dropTake, putTake } from './db'
import { Recorder, sampleTake, type Take } from './take'

interface DeckState { mode: 'idle' | 'recording' | 'playing'; takes: Take[]; current: string; loop: boolean; seconds: number }
export const useDeck = create<DeckState>(() => ({ mode: 'idle', takes: [], current: '', loop: false, seconds: 0 }))

let recorder: Recorder | null = null, playing: Take | null = null, clock = 0
const say = (m: string) => useStore.getState().say(m)
/** 화면에 보이는 시간은 1초 단위로만 바꿔 매 프레임 다시 그리지 않는다. */
const show = (t: number) => { const s = Math.floor(t); if (useDeck.getState().seconds !== s) useDeck.setState({ seconds: s }) }

export async function loadTakes() {
  try { const takes = (await allTakes()).sort((a, b) => b.at - a.at); useDeck.setState({ takes, current: takes[0]?.id ?? '' }) }
  catch (e) { console.error(e); say('저장된 표정 기록을 불러오지 못했습니다.') }
}
export function startRecording() { stopTake(); recorder = new Recorder(); useDeck.setState({ mode: 'recording', seconds: 0 }) }
export function stopTake() {
  playing = null
  const done = recorder; recorder = null
  useDeck.setState({ mode: 'idle', seconds: 0 })
  if (!done || done.seconds < 0.3) return
  const { takes } = useDeck.getState()
  const top = Math.max(0, ...takes.map((t) => Number(/^기록 (\d+)$/.exec(t.name)?.[1] ?? 0)))
  const take = done.finish(`기록 ${top + 1}`)
  useDeck.setState({ takes: [take, ...takes], current: take.id })
  putTake(take).then(() => say('표정 기록을 저장했습니다.'), (e) => { console.error(e); say('기록을 저장하지 못했습니다. 이 창을 닫으면 사라집니다.') })
}
export function playTake(id = useDeck.getState().current) {
  const take = useDeck.getState().takes.find((t) => t.id === id)
  if (!take) return
  stopTake(); playing = take; clock = 0; useDeck.setState({ mode: 'playing', current: id, seconds: 0 })
}
export function removeTake(id: string) {
  if (playing?.id === id) stopTake()
  const takes = useDeck.getState().takes.filter((t) => t.id !== id)
  useDeck.setState((s) => ({ takes, current: s.current === id ? (takes[0]?.id ?? '') : s.current }))
  dropTake(id).catch((e) => { console.error(e); say('기록을 지우지 못했습니다.') })
}

/** 매 프레임 불린다. 녹화 중이면 표정을 담고, 재생 중이면 기록된 표정으로 바꿔 돌려준다. */
export function deckStep(live: Pose, dt: number): Pose {
  if (recorder) { recorder.add(live, dt); show(recorder.seconds); if (recorder.full) stopTake() }
  if (!playing) return live
  const take = playing
  if (clock > take.seconds) { if (!useDeck.getState().loop) { stopTake(); return live } clock = 0 }
  const p = sampleTake(take, clock); show(clock); clock += dt
  return p
}
