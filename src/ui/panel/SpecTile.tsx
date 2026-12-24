import { useEffect, useState } from 'react'
import type { Spec } from '../../character/params'
import type { View } from '../../stage/shots'
import { Thumb } from '../controls/Thumb'

/** 지금 캐릭터에 patch를 입힌 모습을 보여 주는 단추. patch는 렌더마다 새로 만들지 않아야 한다. */
export function SpecTile({ label, spec, patch, view, on, pick, expression }: { label: string; spec: Spec; patch: Spec; view: View; on: boolean; pick: () => void; expression?: string }) {
  const [preview, setPreview] = useState<Spec>(() => ({ ...spec, ...patch }))
  useEffect(() => setPreview({ ...spec, ...patch }), [spec, patch])
  return (
    <button type="button" className="tile" aria-pressed={on} onClick={pick}>
      <Thumb spec={preview} view={view} expression={expression} />
      <span>{label}</span>
    </button>
  )
}
