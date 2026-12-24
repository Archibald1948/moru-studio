import { useMemo } from 'react'
import type { ChoiceParam, Spec } from '../../character/params'
import { FOCUS } from '../../stage/scene'
import type { View } from '../../stage/shots'
import { useStore } from '../../store'
import { SpecTile } from './SpecTile'

const VIEW: Partial<Record<string, View>> = {
  'mouth.nose': { y: -0.22, h: 1.2, w: 1.2, yaw: 0, pitch: 0 },
  'mouth.style': { y: -0.4, h: 1.2, w: 1.2, yaw: 0, pitch: 0 },
  'mouth.teeth': { y: -0.45, h: 1.2, w: 1.2, yaw: 0, pitch: 0 },
  'head.pattern': { y: 0, h: 2.7, w: 2.7, yaw: 0, pitch: 0 },
  'brows.style': { y: 0.2, h: 1.6, w: 1.6, yaw: 0, pitch: 0 },
  'eyes.pupil': { y: -0.02, h: 0.75, w: 0.75, yaw: 0, pitch: 0 },
  'eyes.shine': { y: -0.02, h: 0.75, w: 0.75, yaw: 0, pitch: 0 },
  'eyes.lash': { y: 0, h: 1.25, w: 1.25, yaw: 0, pitch: 0 },
  'makeup.beard': { y: -0.2, h: 2, w: 2, yaw: 0, pitch: 0 },
  'hair.bangs': { y: 0.2, h: 2.9, w: 2.9, yaw: 0.05, pitch: 0 },
  'hair.mix': { y: -0.1, h: 4, w: 4, yaw: 0.2, pitch: 0.05 },
  'outfit.pattern': { y: -1.45, h: 2.2, w: 2.2, yaw: 0, pitch: 0 },
  'outfit.emblem': { y: -1.6, h: 1.5, w: 1.5, yaw: 0.1, pitch: 0 },
  'acc.hair': { y: 0.35, h: 3.5, w: 3.5, yaw: -0.3, pitch: 0.1 },
  'acc.ear': { y: 0.05, h: 3.2, w: 3.2, yaw: 0.5, pitch: 0 },
  'acc.face': { y: -0.3, h: 2.3, w: 2.3, yaw: 0.1, pitch: 0 },
  'acc.back': { y: -0.7, h: 5, w: 5, yaw: 0.15, pitch: 0.03 },
  'acc.buddy': { y: -0.7, h: 3.8, w: 3.8, yaw: 0, pitch: 0.03 },
  'hair.extra': { y: 0, h: 4.4, w: 4.4, yaw: 0.6, pitch: 0.08 },
  'ears.style': { y: 0.35, h: 4.2, w: 4.2, yaw: 0.1, pitch: 0 },
  'acc.hat': { y: 0.5, h: 4.4, w: 4.4, yaw: 0.2, pitch: 0.03 },
  'acc.neck': { y: -1, h: 2.2, w: 2.2, yaw: 0.1, pitch: 0.05 },
  'acc.glasses': { y: 0, h: 2.6, w: 2.6, yaw: 0.2, pitch: 0 },
}

export function Choice({ p, spec }: { p: ChoiceParam; spec: Spec }) {
  const set = useStore((s) => s.set)
  const view = VIEW[p.key] ?? FOCUS[p.group]
  const patches = useMemo(() => p.options.map(([id]) => ({ [p.key]: id })), [p])
  return (
    <fieldset className="choice">
      <legend>{p.label}</legend>
      <div className="tiles">
        {p.options.map(([id, label], i) => <SpecTile key={id} label={label} spec={spec} patch={patches[i]} view={view} on={spec[p.key] === id} pick={() => set(p.key, id)} expression={p.key === 'mouth.teeth' ? 'laugh' : undefined} />)}
      </div>
    </fieldset>
  )
}
