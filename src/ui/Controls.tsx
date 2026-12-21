import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { PARAMS, type ChoiceParam, type ColorParam, type GroupId, type NumParam, type Param, type Spec } from '../character/params'
import { earsCovered } from '../character/parts'
import { FOCUS, type View } from '../stage/scene'
import { requestThumb } from '../stage/thumbs'
import { useStore } from '../store'

export function Range({ label, value, min, max, def, onChange }: { label: string; value: number; min: number; max: number; def?: number; onChange: (v: number) => void }) {
  const pct = ((value - min) / (max - min)) * 100
  const reset = def !== undefined ? () => onChange(def) : undefined
  return (
    <label className="range" title={reset && '두 번 누르면 처음 값으로 돌아갑니다'}>
      <span className="range-head"><span>{label}</span><output>{Math.round(pct)}</output></span>
      <input type="range" min={min} max={max} step={(max - min) / 100} value={value} onChange={(e) => onChange(+e.target.value)} onDoubleClick={reset}
        aria-label={label} aria-valuetext={`${Math.round(pct)}`} style={{ '--pct': `${pct}%` } as React.CSSProperties} />
    </label>
  )
}

const SWATCHES = {
  skin: ['#f8d9c4', '#f2b799', '#d99a72', '#b0744f', '#8d5a3f', '#5b382a', '#a9c7a0', '#9fbfd1', '#f4e6da', '#eab8b4'],
  hair: ['#241c1c', '#4a2c22', '#6b3a2a', '#a8623a', '#d9a55c', '#efe2c4', '#dcd6ca', '#8c2f3b', '#3f5f46', '#2f5f7a'],
  any: ['#2f3136', '#f3efe6', '#d9583b', '#f0b43c', '#5d7a56', '#3f6f63', '#4b7fa0', '#34435f', '#8c2f3b', '#ee9c92'],
}
const swatches = (key: string) => (/skin|patternColor|nose/.test(key) ? SWATCHES.skin : /^hair\.(color|tip)|brows|iris|line|ears\.color/.test(key) ? SWATCHES.hair : SWATCHES.any)

export function ColorField({ label, value, colors, onChange }: { label: string; value: string; colors: string[]; onChange: (v: string) => void }) {
  return (
    <div className="color" role="group" aria-label={label}>
      <span className="color-label">{label}</span>
      <div className="color-row">
        <label className="well" style={{ background: value }} title="색 직접 고르기"><input type="color" value={value} aria-label={`${label} 직접 고르기`} onChange={(e) => onChange(e.target.value)} /></label>
        {colors.map((c) => <button key={c} type="button" className="swatch" style={{ background: c }} aria-label={`${label} ${c}`} aria-pressed={c === value} onClick={() => onChange(c)} />)}
      </div>
    </div>
  )
}

/** 화면에 보일 때만 캐릭터를 그린다. */
export function Thumb({ spec, view, expression }: { spec: Spec; view: View; expression?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [url, setUrl] = useState('')
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect() } }, { rootMargin: '120px' })
    io.observe(ref.current!); return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!seen) return
    let cancel = () => {}
    const t = setTimeout(() => { cancel = requestThumb(spec, view, setUrl, expression) }, 220)
    return () => { clearTimeout(t); cancel() }
  }, [spec, view, expression, seen])
  return <span ref={ref} className="thumb">{url && <img src={url} alt="" draggable={false} />}</span>
}

const VIEW: Partial<Record<string, View>> = {
  'mouth.nose': { y: -0.22, h: 1.2, w: 1.2, yaw: 0, pitch: 0 },
  'mouth.style': { y: -0.4, h: 1.2, w: 1.2, yaw: 0, pitch: 0 },
  'mouth.teeth': { y: -0.45, h: 1.2, w: 1.2, yaw: 0, pitch: 0 },
  'head.pattern': { y: 0, h: 2.7, w: 2.7, yaw: 0, pitch: 0 },
  'brows.style': { y: 0.2, h: 1.6, w: 1.6, yaw: 0, pitch: 0 },
  'eyes.pupil': { y: -0.02, h: 0.75, w: 0.75, yaw: 0, pitch: 0 },
  'eyes.shine': { y: -0.02, h: 0.75, w: 0.75, yaw: 0, pitch: 0 },
  'eyes.lash': { y: 0, h: 1.25, w: 1.25, yaw: 0, pitch: 0 },
  'hair.extra': { y: 0, h: 4.4, w: 4.4, yaw: 0.6, pitch: 0.08 },
  'ears.style': { y: 0.35, h: 4.2, w: 4.2, yaw: 0.1, pitch: 0 },
  'acc.hat': { y: 0.35, h: 4, w: 4, yaw: 0.2, pitch: 0.03 },
  'acc.neck': { y: -1, h: 2.2, w: 2.2, yaw: 0.1, pitch: 0.05 },
  'acc.glasses': { y: 0, h: 2.6, w: 2.6, yaw: 0.2, pitch: 0 },
}

function Choice({ p, spec }: { p: ChoiceParam; spec: Spec }) {
  const set = useStore((s) => s.set)
  const view = VIEW[p.key] ?? FOCUS[p.group]
  return (
    <fieldset className="choice">
      <legend>{p.label}</legend>
      <div className="tiles">
        {p.options.map(([id, label]) => <Tile key={id} p={p} id={id} label={label} spec={spec} view={view} on={spec[p.key] === id} pick={() => set(p.key, id)} />)}
      </div>
    </fieldset>
  )
}
function Tile({ p, id, label, spec, view, on, pick }: { p: ChoiceParam; id: string; label: string; spec: Spec; view: View; on: boolean; pick: () => void }) {
  const [preview, setPreview] = useState<Spec>(() => ({ ...spec, [p.key]: id }))
  useEffect(() => setPreview({ ...spec, [p.key]: id }), [spec, p.key, id])
  return (
    <button type="button" className="tile" aria-pressed={on} onClick={pick}>
      <Thumb spec={preview} view={view} expression={p.key === 'mouth.teeth' ? 'laugh' : undefined} />
      <span>{label}</span>
    </button>
  )
}

function Field({ p, spec }: { p: Param; spec: Spec }) {
  const set = useStore((s) => s.set)
  if (p.type === 'num') { const n = p as NumParam; return <Range label={p.label} value={spec[p.key] as number} min={n.min} max={n.max} def={n.def} onChange={(v) => set(p.key, v)} /> }
  if (p.type === 'color') return <ColorField label={p.label} value={spec[p.key] as string} colors={swatches((p as ColorParam).key)} onChange={(v) => set(p.key, v)} />
  if (p.type === 'choice') return <Choice p={p} spec={spec} />
  return <Switch label={p.label} on={spec[p.key] as boolean} onChange={(v) => set(p.key, v)} />
}
export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => onChange(!on)}><span>{label}</span><i aria-hidden /></button>
}

export function GroupEditor({ group, title }: { group: GroupId; title: string }) {
  const spec = useStore((s) => s.spec), reset = useStore((s) => s.resetGroup)
  const list = PARAMS.filter((p) => p.group === group && (!p.when || p.when(spec)))
  const sections = [...new Set(list.map((p) => p.section))]
  return (
    <>
      <header className="panel-head">
        <h2>{title}</h2>
        <button type="button" className="quiet" onClick={() => reset(group)}><ArrowCounterClockwiseIcon size={16} />처음 값으로</button>
      </header>
      {group === 'ears' && spec['ears.style'] === 'human' && earsCovered(spec) && <p className="hint block">지금은 긴 옆머리에 귀가 가려져 있습니다. 머리 항목에서 옆머리를 줄이면 보입니다.</p>}
      {sections.map((name) => (
        <section key={name} className="block">
          {sections.length > 1 && <h3>{name}</h3>}
          {list.filter((p) => p.section === name).map((p) => <Field key={p.key} p={p} spec={spec} />)}
        </section>
      ))}
    </>
  )
}
