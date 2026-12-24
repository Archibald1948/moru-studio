import * as THREE from 'three'
import type { Look, SetId } from '../settings'
import { field } from './field'
import type { StageSet } from './kit'
import { news } from './news'
import { room } from './room'
import { show } from './show'

const BUILD: Record<SetId, () => StageSet> = { room, news, show, field }

/** 3D 배경을 고를 때만 만들고, 바꾸면 이전 것을 메모리에서 지운다. */
export class Backdrop {
  private id: SetId | null = null; private now: StageSet | null = null
  constructor(private scene: THREE.Scene) {}
  apply(look: Look) {
    const id = look.background === 'set' ? look.set : null
    if (id !== this.id) { this.dispose(); this.id = id; if (id) { this.now = BUILD[id](); this.scene.add(this.now.root) } }
    this.now?.paint(look.color)
  }
  set visible(v: boolean) { if (this.now) this.now.root.visible = v }
  dispose() {
    this.now?.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); const x = m.material as THREE.MeshBasicMaterial; x.map?.dispose(); x.dispose() } })
    this.now?.root.removeFromParent(); this.now = null; this.id = null
  }
}
