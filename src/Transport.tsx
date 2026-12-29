import { ChevronLeft, ChevronRight, Diamond, Pause, Play, SkipBack, SlidersHorizontal, Volume2 } from 'lucide-react';
import { PROPS } from './engine';
import { toggleKey, useStore } from './store';
import * as sound from './audio';

const S = useStore.getState;
const MAIN = PROPS.slice(0, 5);
const times = (keys: Partial<Record<string, { t: number }[]>>) => [...new Set(Object.values(keys).flatMap(k => k?.map(x => x.t) ?? []))].sort((a, b) => a - b);

export function Transport({ sheet, toggle }: { sheet: boolean; toggle: () => void }) {
  const { project: p, sel, t, playing } = useStore();
  const o = p.objects.find(x => x.id === sel);
  const keys = o ? times(o.keys) : [];
  const here = !!o && MAIN.every(k => o.keys[k]?.some(x => Math.abs(x.t - t) < 1e-3));
  const jump = (v: number | undefined) => { if (v !== undefined) useStore.setState({ t: v, playing: false }); };
  const keyframe = () => S().act(d => {
    const x = d.objects.find(q => q.id === sel)!;
    MAIN.forEach(k => { if (here === !!x.keys[k]?.some(f => Math.abs(f.t - t) < 1e-3)) toggleKey(x, k, t); });
  });
  const volume = p.audio?.volume ?? 1;
  return <div className="transport">
    <div className="buttons">
      <button aria-label="Ke awal" onClick={() => useStore.setState({ t: 0, playing: false })}><SkipBack size={17} /></button>
      <button className="primary play" aria-label={playing ? 'Jeda' : 'Putar'} onClick={() => useStore.setState({ playing: !playing })}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
      <button aria-label="Keyframe sebelumnya" disabled={!keys.some(k => k < t - 1e-3)} onClick={() => jump([...keys].reverse().find(k => k < t - 1e-3))}><ChevronLeft size={18} /></button>
      <button className="kf" disabled={!o} onClick={keyframe}><Diamond size={14} fill={here ? 'currentColor' : 'none'} />{here ? 'Hapus key' : 'Keyframe'}</button>
      <button aria-label="Keyframe berikutnya" disabled={!keys.some(k => k > t + 1e-3)} onClick={() => jump(keys.find(k => k > t + 1e-3))}><ChevronRight size={18} /></button>
      <button className={`sheet-toggle ${sheet ? 'on' : ''}`} aria-label="Properti" onClick={toggle}><SlidersHorizontal size={17} /></button>
    </div>
    <label className="volume"><Volume2 size={16} /><input type="range" aria-label="Volume backsound" min="0" max="1" step="0.05" value={volume}
      onPointerDown={S().checkpoint} onChange={e => { const v = +e.target.value; sound.setVolume(v); S().change(d => { d.audio = { ...sound.defaults, ...d.audio, volume: v }; }); }} />
      <span>{Math.round(volume * 100)}%</span></label>
  </div>;
}

/** Petunjuk keyframe sesuai keadaan sekarang. */
export function Coach() {
  const { project: p, sel, t, playing } = useStore();
  const o = p.objects.find(x => x.id === sel);
  if (playing) return null;
  const k = o ? times(o.keys) : [];
  const msg = !p.objects.length ? 'Mulai: tambah teks, bentuk, atau PNG dari deretan di atas'
    : !o ? 'Ketuk objek untuk memilihnya'
    : !k.length ? '1. Geser waktu ke 0, lalu ketuk Keyframe'
    : k.length === 1 ? (Math.abs(k[0] - t) < 1e-3 ? '2. Ketuk timeline di detik tujuan' : '3. Sekarang seret objeknya. Keyframe baru dibuat otomatis')
    : `${k.length} keyframe. Ketuk Putar, atau pindah waktu lalu seret lagi`;
  return <div className="coach">{msg}</div>;
}
