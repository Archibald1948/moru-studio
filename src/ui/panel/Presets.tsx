import { FACE_PRESETS, HAIR_PRESETS, matches } from '../../character/presets'
import type { GroupId, Spec } from '../../character/params'
import { FOCUS } from '../../stage/scene'
import { FRAMES } from '../../stage/shots'
import { useStore } from '../../store'
import { SpecTile } from './SpecTile'

const SETS = {
  head: { title: '인상 한 번에 바꾸기', hint: '얼굴, 머리 모양, 체형, 윗옷을 함께 바꿉니다. 색과 소품은 그대로 둡니다.', list: FACE_PRESETS, view: FRAMES.bust, wide: true },
  hair: { title: '머리 한 번에 바꾸기', hint: '', list: HAIR_PRESETS, view: { ...FOCUS.hair, y: -0.15, h: 4.4, yaw: 0.25 }, wide: false },
}

export function Presets({ group, spec }: { group: GroupId; spec: Spec }) {
  const apply = useStore((s) => s.apply)
  if (group !== 'head' && group !== 'hair') return null
  const { title, hint, list, view, wide } = SETS[group]
  return (
    <section className="block">
      <h3>{title}</h3>
      {hint && <p className="hint">{hint}</p>}
      <div className="tiles" data-wide={wide || undefined}>
        {list.map((p) => <SpecTile key={p.id} label={p.label} spec={spec} patch={p.patch} view={view} on={matches(spec, p)} pick={() => apply(p.patch)} />)}
      </div>
    </section>
  )
}
