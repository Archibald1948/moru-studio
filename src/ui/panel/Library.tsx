import { DownloadSimpleIcon, ImageIcon, UploadSimpleIcon } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { parseFile, toFile } from '../../character/spec'
import { STARTERS } from '../../character/starters'
import type { Engine } from '../../stage/engine'
import { lookOf } from '../../stage/settings'
import { FRAMES } from '../../stage/shots'
import { useStore } from '../../store'
import { DeleteButton } from '../controls/DeleteButton'
import { Switch } from '../controls/Switch'
import { Thumb } from '../controls/Thumb'

const download = (blob: Blob, name: string) => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export function Library({ engine }: { engine: Engine | null }) {
  const saved = useStore((s) => s.saved), withLook = useStore((s) => s.withLook), { setWithLook, replace, remove, say } = useStore.getState()
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const exportFile = () => { const { name, spec, stage } = useStore.getState(); download(new Blob([JSON.stringify(toFile(name, spec, lookOf(stage)), null, 2)], { type: 'application/json' }), `${name.replace(/[\\/:*?"<>|]/g, '_') || '캐릭터'}.moru.json`) }
  const importFile = async (f?: File) => {
    if (!f) return
    try { const c = parseFile(await f.text()); replace(c.name, c.spec, undefined, c.look); setError(''); say(`${c.name} 캐릭터를 불러왔습니다.`) } catch (e) { setError((e as Error).message) }
  }
  return (
    <>
      <header className="panel-head"><h2>보관함</h2></header>
      <section className="block"><h3>저장한 캐릭터</h3>
        {saved.length ? <div className="cards">{saved.map((s) => (
          <div key={s.id} className="card">
            <button type="button" className="tile" onClick={() => replace(s.name, s.spec, s.id, s.look)}><Thumb spec={s.spec} view={FRAMES.bust} /><span>{s.name}</span></button>
            <DeleteButton onDelete={() => remove(s.id)} />
          </div>))}</div> : <p className="hint">위쪽 저장 버튼을 누르면 지금 캐릭터가 배경, 조명과 함께 여기에 담깁니다.</p>}
        <Switch label="배경과 조명도 함께 불러오기" on={withLook} onChange={setWithLook} />
      </section>
      <section className="block"><h3>시작 캐릭터</h3>
        <div className="cards">{STARTERS.map((s) => <button key={s.name} type="button" className="tile" onClick={() => replace(s.name, s.spec)}><Thumb spec={s.spec} view={FRAMES.bust} /><span>{s.name}</span></button>)}</div>
      </section>
      <section className="block"><h3>파일</h3>
        <div className="stack">
          <button type="button" className="button" onClick={exportFile}><DownloadSimpleIcon size={18} /><span>캐릭터 내보내기</span></button>
          <button type="button" className="button" onClick={() => file.current?.click()}><UploadSimpleIcon size={18} /><span>캐릭터 불러오기</span></button>
          <button type="button" className="button" disabled={!engine} onClick={async () => { const b = await engine!.snapshot(); if (b) download(b, `${useStore.getState().name}.png`) }}><ImageIcon size={18} /><span>배경 없는 그림 저장</span></button>
        </div>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = '' }} />
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    </>
  )
}
