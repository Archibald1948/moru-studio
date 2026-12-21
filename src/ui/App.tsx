import {
  ArrowsOutSimpleIcon, ArrowUUpLeftIcon, ArrowUUpRightIcon, CrosshairIcon, DiceFiveIcon, DownloadSimpleIcon, EarIcon, EyeIcon, EyeglassesIcon, FloppyDiskIcon, FolderOpenIcon,
  ImageIcon, LampIcon, LockIcon, LockOpenIcon, MaskHappyIcon, PaintBrushIcon, ScissorsIcon, SmileyAngryIcon, SmileyBlankIcon, SmileyIcon, TShirtIcon, UploadSimpleIcon,
  VideoCameraIcon, VideoCameraSlashIcon, type Icon,
} from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { GROUPS, type GroupId } from '../character/params'
import { parseFile, STARTERS, toFile } from '../character/spec'
import { Engine } from '../stage/engine'
import { FRAMES, LIGHTS, type Framing, type LightId } from '../stage/scene'
import { useStore, type Tab } from '../store'
import { EXPRESSIONS } from '../tracking/pose'
import { listCameras, type CameraProblem } from '../tracking/webcam'
import { ColorField, GroupEditor, Range, Switch, Thumb } from './Controls'

const ICONS: Record<Tab, Icon> = {
  head: SmileyBlankIcon, eyes: EyeIcon, brows: SmileyAngryIcon, mouth: SmileyIcon, makeup: PaintBrushIcon, hair: ScissorsIcon, ears: EarIcon,
  outfit: TShirtIcon, acc: EyeglassesIcon, expr: MaskHappyIcon, stage: LampIcon, library: FolderOpenIcon,
}
const PROBLEMS: Record<CameraProblem, string> = {
  denied: '카메라 권한이 꺼져 있습니다. 주소창 왼쪽 설정에서 카메라를 허용한 뒤 다시 켜 주세요.',
  missing: '카메라를 찾지 못했습니다. 연결을 확인해 주세요.',
  busy: '다른 앱이 카메라를 쓰고 있습니다. 그 앱을 끄고 다시 켜 주세요.',
  model: '얼굴 인식 파일을 불러오지 못했습니다. 터미널에서 pnpm run setup을 실행해 주세요.',
  unknown: '카메라를 켜지 못했습니다. 다시 시도해 주세요.',
}
const download = (blob: Blob, name: string) => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLElement && e.target.matches('input:not([type=range]):not([type=color]), select, textarea')

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [engine, setEngine] = useState<Engine | null>(null)
  const [failed, setFailed] = useState(false)
  const ghost = useStore((s) => s.ghost), stage = useStore((s) => s.stage), notice = useStore((s) => s.notice)

  useEffect(() => {
    let e: Engine
    try { e = new Engine(canvas.current!) } catch (err) { console.error(err); setFailed(true); return }
    setEngine(e)
    if (import.meta.env.DEV) Object.assign(window, { moru: { engine: e, store: useStore } })
    return () => e.dispose()
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = useStore.getState()
      if (isTyping(e)) return
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) s.redo(); else s.undo(); return }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'KeyH') useStore.setState({ ghost: !s.ghost })
      if (e.key === 'Escape' && s.ghost) useStore.setState({ ghost: false })
      const n = Number(e.key)
      if (n >= 1 && n <= EXPRESSIONS.length) useStore.setState({ expression: EXPRESSIONS[n - 1].id })
    }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [])

  const bg = { color: stage.color, fade: stage.color, green: '#00b140', blue: '#0047bb' }[stage.background]
  return (
    <div className="app" data-ghost={ghost}>
      {!ghost && <TopBar />}
      <main className="stage" data-fade={stage.background === 'fade'} style={{ '--bg': bg } as React.CSSProperties}>
        <canvas ref={canvas} aria-label="캐릭터 미리보기. 끌어서 돌리고 휠로 확대합니다." />
        {failed && <p className="fatal">이 브라우저에서는 3D 화면을 열 수 없습니다. 크롬 최신 버전에서 하드웨어 가속을 켜고 다시 열어 주세요.</p>}
        {!ghost && engine && <CameraStatus engine={engine} />}
        {ghost && <button type="button" className="leave" onClick={() => useStore.setState({ ghost: false })}>편집으로 돌아가기 (H)</button>}
        <p className="toast" role="status" data-on={!!notice}>{notice}</p>
      </main>
      {!ghost && <Performer engine={engine} />}
      {!ghost && <Panel engine={engine} />}
    </div>
  )
}

function TopBar() {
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

function CameraStatus({ engine }: { engine: Engine }) {
  const camera = useStore((s) => s.camera), problem = useStore((s) => s.problem), mirror = useStore((s) => s.stage.mirror)
  const slot = useRef<HTMLDivElement>(null)
  const live = camera === 'calibrating' || camera === 'on' || camera === 'lost'
  useEffect(() => { const v = engine.video; if (live && v && slot.current) slot.current.replaceChildren(v) }, [live, engine])
  const text = { off: '', loading: '카메라를 준비하고 있습니다.', calibrating: '정면을 보고 편한 얼굴로 잠시 계세요.', on: '', lost: '얼굴이 보이지 않습니다. 카메라 앞으로 와 주세요.', error: problem ? PROBLEMS[problem] : '' }[camera]
  return (
    <>
      {live && <div ref={slot} className="self" data-mirror={mirror} aria-label="내 카메라 화면" />}
      {text && <p className="status" role={camera === 'error' ? 'alert' : 'status'}>{text}</p>}
    </>
  )
}

function Performer({ engine }: { engine: Engine | null }) {
  const camera = useStore((s) => s.camera), expression = useStore((s) => s.expression)
  const running = camera !== 'off' && camera !== 'error'
  return (
    <div className="performer">
      <button type="button" className="button" disabled={!engine} aria-pressed={running} onClick={() => (running ? engine!.stopCamera() : void engine!.startCamera())}>
        {running ? <VideoCameraSlashIcon size={20} /> : <VideoCameraIcon size={20} />}<span>{running ? '카메라 끄기' : '카메라 켜기'}</span>
      </button>
      {running && <button type="button" className="icon" aria-label="무표정 다시 맞추기" title="무표정 다시 맞추기" disabled={camera === 'loading'} onClick={() => engine!.calibrate()}><CrosshairIcon size={20} /></button>}
      <div className="expressions" role="group" aria-label="표정 미리보기">
        {EXPRESSIONS.map((e, i) => <button key={e.id} type="button" aria-pressed={expression === e.id} title={`숫자 ${i + 1}`} onClick={() => useStore.setState({ expression: e.id })}>{e.id === 'neutral' && running ? '내 표정' : e.label}</button>)}
      </div>
      <button type="button" className="icon" aria-label="캐릭터만 보기" title="캐릭터만 보기 (H)" onClick={() => useStore.setState({ ghost: true })}><ArrowsOutSimpleIcon size={20} /></button>
    </div>
  )
}

function Panel({ engine }: { engine: Engine | null }) {
  const tab = useStore((s) => s.tab), locked = useStore((s) => s.locked), toggle = useStore((s) => s.toggleLock)
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => { body.current?.scrollTo(0, 0) }, [tab])
  const tabs: { id: Tab; label: string }[] = [...GROUPS, { id: 'stage', label: '장면' }, { id: 'library', label: '보관함' }]
  const group = GROUPS.find((g) => g.id === tab)
  return (
    <aside className="panel">
      <nav className="rail" aria-label="편집할 부위">
        {tabs.map(({ id, label }) => {
          const I = ICONS[id], on = id === tab
          return <button key={id} type="button" aria-current={on || undefined} data-gap={id === 'stage' || undefined} onClick={(e) => { useStore.setState({ tab: id }); e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }) }}>
            <I size={22} weight={on ? 'fill' : 'regular'} /><span>{label}</span>{locked.has(id as GroupId) && <LockIcon className="lock" size={12} weight="fill" aria-label="잠김" />}
          </button>
        })}
      </nav>
      <div className="panel-body" ref={body}>
        {group && <GroupEditor key={group.id} group={group.id} title={group.label} />}
        {group && group.id !== 'expr' && (
          <button type="button" className="button wide" aria-pressed={locked.has(group.id)} onClick={() => toggle(group.id)}>
            {locked.has(group.id) ? <LockIcon size={18} weight="fill" /> : <LockOpenIcon size={18} />}<span>{locked.has(group.id) ? '섞을 때 그대로 두는 중' : '섞을 때 그대로 두기'}</span>
          </button>
        )}
        {tab === 'stage' && <StageEditor engine={engine} />}
        {tab === 'library' && <Library engine={engine} />}
      </div>
    </aside>
  )
}

function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <fieldset className="choice"><legend>{label}</legend><div className="segments">{options.map(([id, l]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>{l}</button>)}</div></fieldset>
}

function StageEditor({ engine }: { engine: Engine | null }) {
  const s = useStore((x) => x.stage), set = useStore((x) => x.setStage), camera = useStore((x) => x.camera)
  const [cams, setCams] = useState<MediaDeviceInfo[]>([])
  useEffect(() => { if (camera === 'on') void listCameras().then(setCams) }, [camera])
  return (
    <>
      <header className="panel-head"><h2>장면</h2></header>
      <section className="block"><h3>배경</h3>
        <Segments label="배경 종류" value={s.background} options={[['fade', '은은한'], ['color', '단색'], ['green', '초록'], ['blue', '파랑']]} onChange={(background) => set({ background })} />
        {(s.background === 'fade' || s.background === 'color') ? <ColorField label="배경색" value={s.color} colors={['#a9c3c0', '#d8c6b4', '#b9c4d6', '#e2a48c', '#d9dcdd', '#596a70', '#2d3236']} onChange={(color) => set({ color })} />
          : <p className="hint">방송 프로그램의 크로마키로 배경을 지울 때 씁니다.</p>}
      </section>
      <section className="block"><h3>조명</h3>
        <Segments<LightId> label="조명 분위기" value={s.light} options={Object.entries(LIGHTS).map(([id, l]) => [id as LightId, l.label])} onChange={(light) => set({ light })} />
        <Range label="밝기" min={0.4} max={1.6} def={1} value={s.power} onChange={(power) => set({ power })} />
        <Range label="빛 방향" min={-1} max={1} def={0.4} value={s.angle} onChange={(angle) => set({ angle })} />
      </section>
      <section className="block"><h3>화면 구도</h3>
        <Segments<Framing> label="캐릭터만 볼 때 크기" value={s.framing} options={[['face', '얼굴'], ['bust', '상반신'], ['wide', '넓게']]} onChange={(framing) => set({ framing })} />
      </section>
      <section className="block"><h3>카메라 추적</h3>
        {cams.length > 1 && <label className="select"><span>사용할 카메라</span><select onChange={(e) => void engine?.startCamera(e.target.value)} defaultValue={(engine?.video?.srcObject as MediaStream | null)?.getVideoTracks()[0]?.getSettings().deviceId}>{cams.map((c) => <option key={c.deviceId} value={c.deviceId}>{c.label}</option>)}</select></label>}
        <Switch label="거울처럼 움직이기" on={s.mirror} onChange={(mirror) => set({ mirror })} />
        <Switch label="시선을 정면에 고정" on={s.lockGaze} onChange={(lockGaze) => set({ lockGaze })} />
        {!s.lockGaze && <><Range label="시선 세기" min={0} max={2} def={1} value={s.gaze} onChange={(gaze) => set({ gaze })} /><Switch label="시선 좌우 뒤집기" on={s.flipGazeX} onChange={(flipGazeX) => set({ flipGazeX })} /></>}
        <Range label="움직임 부드럽게" min={0} max={1} def={0.4} value={s.smooth} onChange={(smooth) => set({ smooth })} />
        <p className="hint">카메라 영상은 이 브라우저 안에서만 처리하며 저장하거나 보내지 않습니다.</p>
      </section>
    </>
  )
}

function Library({ engine }: { engine: Engine | null }) {
  const saved = useStore((s) => s.saved), { replace, remove, say } = useStore.getState()
  const [asking, setAsking] = useState(''), [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const exportFile = () => { const { name, spec } = useStore.getState(); download(new Blob([JSON.stringify(toFile(name, spec), null, 2)], { type: 'application/json' }), `${name.replace(/[\\/:*?"<>|]/g, '_') || '캐릭터'}.moru.json`) }
  const importFile = async (f?: File) => {
    if (!f) return
    try { const c = parseFile(await f.text()); replace(c.name, c.spec); setError(''); say(`${c.name} 캐릭터를 불러왔습니다.`) } catch (e) { setError((e as Error).message) }
  }
  return (
    <>
      <header className="panel-head"><h2>보관함</h2></header>
      <section className="block"><h3>저장한 캐릭터</h3>
        {saved.length ? <div className="cards">{saved.map((s) => (
          <div key={s.id} className="card">
            <button type="button" className="tile" onClick={() => replace(s.name, s.spec, s.id)}><Thumb spec={s.spec} view={FRAMES.bust} /><span>{s.name}</span></button>
            <button type="button" className="quiet" onBlur={() => setAsking('')} onClick={() => (asking === s.id ? remove(s.id) : setAsking(s.id))}>{asking === s.id ? '정말 지우기' : '지우기'}</button>
          </div>))}</div> : <p className="hint">위쪽 저장 버튼을 누르면 지금 캐릭터가 여기에 담깁니다.</p>}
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
