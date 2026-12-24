export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => onChange(!on)}><span>{label}</span><i aria-hidden /></button>
}
