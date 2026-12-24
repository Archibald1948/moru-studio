import { useEffect, useRef, useState } from 'react'
import { Engine } from '../stage/engine'
import { FOCUS } from '../stage/scene'
import { useStore } from '../store'
import { loadTakes } from '../takes/deck'
import { Panel } from './panel/Panel'
import { CameraStatus } from './CameraStatus'
import { Performer } from './Performer'
import { PrompterWindow } from './prompter/PrompterWindow'
import { SelfView } from './SelfView'
import { TopBar } from './TopBar'
import { useShortcuts } from './useShortcuts'

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [engine, setEngine] = useState<Engine | null>(null)
  const [failed, setFailed] = useState(false)
  const ghost = useStore((s) => s.ghost), stage = useStore((s) => s.stage), notice = useStore((s) => s.notice), tab = useStore((s) => s.tab)

  useEffect(() => {
    let e: Engine
    try { e = new Engine(canvas.current!) } catch (err) { console.error(err); setFailed(true); return }
    setEngine(e)
    if (import.meta.env.DEV) Object.assign(window, { moru: { engine: e, store: useStore } })
    return () => e.dispose()
  }, [])
  useEffect(() => { void loadTakes() }, [])
  useShortcuts()

  const bg = { color: stage.color, fade: stage.color, set: stage.color, green: '#00b140', blue: '#0047bb' }[stage.background]
  const split = !ghost && tab in FOCUS && tab !== 'expr' ? 1 : stage.split
  return (
    <div className="app" data-ghost={ghost}>
      {!ghost && <TopBar />}
      <main className="stage" data-fade={stage.background === 'fade'} style={{ '--bg': bg } as React.CSSProperties}>
        <canvas ref={canvas} aria-label="캐릭터 미리보기. 끌어서 돌리고 휠로 확대합니다." />
        {split > 1 && <i className="split" data-split={split} aria-hidden />}
        {failed && <p className="fatal">이 브라우저에서는 3D 화면을 열 수 없습니다. 크롬 최신 버전에서 하드웨어 가속을 켜고 다시 열어 주세요.</p>}
        {engine && <SelfView engine={engine} />}
        {!ghost && <CameraStatus />}
        {ghost && <button type="button" className="leave" onClick={() => useStore.setState({ ghost: false })}>편집으로 돌아가기 (H)</button>}
        <p className="toast" role="status" data-on={!!notice && !ghost}>{notice}</p>
      </main>
      {!ghost && <Performer engine={engine} />}
      {!ghost && <Panel engine={engine} />}
      <PrompterWindow />
    </div>
  )
}
