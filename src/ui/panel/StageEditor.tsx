import { LIGHTS } from '../../stage/scene'
import { SETS, type BackgroundId, type LightId, type SetId } from '../../stage/settings'
import { useStore } from '../../store'
import { ColorField } from '../controls/ColorField'
import { Range } from '../controls/Range'
import { Segments } from '../controls/Segments'

const SET_COLOR: Record<SetId, string> = { room: '벽 색', news: '스튜디오 색', show: '커튼 색', field: '하늘 색' }
const SOFT = ['#a9c3c0', '#d8c6b4', '#b9c4d6', '#e2a48c', '#d9dcdd', '#596a70', '#2d3236'], DEEP = ['#d23b33', '#e08a2e', '#3f8f6b', '#2f78a8', '#a9c3c0', '#d8c6b4', '#2d3236']

export function StageEditor() {
  const s = useStore((x) => x.stage), set = useStore((x) => x.setStage)
  const chroma = s.background === 'green' || s.background === 'blue'
  return (
    <>
      <header className="panel-head"><h2>장면</h2></header>
      <section className="block"><h3>배경</h3>
        <Segments<BackgroundId> label="배경 종류" value={s.background} options={[['fade', '은은한'], ['color', '단색'], ['set', '3D'], ['green', '초록'], ['blue', '파랑']]} onChange={(background) => set({ background })} />
        {s.background === 'set' && <Segments<SetId> label="3D 배경" value={s.set} options={SETS} onChange={(id) => set({ set: id })} />}
        {chroma ? <p className="hint">방송 프로그램의 크로마키로 배경을 지울 때 씁니다.</p>
          : <ColorField label={s.background === 'set' ? SET_COLOR[s.set] : '배경색'} value={s.color} colors={s.background === 'set' && (s.set === 'show' || s.set === 'news') ? DEEP : SOFT} onChange={(color) => set({ color })} />}
      </section>
      <section className="block"><h3>조명</h3>
        <Segments<LightId> label="조명 분위기" value={s.light} options={Object.entries(LIGHTS).map(([id, l]) => [id as LightId, l.label])} onChange={(light) => set({ light })} />
        <Range label="밝기" min={0.4} max={1.6} def={1} value={s.power} onChange={(power) => set({ power })} />
        <Range label="빛 방향" min={-1} max={1} def={0.4} value={s.angle} onChange={(angle) => set({ angle })} />
      </section>
    </>
  )
}
