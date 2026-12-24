import { PlayIcon, RecordIcon, StopIcon } from '@phosphor-icons/react'
import { playTake, removeTake, startRecording, stopTake, useDeck } from '../../takes/deck'
import { DeleteButton } from '../controls/DeleteButton'
import { Switch } from '../controls/Switch'

const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function TakeList() {
  const { mode, takes, current, loop, seconds } = useDeck()
  const recording = mode === 'recording'
  return (
    <section className="block"><h3>표정 기록</h3>
      <button type="button" className="button" data-recording={recording} onClick={() => (recording ? stopTake() : startRecording())}>{recording ? <StopIcon size={18} weight="fill" /> : <RecordIcon size={18} />}<span>{recording ? `기록 멈추기 ${time(seconds)}` : '표정 기록 시작'}</span></button>
      {takes.length > 0 && <>
        <ul className="takes">{takes.map((t) => {
          const on = mode === 'playing' && current === t.id
          return <li key={t.id} data-current={current === t.id}>
            <button type="button" className="icon" aria-pressed={on} disabled={recording} aria-label={on ? `${t.name} 멈추기` : `${t.name} 재생`} onClick={() => (on ? stopTake() : playTake(t.id))}>{on ? <StopIcon size={18} weight="fill" /> : <PlayIcon size={18} weight="fill" />}</button>
            <span>{t.name}</span><time>{on ? `${time(seconds)} / ${time(t.seconds)}` : time(t.seconds)}</time>
            <DeleteButton onDelete={() => removeTake(t.id)} />
          </li>
        })}</ul>
        <Switch label="반복 재생" on={loop} onChange={(v) => useDeck.setState({ loop: v })} />
      </>}
      <p className="hint">기록한 표정은 캐릭터나 각도, 배경을 바꿔 다시 재생할 수 있습니다. 소리는 담기지 않습니다. R은 기록, P는 재생입니다.</p>
    </section>
  )
}
