import { PlusIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import type { Engine } from '../../stage/engine'
import type { Split } from '../../stage/settings'
import { FRAMES, MAX_MY_SHOTS, SHOTS, cutView, sameOrbit, withOrbit, type Framing } from '../../stage/shots'
import { useStore } from '../../store'
import { DeleteButton } from '../controls/DeleteButton'
import { Segments } from '../controls/Segments'
import { Thumb } from '../controls/Thumb'

const PLACES: Record<Split, string[]> = { 1: [''], 2: ['첫째', '둘째'], 4: ['왼쪽 위', '오른쪽 위', '왼쪽 아래', '오른쪽 아래'] }
const SHOT_VIEWS = SHOTS.map((s) => withOrbit(FRAMES.bust, s.orbit))

export function ShotEditor({ engine }: { engine: Engine | null }) {
  const spec = useStore((s) => s.spec), { split, cuts, myShots } = useStore((s) => s.stage), { setStage, setCut } = useStore.getState()
  const [picked, setPicked] = useState(0)
  const i = Math.min(picked, split - 1), cut = cuts[i]
  const myViews = useMemo(() => myShots.map(cutView), [myShots])
  const keep = () => {
    const names = new Set(myShots.map((m) => m.name)), n = [1, 2, 3, 4].find((k) => !names.has(`내 각도 ${k}`))
    const now = engine!.cut(i)
    setStage({ myShots: [...myShots, { id: crypto.randomUUID(), name: `내 각도 ${n}`, ...now }] }); setCut(i, now)
  }
  return (
    <section className="block"><h3>카메라</h3>
      <Segments label="화면 나누기" value={String(split)} options={[['1', '한 화면'], ['2', '두 화면'], ['4', '네 화면']]} onChange={(v) => setStage({ split: Number(v) as Split })} />
      {split > 1 && <Segments label="바꿀 화면" value={String(i)} options={PLACES[split].map((l, n) => [String(n), l])} onChange={(v) => setPicked(Number(v))} />}
      <Segments<Framing> label="크기" value={cut.framing} options={[['face', '얼굴'], ['bust', '상반신'], ['wide', '넓게']]} onChange={(framing) => setCut(i, { framing })} />
      <fieldset className="choice"><legend>각도</legend>
        <div className="cards">{SHOTS.map((s, n) => <button key={s.id} type="button" className="tile" aria-pressed={sameOrbit(cut, s.orbit)} title={`⇧${n + 1}`} onClick={() => setCut(i, s.orbit)}><Thumb spec={spec} view={SHOT_VIEWS[n]} /><span>{s.label}</span></button>)}
          {myShots.map((m, n) => (
            <div key={m.id} className="card">
              <button type="button" className="tile" aria-pressed={sameOrbit(cut, m) && cut.framing === m.framing} onClick={() => setCut(i, { framing: m.framing, yaw: m.yaw, pitch: m.pitch, zoom: m.zoom })}><Thumb spec={spec} view={myViews[n]} /><span>{m.name}</span></button>
              <DeleteButton onDelete={() => setStage({ myShots: myShots.filter((x) => x.id !== m.id) })} />
            </div>))}
        </div>
      </fieldset>
      <button type="button" className="button" disabled={!engine || myShots.length >= MAX_MY_SHOTS} onClick={keep}><PlusIcon size={18} /><span>지금 보이는 각도 저장</span></button>
      <p className="hint">{myShots.length >= MAX_MY_SHOTS ? `내 각도는 ${MAX_MY_SHOTS}개까지 저장합니다. 새로 담으려면 하나를 지워 주세요.` : split > 1 ? '화면마다 따로 끌어서 돌릴 수 있습니다. OBS에서는 창 캡처를 화면 수만큼 추가하고 필요한 부분만 잘라 쓰세요.' : '무대를 끌어 원하는 각도를 만든 뒤 저장하세요. ⇧1부터 ⇧6까지 누르면 기본 각도로 바로 바뀝니다.'}</p>
    </section>
  )
}
