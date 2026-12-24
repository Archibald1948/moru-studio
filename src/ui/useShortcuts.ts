import { useEffect } from 'react'
import { useStore } from '../store'
import { SHOTS } from '../stage/shots'
import { playTake, startRecording, stopTake, useDeck } from '../takes/deck'
import { EXPRESSIONS } from '../tracking/pose'

const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.matches('input:not([type=range]):not([type=color]), select, textarea')

/** 되돌리기, 캐릭터만 보기, 표정, 카메라 각도, 표정 기록 단축키 */
export function useShortcuts() {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = useStore.getState()
      if (isTyping(e)) return
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) s.redo(); else s.undo(); return }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'KeyH') useStore.setState({ ghost: !s.ghost })
      if (e.key === 'Escape' && s.ghost) useStore.setState({ ghost: false })
      if (e.repeat) return
      const mode = useDeck.getState().mode
      if (e.code === 'KeyR') { if (mode === 'recording') stopTake(); else startRecording(); return }
      if (e.code === 'KeyP') { if (mode === 'playing') stopTake(); else if (mode === 'idle') playTake(); return }
      const digit = Number(/^Digit(\d)$/.exec(e.code)?.[1] ?? 0)
      if (e.shiftKey && digit) { const shot = SHOTS[digit - 1]; if (shot) s.setCut(0, shot.orbit); return }
      const n = Number(e.key)
      if (n >= 1 && n <= EXPRESSIONS.length) useStore.setState({ expression: EXPRESSIONS[n - 1].id })
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [])
}
