import { SubtitlesIcon, SubtitlesSlashIcon } from '@phosphor-icons/react'
import { useStore } from '../../store'
import { Range } from '../controls/Range'
import { Switch } from '../controls/Switch'
import { closePrompter, openPrompter, usePrompter } from './store'

export function PrompterEditor() {
  const { text, speed, size, flip, win, set } = usePrompter()
  const open = async () => { if (!(await openPrompter())) useStore.getState().say('대본 창이 막혔습니다. 주소창에서 팝업을 허용해 주세요.') }
  return (
    <section className="block"><h3>프롬프터</h3>
      <label className="script"><span>대본</span><textarea value={text} rows={6} onChange={(e) => set({ text: e.target.value })} /></label>
      <Range label="넘어가는 속도" min={0.1} max={1.5} def={0.5} value={speed} onChange={(v) => set({ speed: v })} />
      <Range label="글자 크기" min={18} max={72} def={34} value={size} onChange={(v) => set({ size: v })} />
      <Switch label="거울 모드(반사판용)" on={flip} onChange={(v) => set({ flip: v })} />
      <button type="button" className="button" aria-pressed={!!win} onClick={() => (win ? closePrompter() : void open())}>{win ? <SubtitlesSlashIcon size={18} /> : <SubtitlesIcon size={18} />}<span>{win ? '대본 창 닫기' : '대본 창 열기'}</span></button>
      <p className="hint">대본은 따로 뜨는 창에 나와서 OBS 창 캡처에는 찍히지 않습니다. 대본 창에서 스페이스를 누르면 넘어가고 멈춥니다.</p>
    </section>
  )
}
