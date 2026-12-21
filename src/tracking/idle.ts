import { neutralPose, type Pose } from './pose'

/** 카메라가 꺼져 있을 때 캐릭터가 살아 있어 보이게 하는 작은 움직임: 호흡, 깜빡임, 시선 옮기기 */
export class Idle {
  private nextBlink = 1.6; private blinkAt = -1
  private nextLook = 2.4; private lookX = 0; private lookY = 0
  pose(t: number, calm: boolean): Pose {
    const p = neutralPose()
    if (t > this.nextBlink) { this.blinkAt = t; this.nextBlink = t + 2 + Math.random() * 3.6 }
    const b = (t - this.blinkAt) / 0.2
    p.blinkL = p.blinkR = this.blinkAt >= 0 && b < 1 ? Math.sin(b * Math.PI) : 0
    if (calm) return p
    if (t > this.nextLook) {
      const home = Math.random() < 0.55
      this.lookX = home ? 0 : (Math.random() - 0.5) * 1.1; this.lookY = home ? 0 : (Math.random() - 0.4) * 0.5
      this.nextLook = t + 1.4 + Math.random() * 2.8
    }
    p.gazeX = this.lookX; p.gazeY = this.lookY
    p.yaw = Math.sin(t * 0.55) * 0.09 + this.lookX * 0.14; p.pitch = Math.sin(t * 0.83) * 0.025 - this.lookY * 0.08
    p.roll = Math.sin(t * 0.41) * 0.035; p.y = Math.sin(t * 1.5) * 0.035
    return p
  }
}
