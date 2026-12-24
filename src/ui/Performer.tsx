import { ArrowsOutSimpleIcon, CrosshairIcon, MicrophoneIcon, MicrophoneSlashIcon, PictureInPictureIcon, RecordIcon, StopIcon, VideoCameraIcon, VideoCameraSlashIcon } from '@phosphor-icons/react'
import type { Engine } from '../stage/engine'
import { useStore } from '../store'
import { startRecording, stopTake, useDeck } from '../takes/deck'
import { EXPRESSIONS } from '../tracking/pose'

export function Performer({ engine }: { engine: Engine | null }) {
  const camera = useStore((s) => s.camera), selfShow = useStore((s) => s.stage.selfShow), expression = useStore((s) => s.expression), voice = useStore((s) => s.voice), recording = useDeck((s) => s.mode === 'recording')
  const running = camera !== 'off' && camera !== 'error'
  return (
    <div className="performer">
      <button type="button" className="button" disabled={!engine} aria-pressed={running} aria-label={running ? '카메라 끄기' : '카메라 켜기'} onClick={() => (running ? engine!.stopCamera() : void engine!.startCamera())}>
        {running ? <VideoCameraSlashIcon size={20} /> : <VideoCameraIcon size={20} />}<span>{running ? '카메라 끄기' : '카메라 켜기'}</span>
      </button>
      {running && <button type="button" className="icon" aria-label="정면과 무표정 다시 맞추기" title="정면과 무표정 다시 맞추기" disabled={camera === 'loading'} onClick={() => engine!.calibrate()}><CrosshairIcon size={20} /></button>}
      {running && <button type="button" className="icon self-toggle" aria-pressed={selfShow} aria-label="내 모습 띄우기" title={selfShow ? '내 모습 숨기기 (추적은 계속됩니다)' : '내 모습 띄우기'} onClick={() => useStore.getState().setStage({ selfShow: !selfShow })}><PictureInPictureIcon size={20} weight={selfShow ? 'fill' : 'regular'} /></button>}
      <button type="button" className="icon" disabled={!engine} aria-pressed={voice !== 'off'} aria-label={voice === 'off' ? '마이크 켜기' : '마이크 끄기'} title={voice === 'off' ? '마이크 켜기: 목소리로 입을 움직입니다' : '마이크 끄기'} onClick={() => (voice === 'off' ? void engine!.startVoice() : engine!.stopVoice())}>{voice === 'off' ? <MicrophoneIcon size={20} /> : <MicrophoneSlashIcon size={20} />}</button>
      <div className="expressions" role="group" aria-label="표정 미리보기">
        {EXPRESSIONS.map((e, i) => <button key={e.id} type="button" aria-pressed={expression === e.id} title={`숫자 ${i + 1}`} onClick={() => useStore.setState({ expression: e.id })}>{e.id === 'neutral' && running ? '내 표정' : e.label}</button>)}
      </div>
      <button type="button" className="icon" data-recording={recording} aria-label={recording ? '표정 기록 멈추기' : '표정 기록 시작'} title={recording ? '표정 기록 멈추기 (R)' : '표정 기록 시작 (R)'} onClick={() => (recording ? stopTake() : startRecording())}>{recording ? <StopIcon size={20} weight="fill" /> : <RecordIcon size={20} />}</button>
      <button type="button" className="icon" aria-label="캐릭터만 보기" title="캐릭터만 보기 (H)" onClick={() => useStore.setState({ ghost: true })}><ArrowsOutSimpleIcon size={20} /></button>
    </div>
  )
}
