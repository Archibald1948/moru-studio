import { CrosshairIcon } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import type { Engine } from '../../stage/engine'
import { useStore } from '../../store'
import type { Corner, SelfSize } from '../../stage/settings'
import { listCameras } from '../../tracking/webcam'
import { Range } from '../controls/Range'
import { Segments } from '../controls/Segments'
import { Switch } from '../controls/Switch'

export function TrackEditor({ engine }: { engine: Engine | null }) {
  const s = useStore((x) => x.stage), set = useStore((x) => x.setStage), camera = useStore((x) => x.camera), voice = useStore((x) => x.voice)
  const [cams, setCams] = useState<MediaDeviceInfo[]>([])
  useEffect(() => { if (camera === 'on') void listCameras().then(setCams) }, [camera])
  return (
    <>
      <header className="panel-head"><h2>추적</h2></header>
      <section className="block"><h3>입과 목소리</h3>
        <Range label="입 빠르기" min={0} max={1} def={0.85} value={s.mouthSpeed} onChange={(mouthSpeed) => set({ mouthSpeed })} />
        <Switch label="목소리로 입 움직이기" on={voice !== 'off'} onChange={(on) => { if (on) void engine?.startVoice(); else engine?.stopVoice() }} />
        {voice !== 'off' && <Range label="목소리 반응" min={0.3} max={2} def={1} value={s.voiceGain} onChange={(voiceGain) => set({ voiceGain })} />}
        <p className="hint">카메라와 마이크를 함께 켜면 입 모양은 카메라가, 벌어지는 순간은 목소리가 맡습니다.</p>
      </section>
      <section className="block"><h3>정면 맞추기</h3>
        <button type="button" className="button" disabled={camera !== 'on' && camera !== 'lost'} onClick={() => engine?.calibrate()}><CrosshairIcon size={18} /><span>지금 자세를 정면으로</span></button>
        <Switch label="정면 자동으로 맞추기" on={s.autoCenter} onChange={(autoCenter) => set({ autoCenter })} />
        <Range label="고개 위아래 맞춤" min={-0.35} max={0.35} def={0} value={s.tilt} onChange={(tilt) => set({ tilt })} />
        <p className="hint">자동으로 맞추면 앞을 보고 가만히 있을 때 기준이 천천히 따라옵니다. 고개가 들려 보이면 값을 올리고, 숙여 보이면 내리세요.</p>
      </section>
      <section className="block"><h3>내 모습</h3>
        <Switch label="캐릭터 위에 띄우기" on={s.selfShow} onChange={(selfShow) => set({ selfShow })} />
        <Switch label="방송 화면(H)에도 띄우기" on={s.selfGhost} onChange={(selfGhost) => set({ selfGhost })} />
        {(s.selfShow || s.selfGhost) && <>
          <Segments<Corner> label="자리" value={s.selfCorner} options={[['tl', '왼쪽 위'], ['tr', '오른쪽 위'], ['bl', '왼쪽 아래'], ['br', '오른쪽 아래']]} onChange={(selfCorner) => set({ selfCorner })} />
          <Segments<SelfSize> label="크기" value={s.selfSize} options={[['s', '작게'], ['m', '보통'], ['l', '크게']]} onChange={(selfSize) => set({ selfSize })} />
          <Switch label="동그랗게" on={s.selfRound} onChange={(selfRound) => set({ selfRound })} />
          <Range label="진하기" min={0.2} max={1} def={1} value={s.selfAlpha} onChange={(selfAlpha) => set({ selfAlpha })} />
        </>}
        <p className="hint">숨겨도 카메라 추적은 그대로 이어집니다.</p>
      </section>
      <section className="block"><h3>이동 범위</h3>
        <Range label="고개 돌리기" min={0} max={1} def={1} value={s.rangeTurn} onChange={(rangeTurn) => set({ rangeTurn })} />
        <Range label="상하좌우" min={0} max={1} def={1} value={s.rangeMove} onChange={(rangeMove) => set({ rangeMove })} />
        <Range label="앞뒤" min={0} max={1} def={1} value={s.rangeDepth} onChange={(rangeDepth) => set({ rangeDepth })} />
      </section>
      <section className="block"><h3>카메라</h3>
        {cams.length > 1 && <label className="select"><span>사용할 카메라</span><select onChange={(e) => void engine?.startCamera(e.target.value)} defaultValue={(engine?.video?.srcObject as MediaStream | null)?.getVideoTracks()[0]?.getSettings().deviceId}>{cams.map((c) => <option key={c.deviceId} value={c.deviceId}>{c.label}</option>)}</select></label>}
        <Switch label="거울처럼 움직이기" on={s.mirror} onChange={(mirror) => set({ mirror })} />
        <Switch label="시선을 정면에 고정" on={s.lockGaze} onChange={(lockGaze) => set({ lockGaze })} />
        {!s.lockGaze && <><Range label="시선 세기" min={0} max={2} def={1} value={s.gaze} onChange={(gaze) => set({ gaze })} /><Switch label="시선 좌우 뒤집기" on={s.flipGazeX} onChange={(flipGazeX) => set({ flipGazeX })} /></>}
        <Range label="고개와 눈 부드럽게" min={0} max={1} def={0.4} value={s.smooth} onChange={(smooth) => set({ smooth })} />
        <p className="hint">카메라 영상과 소리는 이 브라우저 안에서만 처리하며 저장하거나 보내지 않습니다.</p>
      </section>
    </>
  )
}
