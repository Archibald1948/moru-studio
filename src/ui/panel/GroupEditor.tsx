import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'
import { PARAMS, type ColorParam, type GroupId, type NumParam, type Param, type Spec } from '../../character/params'
import { earsCovered } from '../../character/parts'
import { useStore } from '../../store'
import { ImageField } from '../controls/ImageField'
import { ColorField, swatches } from '../controls/ColorField'
import { Range } from '../controls/Range'
import { Switch } from '../controls/Switch'
import { Choice } from './Choice'
import { Presets } from './Presets'

function Field({ p, spec }: { p: Param; spec: Spec }) {
  const set = useStore((s) => s.set)
  if (p.type === 'num') { const n = p as NumParam; return <Range label={p.label} value={spec[p.key] as number} min={n.min} max={n.max} def={n.def} onChange={(v) => set(p.key, v)} /> }
  if (p.type === 'color') return <ColorField label={p.label} value={spec[p.key] as string} colors={swatches((p as ColorParam).key)} onChange={(v) => set(p.key, v)} />
  if (p.type === 'image') return <ImageField label={p.label} value={spec[p.key] as string} onChange={(v) => set(p.key, v)} />
  if (p.type === 'choice') return <Choice p={p} spec={spec} />
  return <Switch label={p.label} on={spec[p.key] as boolean} onChange={(v) => set(p.key, v)} />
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
      <Presets group={group} spec={spec} />
      {sections.map((name) => (
        <section key={name} className="block">
          {sections.length > 1 && <h3>{name}</h3>}
          {list.filter((p) => p.section === name).map((p) => <Field key={p.key} p={p} spec={spec} />)}
        </section>
      ))}
    </>
  )
}
