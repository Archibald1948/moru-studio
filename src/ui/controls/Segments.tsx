export function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <fieldset className="choice"><legend>{label}</legend><div className="segments">{options.map(([id, l]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => onChange(id)}>{l}</button>)}</div></fieldset>
}
