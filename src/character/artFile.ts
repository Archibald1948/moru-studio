import { ART_LIMIT } from './params'

const SIZE = 512
/** 고른 그림을 캐릭터 파일에 담을 수 있는 크기로 줄인다. 투명한 부분은 그대로 남는다. */
export async function readArt(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image(); img.src = url
    await img.decode().catch(() => { throw new Error('그림을 열 수 없습니다. PNG, JPG, WebP 파일을 골라 주세요.') })
    for (const [size, q] of [[SIZE, 0.9], [SIZE, 0.7], [320, 0.7]]) {
      const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight, 1)), cv = document.createElement('canvas')
      cv.width = Math.max(1, Math.round((img.naturalWidth || size) * k)); cv.height = Math.max(1, Math.round((img.naturalHeight || size) * k))
      cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height)
      const out = cv.toDataURL('image/webp', q)
      if (out.length <= ART_LIMIT) return out
    }
    throw new Error('그림이 너무 큽니다. 더 단순하거나 작은 그림을 골라 주세요.')
  } finally { URL.revokeObjectURL(url) }
}
