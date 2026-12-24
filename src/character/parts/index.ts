import { buildBack } from './back'
import { buildBuddy } from './buddy'
import { buildEars } from './ears'
import { buildEarwear } from './earwear'
import { buildFaceProp } from './faceProp'
import { buildGlasses } from './glasses'
import { buildHair } from './hair'
import { buildHairDeco } from './hairDeco'
import { buildHairExtra } from './hairExtra'
import { buildHat } from './hat'
import { buildNeckwear } from './neckwear'
import { buildNose } from './nose'
import { buildBody } from './outfit'
import type { Part } from './shared'

export { earsCovered } from './edges'

export const PARTS: Part[] = [
  { id: 'hair', deps: ['head.', 'hair.', 'acc.hat', 'acc.hatDepth'], mount: 'head', build: buildHair },
  { id: 'hairExtra', deps: ['head.', 'hair.'], mount: 'head', build: buildHairExtra },
  { id: 'ears', deps: ['head.', 'ears.', 'hair.'], mount: 'head', build: buildEars },
  { id: 'nose', deps: ['head.', 'mouth.nose'], mount: 'head', build: buildNose },
  { id: 'glasses', deps: ['head.', 'acc.glasses', 'acc.lens', 'eyes.spacing', 'eyes.y', 'hair.style', 'hair.volume'], mount: 'head', build: buildGlasses },
  { id: 'hat', deps: ['head.', 'acc.hat', 'hair.style', 'hair.volume'], mount: 'head', build: buildHat },
  { id: 'earwear', deps: ['head.', 'acc.ear', 'acc.hat', 'hair.style', 'hair.volume', 'hair.side'], mount: 'head', build: buildEarwear },
  { id: 'hairDeco', deps: ['head.', 'acc.hair', 'acc.hat', 'hair.style', 'hair.volume'], mount: 'head', build: buildHairDeco },
  { id: 'faceProp', deps: ['head.', 'acc.face', 'mouth.y'], mount: 'head', build: buildFaceProp },
  { id: 'body', deps: ['head.skin', 'head.gloss', 'outfit.'], mount: 'body', build: buildBody },
  { id: 'neck', deps: ['acc.neck', 'outfit.style'], mount: 'body', build: buildNeckwear },
  { id: 'back', deps: ['acc.back', 'outfit.'], mount: 'body', build: buildBack },
  { id: 'buddy', deps: ['acc.buddy', 'outfit.shoulder'], mount: 'body', build: buildBuddy },
]
