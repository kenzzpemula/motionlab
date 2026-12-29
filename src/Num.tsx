import { useState } from 'react';
/** Kolom angka: draf bebas diketik, hanya nilai valid yang diterapkan. */
export function Num({ label, value, apply, step = 1, min, onStart }: { label: string; value: number; apply: (v: number) => void; step?: number; min?: number; onStart: () => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return <label>{label}<input type="number" inputMode="decimal" step={step} min={min} value={draft ?? String(+value.toFixed(2))}
    onFocus={onStart} onBlur={() => setDraft(null)}
    onChange={e => { setDraft(e.target.value); const v = e.target.valueAsNumber; if (Number.isFinite(v) && (min === undefined || v >= min)) apply(v); }} /></label>;
}
