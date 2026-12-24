import { ImageIcon } from '@phosphor-icons/react'
import { useRef, useState } from 'react'
import { readArt } from '../../character/artFile'

export function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const file = useRef<HTMLInputElement>(null), [error, setError] = useState('')
  const pick = async (f?: File) => { if (!f) return; try { onChange(await readArt(f)); setError('') } catch (e) { setError((e as Error).message) } }
  return (
    <div className="image-field">
      <div className="image-row">
        {value && <img src={value} alt="올린 그림" />}
        <button type="button" className="button" onClick={() => file.current?.click()}><ImageIcon size={18} /><span>{value ? '다른 그림 고르기' : label}</span></button>
        {value && <button type="button" className="quiet" onClick={() => onChange('')}>그림 빼기</button>}
      </div>
      {!value && <p className="hint">배경이 투명한 PNG를 쓰면 로고나 스티커, 메이크업이 얼굴에 자연스럽게 얹힙니다.</p>}
      <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  )
}
