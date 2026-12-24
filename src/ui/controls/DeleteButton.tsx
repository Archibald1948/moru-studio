import { useState } from 'react'

/** 한 번 누르면 빨간색으로 다시 묻고, 한 번 더 눌러야 지운다. */
export function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [asking, setAsking] = useState(false)
  return <button type="button" className="quiet" data-danger={asking} onBlur={() => setAsking(false)} onClick={() => { if (asking) onDelete(); setAsking(!asking) }}>{asking ? '정말 지우기' : '지우기'}</button>
}
