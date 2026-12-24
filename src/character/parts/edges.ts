import { num, str, type Spec } from '../params'
import { smooth } from '../surface'
import { lerp, rad } from './shared'

const THICK = 0.13
/** 뿌리에서 끝까지 이어지는 긴 머리 모양 */
export const LONG_STYLES = ['smooth', 'wave', 'bob', 'layer', 'curly', 'afro']
const CLUMPED = ['smooth', 'wave', 'layer']
/** 머리카락 위에 얹기만 하는 모자. 머리를 누르지 않는다. */
const OPEN_HATS = ['none', 'crown', 'tiara', 'halo', 'party', 'wreath']
export const hatCovers = (s: Spec) => !OPEN_HATS.includes(str(s, 'acc.hat'))
/** 머리 위에 물건을 얹을 때 띄울 높이 */
export const topLift = (s: Spec) => Math.max(hairLift(s) * (str(s, 'hair.style') === 'afro' ? 2.4 : 1), hatCovers(s) ? 0.3 : 0)
export const hairLift = (s: Spec) => {
  const st = str(s, 'hair.style')
  return st === 'none' ? 0 : st === 'buzz' ? 0.035 : THICK * num(s, 'hair.volume')
}
/** 모자 끝선. 이마 쪽은 눈을 가리지 않게 얕고 뒤통수 쪽은 깊다. */
export const hatEdge = (s: Spec) => (az: number) => rad(lerp(56, 74, num(s, 'acc.hatDepth')) + 9 * (1 - Math.cos(az)))

export function hairEdge(s: Spec) {
  const bangs = str(s, 'hair.bangs'), bl = num(s, 'hair.bangsLength'), buzz = str(s, 'hair.style') === 'buzz' || str(s, 'hair.style') === 'spiky'
  const clump = CLUMPED.includes(str(s, 'hair.style')) ? num(s, 'hair.clump') : 0, layer = str(s, 'hair.style') === 'layer'
  const side = lerp(74, buzz ? 100 : 172, num(s, 'hair.side')), back = lerp(96, buzz ? 118 : 205, num(s, 'hair.back'))
  const len = lerp(50, 82, bl)
  return (az: number) => {
    const deg = (az * 180) / Math.PI, a = Math.abs(deg)
    let front = 42
    if (bangs === 'full') front = len + 2 * Math.cos(az * 9)
    if (bangs === 'side') front = lerp(len + 5, 44, smooth(-34, 40, deg)) + smooth(38, 58, a) * 6
    if (bangs === 'center') front = 40 + (len - 30) * smooth(1, 42, a)
    if (bangs === 'choppy') front = len + 7 * Math.abs(((deg / 17 + 40) % 1) * 2 - 1) - 5
    if (bangs === 'see') front = 46
    if (bangs === 'round') front = len - 10 + 16 * smooth(4, 52, a)
    if (bangs === 'curtain') front = 38 + (len - 18) * smooth(2, 50, a) + 14 * smooth(30, 56, a)
    if (bangs === 'cover') front = lerp(len + 38, 44, smooth(-26, 34, deg))
    const s1 = smooth(48, 66, a), s2 = smooth(92, 125, a)
    let e = lerp(lerp(front, side, s1), back, s2)
    e += clump * 5 * Math.abs(Math.sin(az * 9 + 0.6)) * (0.4 + 0.6 * s1)
    if (layer) e += (3 + 7 * s1) * Math.abs(((deg / 24 + 40) % 1) * 2 - 1)
    return rad(e)
  }
}

/** 긴 옆머리가 사람 귀를 덮는지. 덮이면 머리카락을 뚫고 나오지 않게 귀를 만들지 않는다. */
export const earsCovered = (s: Spec) => LONG_STYLES.includes(str(s, 'hair.style')) && hairEdge(s)(Math.PI / 2) > rad(100)
