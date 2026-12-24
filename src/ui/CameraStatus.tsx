import { useStore } from '../store'
import type { CameraProblem } from '../tracking/webcam'

const PROBLEMS: Record<CameraProblem, string> = {
  denied: '카메라 권한이 꺼져 있습니다. 주소창 왼쪽 설정에서 카메라를 허용한 뒤 다시 켜 주세요.',
  missing: '카메라를 찾지 못했습니다. 연결을 확인해 주세요.',
  busy: '다른 앱이 카메라를 쓰고 있습니다. 그 앱을 끄고 다시 켜 주세요.',
  model: '얼굴 인식 파일을 불러오지 못했습니다. 터미널에서 pnpm run setup을 실행해 주세요.',
  unknown: '카메라를 켜지 못했습니다. 다시 시도해 주세요.',
}

export function CameraStatus() {
  const camera = useStore((s) => s.camera), problem = useStore((s) => s.problem)
  const text = { off: '', loading: '카메라를 준비하고 있습니다.', calibrating: '화면을 보고 편한 얼굴로 잠시 계세요. 정면을 맞추고 있습니다.', on: '', lost: '얼굴이 보이지 않습니다. 카메라 앞으로 와 주세요.', error: problem ? PROBLEMS[problem] : '' }[camera]
  return text ? <p className="status" role={camera === 'error' ? 'alert' : 'status'}>{text}</p> : null
}
