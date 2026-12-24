import { ArrowLineUpIcon, PauseIcon, PlayIcon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { closePrompter, usePrompter } from './store'

export function PrompterWindow() {
  const win = usePrompter((s) => s.win)
  // 스튜디오를 닫으면 대본 창도 함께 닫는다.
  useEffect(() => { addEventListener('pagehide', closePrompter); return () => removeEventListener('pagehide', closePrompter) }, [])
  return win && createPortal(<Page win={win} />, win.document.body)
}

function Page({ win }: { win: Window }) {
  const { text, speed, size, flip, playing, restart } = usePrompter()
  const box = useRef<HTMLDivElement>(null)
  const toggle = () => usePrompter.setState((s) => ({ playing: !s.playing }))
  useEffect(() => { box.current!.scrollTop = 0 }, [restart])
  useEffect(() => {
    if (!playing) return
    const el = box.current!
    let raf = 0, last = 0, at = el.scrollTop
    const step = (ms: number) => {
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0; last = ms
      if (Math.abs(el.scrollTop - at) > 2) at = el.scrollTop // 손으로 넘긴 자리에서 이어 간다.
      at += speed * size * 1.6 * dt; el.scrollTop = at
      if (at >= el.scrollHeight - el.clientHeight - 1) { usePrompter.setState({ playing: false }); return }
      raf = win.requestAnimationFrame(step)
    }
    raf = win.requestAnimationFrame(step)
    return () => win.cancelAnimationFrame(raf)
  }, [playing, speed, size, win])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) toggle() } }
    win.addEventListener('keydown', key); return () => win.removeEventListener('keydown', key)
  }, [win])
  return (
    <div className="prompter">
      <div className="prompter-text" ref={box} data-flip={flip} style={{ fontSize: size }} tabIndex={0}><p>{text || '촬영 탭의 프롬프터에 대본을 적어 주세요.'}</p></div>
      <div className="prompter-bar">
        <button type="button" className="button primary" onClick={toggle}>{playing ? <PauseIcon size={18} weight="fill" /> : <PlayIcon size={18} weight="fill" />}<span>{playing ? '멈추기' : '넘기기'}</span></button>
        <button type="button" className="icon" aria-label="처음으로" title="처음으로" onClick={() => usePrompter.setState((s) => ({ restart: s.restart + 1 }))}><ArrowLineUpIcon size={20} /></button>
      </div>
    </div>
  )
}
