import { ArrowUUpLeftIcon, ArrowUUpRightIcon, DiceFiveIcon, FloppyDiskIcon } from '@phosphor-icons/react'
import { useStore } from '../store'

export function TopBar() {
  const { name, rename, undo, redo, random, save } = useStore.getState()
  const current = useStore((s) => s.name), canUndo = useStore((s) => s.past.length > 0), canRedo = useStore((s) => s.future.length > 0)
  return (
    <header className="top">
      <h1>모루 스튜디오</h1>
      <input className="name" value={current ?? name} maxLength={24} aria-label="캐릭터 이름" onChange={(e) => rename(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <div className="top-actions">
        <button type="button" className="icon" aria-label="되돌리기" title="되돌리기 (⌘Z)" disabled={!canUndo} onClick={undo}><ArrowUUpLeftIcon size={20} /></button>
        <button type="button" className="icon" aria-label="다시 하기" title="다시 하기 (⇧⌘Z)" disabled={!canRedo} onClick={redo}><ArrowUUpRightIcon size={20} /></button>
        <button type="button" className="button" onClick={random} title="자물쇠로 잠근 부위는 그대로 둡니다"><DiceFiveIcon size={20} /><span>섞기</span></button>
        <button type="button" className="button primary" onClick={save}><FloppyDiskIcon size={20} /><span>저장</span></button>
      </div>
    </header>
  )
}
