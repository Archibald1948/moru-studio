import * as THREE from 'three'
import { FLOOR, around, group, mat, put, seeded, tint, floor, type StageSet } from './kit'

export function field(): StageSet {
  const top = new THREE.Color(), low = new THREE.Color('#f6efdf')
  const sky = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: top }, low: { value: low } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 low; varying float h; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(-0.05, 0.5, h)), 1.0);\n#include <colorspace_fragment>\n}',
  })
  const root = group(new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), sky), floor(mat('#8fae66', 1), 39))
  const rnd = seeded(5), greens = ['#7d9f5c', '#94b26c', '#6d9159'].map((c) => mat(c, 1))
  for (let i = 0; i < 16; i++) { const h = put(new THREE.SphereGeometry(1, 40, 24), greens[i % 3], 0, 0, 0), s = 5 + rnd() * 4; h.scale.set(s, 1.6 + rnd() * 1.6, s); around(h, (i / 16) * Math.PI * 2 + rnd() * 0.2, 24 + rnd() * 6); h.position.y = FLOOR - 0.2; root.add(h) }
  const trunk = mat('#7a5a44'), crown = [mat('#5f8a57', 0.95), mat('#76a05f', 0.95)]
  for (const [a, r, s] of [[-0.3, 14, 1.25], [0.4, 12, 1], [0.24, 18, 1.1], [-0.62, 17, 1], [1.2, 13, 1.1], [-1.3, 13, 1.2], [1.9, 15, 1], [-2.1, 15, 1]]) {
    const t = group(put(new THREE.CylinderGeometry(0.16, 0.24, 2, 16), trunk, 0, 1, 0)); for (const [x, y, z, q] of [[0, 2.9, 0, 1.25], [0.75, 2.4, 0.2, 0.85], [-0.75, 2.5, 0.1, 0.9]]) t.add(put(new THREE.SphereGeometry(q, 28, 20), crown[q > 1 ? 0 : 1], x, y, z))
    t.scale.setScalar(s); around(t, a, r); t.position.y = FLOOR; root.add(t)
  }
  const white = new THREE.MeshBasicMaterial({ color: '#fffdf6' })
  for (let i = 0; i < 9; i++) { const c = group(); for (let j = 0; j < 4; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), white); b.position.set((j - 1.5) * 1.1, Math.sin(j * 1.9) * 0.25, 0); b.scale.setScalar(0.75 + 0.45 * Math.sin((j + 0.5) * 0.78)); c.add(b) } c.scale.set(1, 0.62, 0.6); around(c, -0.32 + i * 0.7, 32); c.position.y = 6 + rnd() * 3.5; root.add(c) }
  const petals = ['#fff6e6', '#f0b43c', '#e5806a'].map((c) => mat(c)), flower = new THREE.SphereGeometry(0.07, 10, 8)
  for (let i = 0; i < 150; i++) { const f = put(flower, petals[i % 3], 0, 0, 0); around(f, rnd() * Math.PI * 2, 4 + rnd() * 12); f.position.y = FLOOR + 0.1; root.add(f) }
  return { root, paint: (c) => { top.copy(tint(c, '#6fb2dc', 0.6)) } }
}
