import { EarIcon, EyeIcon, EyeglassesIcon, FilmSlateIcon, FolderOpenIcon, LampIcon, LockIcon, LockOpenIcon, MaskHappyIcon, PaintBrushIcon, ScissorsIcon, SmileyAngryIcon, SmileyBlankIcon, SmileyIcon, TShirtIcon, UserFocusIcon, type Icon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { GROUPS, type GroupId } from '../../character/params'
import type { Engine } from '../../stage/engine'
import { useStore, type Tab } from '../../store'
import { GroupEditor } from './GroupEditor'
import { Library } from './Library'
import { ShootEditor } from './ShootEditor'
import { StageEditor } from './StageEditor'
import { TrackEditor } from './TrackEditor'

const ICONS: Record<Tab, Icon> = {
  head: SmileyBlankIcon, eyes: EyeIcon, brows: SmileyAngryIcon, mouth: SmileyIcon, makeup: PaintBrushIcon, hair: ScissorsIcon, ears: EarIcon,
  outfit: TShirtIcon, acc: EyeglassesIcon, expr: MaskHappyIcon, stage: LampIcon, shoot: FilmSlateIcon, track: UserFocusIcon, library: FolderOpenIcon,
}

export function Panel({ engine }: { engine: Engine | null }) {
  const tab = useStore((s) => s.tab), locked = useStore((s) => s.locked), toggle = useStore((s) => s.toggleLock)
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => { body.current?.scrollTo(0, 0) }, [tab])
  const tabs: { id: Tab; label: string }[] = [...GROUPS, { id: 'stage', label: '장면' }, { id: 'shoot', label: '촬영' }, { id: 'track', label: '추적' }, { id: 'library', label: '보관함' }]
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
        {tab === 'stage' && <StageEditor />}
        {tab === 'shoot' && <ShootEditor engine={engine} />}
        {tab === 'track' && <TrackEditor engine={engine} />}
        {tab === 'library' && <Library engine={engine} />}
      </div>
    </aside>
  )
}
