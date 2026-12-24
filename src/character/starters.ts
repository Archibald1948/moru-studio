import type { Spec } from './params'
import { FACE_PRESETS } from './presets'
import { completeSpec } from './spec'

const make = (name: string, patch: Spec) => ({ name, spec: completeSpec(patch) })
const look = (id: string) => FACE_PRESETS.find((p) => p.id === id)!.patch
export const STARTERS = [
  make('모루', {}),
  make('복숭아', {
    'head.skin': '#f8cdbb', 'head.width': 1.16, 'head.height': 0.9, 'head.cheek': 0.8, 'eyes.style': 'button', 'eyes.size': 0.86, 'eyes.iris': '#3b2524', 'eyes.spacing': 0.43, 'eyes.y': -0.1,
    'brows.style': 'dot', 'brows.color': '#c0695a', 'mouth.nose': 'none', 'mouth.style': 'cat', 'mouth.width': 0.8, 'mouth.y': -0.34, 'makeup.blush': 'dot', 'makeup.blushSize': 1.1, 'makeup.blushY': -0.26,
    'hair.style': 'none', 'ears.style': 'bunny', 'ears.inner': '#f29a91', 'outfit.style': 'crew', 'outfit.color': '#e5604d', 'outfit.trim': '#fff0e4', 'outfit.pattern': 'stripe',
  }),
  make('밤톨', {
    'head.skin': '#9a6547', 'head.square': 0.35, 'head.width': 1.12, 'eyes.iris': '#2f1c14', 'eyes.height': 1.15, 'eyes.lash': 'three', 'mouth.noseColor': '#7d4c34', 'makeup.blushColor': '#d9583b', 'mouth.teeth': 'buck',
    'hair.style': 'curly', 'hair.color': '#33211c', 'hair.tip': '#573226', 'hair.volume': 1.2, 'hair.bangs': 'center', 'hair.side': 0.45, 'hair.back': 0.4, 'ears.style': 'human', 'outfit.style': 'turtle', 'outfit.color': '#e0a63a', 'outfit.trim': '#c98722', 'acc.glasses': 'round', 'acc.glassesColor': '#f2e6cf',
    'eyes.line': '#24130f', 'brows.color': '#2c1a15', 'brows.style': 'thick',
  }),
  make('이끼', {
    'head.skin': '#a9c7a0', 'head.jaw': 0.5, 'head.crown': -0.4, 'head.pattern': 'muzzle', 'head.patternColor': '#dfe8c8', 'eyes.style': 'sleepy', 'eyes.iris': '#b5712d', 'eyes.pupil': 'slit', 'eyes.spacing': 0.42, 'eyes.line': '#2f4434', 'brows.style': 'none', 'mouth.nose': 'dash', 'mouth.noseColor': '#5f7f5c', 'mouth.line': '#38503c', 'mouth.width': 1.4, 'mouth.teeth': 'fang', 'eyes.lash': 'none',
    'hair.style': 'none', 'ears.style': 'horn', 'ears.own': true, 'ears.color': '#f0e6d2', 'outfit.style': 'hoodie', 'outfit.color': '#f0e6d2', 'outfit.trim': '#c9583c', 'makeup.freckles': 0.5, 'makeup.blushColor': '#d98a5c',
  }),
  make('우유', {
    'head.skin': '#f4e6da', 'eyes.style': 'cat', 'eyes.iris': '#39718a', 'eyes.odd': true, 'eyes.irisB': '#c98a2e', 'eyes.line': '#2a2c31', 'hair.style': 'smooth', 'hair.color': '#33363b', 'hair.tip': '#4c5158', 'hair.bangs': 'full', 'hair.bangsLength': 0.55, 'hair.side': 0.85, 'hair.back': 0.8, 'hair.clump': 0.25,
    'ears.style': 'cat', 'ears.own': true, 'ears.color': '#33363b', 'brows.style': 'flat', 'brows.color': '#33363b', 'mouth.style': 'lips', 'mouth.lip': '#c4504c', 'mouth.width': 0.8, 'mouth.noseColor': '#e3bda9', 'outfit.style': 'shirt', 'outfit.color': '#b8433a', 'outfit.trim': '#fbf4ea', 'acc.neck': 'bow', 'acc.neckColor': '#33363b', 'makeup.shadow': 0.4,
  }),
  make('숯', {
    'head.skin': '#c98a63', 'head.jaw': 0.4, 'head.square': 0.45, 'head.height': 1.05, 'eyes.style': 'almond', 'eyes.iris': '#6b4a2a', 'eyes.size': 0.88, 'eyes.height': 0.9, 'eyes.lash': 'none', 'brows.style': 'angry', 'brows.color': '#8f897c', 'hair.style': 'spiky', 'hair.color': '#dcd6ca', 'hair.volume': 1.1, 'hair.side': 0.15, 'hair.back': 0.2, 'hair.bangs': 'choppy', 'hair.bangsLength': 0.25,
    'outfit.style': 'hoodie', 'outfit.color': '#34435f', 'outfit.trim': '#f0b43c', 'acc.ear': 'headset', 'acc.earColor': '#f0b43c', 'mouth.nose': 'wide', 'mouth.noseColor': '#b87650', 'makeup.blush': 'none', 'makeup.mark': 'band', 'makeup.markColor': '#f3dcb9',
  }),
  make('소다', {
    ...look('girl-soft'), 'head.skin': '#f8d3c1', 'hair.color': '#4a2f2a', 'hair.tip': '#7a4a3c', 'eyes.iris': '#6a4030', 'eyes.line': '#3a2420', 'brows.color': '#5a3a32', 'mouth.lip': '#e0626a', 'mouth.noseColor': '#efb09c', 'makeup.blushColor': '#f08a86',
    'outfit.color': '#8fb3c9', 'outfit.trim': '#fdf6ea', 'outfit.inner': '#fffaf2', 'acc.hair': 'ribbon', 'acc.hairColor': '#e5707a', 'acc.neck': 'heart', 'acc.neckColor': '#e8c06a',
  }),
  make('자두', {
    ...look('girl-sharp'), 'head.skin': '#f3c6ab', 'hair.color': '#2c2226', 'hair.tip': '#8c2f45', 'eyes.iris': '#7a3b2e', 'eyes.line': '#24171a', 'brows.color': '#3a2a2c', 'mouth.lip': '#b8323f', 'mouth.noseColor': '#e2a083', 'makeup.shadowColor': '#a8505a',
    'outfit.color': '#2e2b33', 'outfit.trim': '#8c2f45', 'acc.ear': 'drop', 'acc.earColor': '#e8d9b8', 'acc.neck': 'choker', 'acc.neckColor': '#2e2b33', 'makeup.mark': 'mole', 'makeup.markX': 0.3, 'makeup.markY': -0.42,
  }),
  make('라임', {
    ...look('girl-short'), 'head.skin': '#f1bd9c', 'hair.color': '#e0a35c', 'hair.tip': '#f3cf8f', 'eyes.iris': '#4b7a5a', 'eyes.line': '#5a3826', 'brows.color': '#b87f45', 'mouth.lip': '#e2705c', 'mouth.noseColor': '#e59d7e',
    'outfit.color': '#fbf6ec', 'outfit.trim': '#33526e', 'outfit.inner': '#d9583b', 'acc.hair': 'star', 'acc.hairColor': '#f2c14e', 'acc.hairSide': true, 'makeup.freckles': 0.4,
  }),
  make('도윤', {
    ...look('boy-sharp'), 'head.skin': '#ecb795', 'hair.color': '#2a2423', 'hair.tip': '#40332f', 'eyes.iris': '#4a3024', 'eyes.line': '#241a18', 'brows.color': '#2a2423', 'mouth.noseColor': '#d99877',
    'outfit.color': '#34435f', 'outfit.trim': '#28344c', 'outfit.inner': '#f6f1e7', 'acc.neck': 'tie', 'acc.neckColor': '#b8433a',
  }),
]
