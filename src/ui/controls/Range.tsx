export function Range({ label, value, min, max, def, onChange }: { label: string; value: number; min: number; max: number; def?: number; onChange: (v: number) => void }) {
  const pct = ((value - min) / (max - min)) * 100
  const reset = def !== undefined ? () => onChange(def) : undefined
  return (
    <label className="range" title={reset && '두 번 누르면 처음 값으로 돌아갑니다'}>
      <span className="range-head"><span>{label}</span><output>{Math.round(pct)}</output></span>
      <input type="range" min={min} max={max} step={(max - min) / 100} value={value} onChange={(e) => onChange(+e.target.value)} onDoubleClick={reset}
        aria-label={label} aria-valuetext={`${Math.round(pct)}`} style={{ '--pct': `${pct}%` } as React.CSSProperties} />
    </label>
  )
}
