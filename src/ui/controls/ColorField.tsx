const SWATCHES = {
  skin: ['#f8d9c4', '#f2b799', '#d99a72', '#b0744f', '#8d5a3f', '#5b382a', '#a9c7a0', '#9fbfd1', '#f4e6da', '#eab8b4'],
  hair: ['#241c1c', '#4a2c22', '#6b3a2a', '#a8623a', '#d9a55c', '#efe2c4', '#dcd6ca', '#8c2f3b', '#3f5f46', '#2f5f7a'],
  any: ['#2f3136', '#f3efe6', '#d9583b', '#f0b43c', '#5d7a56', '#3f6f63', '#4b7fa0', '#34435f', '#8c2f3b', '#ee9c92'],
}
export const swatches = (key: string) => (/skin|patternColor|nose/.test(key) ? SWATCHES.skin : /^hair\.(color|tip)|brows|iris|line|ears\.color/.test(key) ? SWATCHES.hair : SWATCHES.any)

export function ColorField({ label, value, colors, onChange }: { label: string; value: string; colors: string[]; onChange: (v: string) => void }) {
  return (
    <div className="color" role="group" aria-label={label}>
      <span className="color-label">{label}</span>
      <div className="color-row">
        <label className="well" style={{ background: value }} title="색 직접 고르기"><input type="color" value={value} aria-label={`${label} 직접 고르기`} onChange={(e) => onChange(e.target.value)} /></label>
        {colors.map((c) => <button key={c} type="button" className="swatch" style={{ background: c }} aria-label={`${label} ${c}`} aria-pressed={c === value} onClick={() => onChange(c)} />)}
      </div>
    </div>
  )
}
