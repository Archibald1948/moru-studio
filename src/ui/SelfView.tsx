import { useEffect, useRef } from 'react'
import type { Engine } from '../stage/engine'
import { useStore } from '../store'

/** 캐릭터 화면 위에 띄우는 내 카메라 모습. 꺼도 추적은 계속된다. */
export function SelfView({ engine }: { engine: Engine }) {
  const camera = useStore((s) => s.camera), ghost = useStore((s) => s.ghost), s = useStore((x) => x.stage)
  const slot = useRef<HTMLDivElement>(null)
  const show = (camera === 'calibrating' || camera === 'on' || camera === 'lost') && (ghost ? s.selfGhost : s.selfShow)
  useEffect(() => { const v = engine.video; if (show && v && slot.current) slot.current.replaceChildren(v) }, [show, camera, engine])
  if (!show) return null
  return <div ref={slot} className="self" data-mirror={s.mirror} data-corner={s.selfCorner} data-size={s.selfSize} data-round={s.selfRound} style={{ opacity: s.selfAlpha }} aria-label="내 카메라 화면" />
}
