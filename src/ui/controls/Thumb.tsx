import { useEffect, useRef, useState } from 'react'
import type { Spec } from '../../character/params'
import type { View } from '../../stage/shots'
import { requestThumb } from '../../stage/thumbs'

/** 화면에 보일 때만 캐릭터를 그린다. */
export function Thumb({ spec, view, expression }: { spec: Spec; view: View; expression?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [url, setUrl] = useState('')
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect() } }, { rootMargin: '120px' })
    io.observe(ref.current!); return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!seen) return
    let cancel = () => {}
    const t = setTimeout(() => { cancel = requestThumb(spec, view, setUrl, expression) }, 220)
    return () => { clearTimeout(t); cancel() }
  }, [spec, view, expression, seen])
  return <span ref={ref} className="thumb">{url && <img src={url} alt="" draggable={false} />}</span>
}
