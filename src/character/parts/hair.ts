import * as THREE from 'three'
import { hairMaterial, vinyl } from '../materials'
import { num, str, type Spec } from '../params'
import { headShape, shellGeometry, smooth } from '../surface'
import { hairEdge, hairLift, hatCovers, hatEdge, LONG_STYLES } from './edges'
import { buildLocks } from './hairLocks'
import { V, group, lerp, mesh, on, rad } from './shared'

export function buildHair(s: Spec) {
  const style = str(s, 'hair.style')
  if (style === 'none') return null
  const h = headShape(s), edge = hairEdge(s), lift = hairLift(s), clump = num(s, 'hair.clump')
  const long = LONG_STYLES.includes(style), puffy = style === 'curly' || style === 'afro'
  const { mat, paint } = hairMaterial(str(s, 'hair.color'), long ? str(s, 'hair.tip') : str(s, 'hair.color'), num(s, 'hair.gloss'), long ? str(s, 'hair.mix') : 'tip')
  const hat = hatCovers(s), limit = hatEdge(s)
  const cover = (phi: number, az: number) => hat && phi < limit(az) + 0.03
  const thick = (az: number, t: number) => {
    const phi = edge(az) * t
    let k = lift * (puffy ? 0.6 : style === 'spiky' ? 0.45 : 1)
    if (style === 'wave') k *= 1 + smooth(0.25, 0.5, t) * (0.2 + 0.42 * Math.sin(phi * 9 + 1.5 * Math.sin(az * 3)))
    if (style === 'bob') k *= 1 + 0.75 * Math.sin(Math.PI * smooth(0.42, 1, t)) * smooth(0.6, 1.1, Math.abs(az))
    if (style === 'layer') k *= 1 + 0.3 * (((t * 3.2) % 1) - 0.4) * smooth(0.2, 0.4, t)
    if (style === 'smooth' || style === 'wave' || style === 'layer') k *= 1 - clump * 0.34 * (0.5 + 0.5 * Math.cos(az * 18 + 1.2)) * smooth(0.12, 0.55, t)
    return cover(phi, az) ? Math.min(k, 0.05) : k
  }
  const g = group(mesh(paint(shellGeometry(h, { edge, thick, hang: rad(104), az: 216 })), mat))

  g.add(buildLocks(s, h, mat, paint))

  if (puffy || style === 'spiky') {
    const curly = puffy, afro = style === 'afro', count = curly ? 250 : 120
    const spots: { p: THREE.Vector3; n: THREE.Vector3; t: number }[] = []
    for (let i = 0; i < count; i++) {
      // 황금각 나선: 뭉치거나 줄지어 보이지 않게 고르게 퍼뜨린다.
      const y = 1 - (i / (count - 1)) * 1.62, phi = Math.acos(y), az = ((i * 2.399963) % (Math.PI * 2)) - Math.PI
      if (phi > edge(az) - 0.03 || cover(phi, az)) continue
      const { p, n } = on(h, az, Math.min(phi, rad(104)), lift * (afro ? 1.7 : 0.35))
      if (phi > rad(104)) p.y -= phi - rad(104)
      spots.push({ p, n, t: phi / edge(az) })
    }
    const vol = num(s, 'hair.volume')
    let geo: THREE.BufferGeometry
    if (curly) geo = new THREE.IcosahedronGeometry(afro ? 0.2 : 0.125, 3)
    else {
      geo = new THREE.LatheGeometry([[0.0, 0.62], [0.018, 0.6], [0.075, 0.38], [0.125, 0.15], [0.13, 0], [0, -0.06]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 14)
    }
    const im = new THREE.InstancedMesh(geo, vinyl('#ffffff', num(s, 'hair.gloss')), spots.length)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), dir = V(0, 0, 0), sc = V(1, 1, 1)
    const c1 = new THREE.Color(str(s, 'hair.color')), c2 = new THREE.Color(curly ? str(s, 'hair.tip') : str(s, 'hair.color')), c = new THREE.Color()
    spots.forEach(({ p, n, t }, i) => {
      const j = ((i * 7919) % 97) / 97
      if (curly) { q.identity(); sc.setScalar((0.75 + j * 0.5) * Math.sqrt(vol)) }
      else {
        dir.copy(n).add(V(0, 0.35, -0.12)).normalize(); q.setFromUnitVectors(up, dir)
        const k = 0.75 + j * 0.45; sc.set(1.05, k * vol * lerp(1, 0.55, t), 1.05)
      }
      im.setMatrixAt(i, m.compose(p, q, sc))
      im.setColorAt(i, c.copy(c1).lerp(c2, smooth(0.4, 1, t) * 0.9 + j * 0.1))
    })
    im.castShadow = im.receiveShadow = true
    g.add(im)
  }
  return g
}
