import { PointerEvent, useState } from 'react';
import { Easing, Obj, PROPS, SOLIDS, TextAnim, valueAt } from './engine';
import { setProp, toggleKey, useStore } from './store';
import { Num } from './Num';
import { presets } from './presets';
import * as sound from './audio';
import { Tools } from './Tools';

const S = useStore.getState;
const edit = (fn: (o: Obj) => void) => { const id = S().sel; S().change(p => { const o = p.objects.find(x => x.id === id); if (o) fn(o); }); };
const once = (fn: (o: Obj) => void) => { S().checkpoint(); edit(fn); };
const blends: [GlobalCompositeOperation, string][] = [['source-over', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['lighter', 'Add'], ['darken', 'Darken'], ['lighten', 'Lighten'], ['difference', 'Difference'], ['color-dodge', 'Color dodge']];

/** Grafik easing: seret dua pegangan untuk membentuk kurva. */
function Graph({ o, t }: { o: Obj; t: number }) {
  const start = PROPS.flatMap(k => o.keys[k] ?? []).filter(k => k.t <= t + 1e-3).sort((a, b) => b.t - a.t)[0];
  if (!start) return <p>Buat keyframe dulu (tab Ubah), lalu atur kurvanya di sini.</p>;
  const b = start.b ?? [0.4, 0, 0.2, 1];
  const set = (e: Easing, v?: number[]) => edit(x => PROPS.forEach(k => x.keys[k]?.forEach(f => { if (Math.abs(f.t - start.t) < 1e-3) { f.e = e; f.b = v; } })));
  const drag = (i: 0 | 2) => ({
    onPointerDown: (e: PointerEvent<SVGCircleElement>) => { e.currentTarget.setPointerCapture(e.pointerId); S().checkpoint(); },
    onPointerMove: (e: PointerEvent<SVGCircleElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const r = e.currentTarget.ownerSVGElement!.getBoundingClientRect(), v = [...b];
      v[i] = Math.min(1, Math.max(0, ((e.clientX - r.left) / r.width * 140 - 20) / 100));
      v[i + 1] = Math.min(1.5, Math.max(-0.5, (150 - (e.clientY - r.top) / r.height * 200) / 100));
      set('bezier', v);
    },
  });
  const X = (v: number) => 20 + v * 100, Y = (v: number) => 150 - v * 100;
  return <>
    <svg className="graph" viewBox="0 0 140 200" aria-label="Grafik easing">
      <rect x="20" y="50" width="100" height="100" fill="none" stroke="#252C25" />
      <path d={`M20 150 C${X(b[0])} ${Y(b[1])} ${X(b[2])} ${Y(b[3])} 120 50`} fill="none" stroke="#B7FF38" strokeWidth="2.5" />
      <path d={`M20 150L${X(b[0])} ${Y(b[1])}M120 50L${X(b[2])} ${Y(b[3])}`} stroke="#89918A" />
      <circle cx={X(b[0])} cy={Y(b[1])} r="9" fill="#F2F5F0" {...drag(0)} /><circle cx={X(b[2])} cy={Y(b[3])} r="9" fill="#F2F5F0" {...drag(2)} />
    </svg>
    <div className="actions">{(['linear', 'in', 'out', 'inout', 'back'] as Easing[]).map(e => <button key={e} className={start.e === e ? 'on' : ''} onClick={() => { S().checkpoint(); set(e); }}>{e}</button>)}</div>
  </>;
}

export function Panel({ open }: { open: boolean }) {
  const { project: p, sel, t } = useStore();
  const [tab, setTab] = useState('Ubah');
  const o = p.objects.find(x => x.id === sel);
  const num = (label: string, value: number, apply: (v: number) => void, step = 1, min?: number) =>
    <Num key={`${sel}-${label}`} label={label} value={value} apply={apply} step={step} min={min} onStart={S().checkpoint} />;
  const color = (label: string, value: string, apply: (v: string) => void) =>
    <label>{label}<input type="color" value={value} onFocus={S().checkpoint} onChange={e => apply(e.target.value)} /></label>;
  const cls = open ? 'open' : '';
  if (!o) return <aside className={cls}><h2>Kanvas</h2>
    <label>Ukuran<select value={`${p.w}x${p.h}`} onChange={e => { const [w, h] = e.target.value.split('x').map(Number); S().act(d => { d.w = w; d.h = h; }); }}>
      {[...new Set(['1920x1080', '1080x1920', '1080x1080', `${p.w}x${p.h}`])].map(x => <option key={x}>{x}</option>)}</select></label>
    {num('Durasi (dtk)', p.duration, v => S().change(d => { d.duration = Math.min(60, v); }), 1, 1)}
    <label>FPS<select value={p.fps} onChange={e => S().act(d => { d.fps = +e.target.value; })}><option>30</option><option>60</option></select></label>
    {color('Latar', p.bg, v => S().change(d => { d.bg = v; }))}
    <label>Audio (MP3/WAV)<input type="file" accept=".mp3,.wav,audio/*" onChange={async e => {
      const f = e.target.files?.[0]; if (!f) return; useStore.setState({ playing: false });
      try { await sound.load(f); S().change(d => { if (d.audio) d.audio.track = undefined; }); useStore.setState({ audioRev: S().audioRev + 1 }); } catch { alert('Berkas audio tidak bisa dibaca.'); }
    }} /></label>
    {num('Volume (0–1)', (p.audio ?? sound.defaults).volume, v => S().change(d => { d.audio = { ...sound.defaults, ...d.audio, volume: Math.min(1, v) }; }), 0.1, 0)}
  </aside>;
  const split = () => {
    const end = o.end ?? p.duration;
    if (t <= (o.start ?? 0) || t >= end) return;
    S().act(d => { const a = d.objects.find(x => x.id === o.id)!, b = structuredClone(a); a.end = t; b.start = t; b.end = end; b.id += 's' + Date.now(); b.name += ' (2)'; d.objects.splice(d.objects.indexOf(a) + 1, 0, b); });
  };
  return <aside className={cls}>
    <div className="tabs" role="tablist">{['Ubah', 'Warna', 'Efek', 'Kurva', 'Alat'].map(n => <button role="tab" aria-selected={tab === n} key={n} className={tab === n ? 'on' : ''} onClick={() => setTab(n)}>{n}</button>)}</div>
    {tab === 'Ubah' && <>
      {PROPS.filter(k => SOLIDS.includes(o.kind) || (k !== 'rx' && k !== 'ry')).map(k => <div className="prop" key={k}>
        {num(k, valueAt(o, k, t), v => edit(x => setProp(x, k, v, t)), k === 'scale' || k === 'opacity' ? 0.1 : 1)}
        <button aria-label={`Keyframe ${k}`} className={o.keys[k]?.some(x => Math.abs(x.t - t) < 1e-3) ? 'on' : ''} onClick={() => once(x => toggleKey(x, k, t))}>◆</button></div>)}
      {o.kind === 'text' ? <>
        <label>Teks<input value={o.text} onFocus={S().checkpoint} onChange={e => edit(x => { x.text = e.target.value; })} /></label>
        {num('Ukuran font', o.fontSize, v => edit(x => { x.fontSize = v; }), 1, 8)}
        <label>Animasi teks<select value={o.anim ?? 'none'} onChange={e => once(x => { x.anim = e.target.value as TextAnim; })}><option value="none">Tanpa</option><option value="type">Typewriter</option><option value="words">Kata per kata</option><option value="stagger">Letter stagger</option></select></label>
      </> : <>{num('Lebar', o.w, v => edit(x => { x.w = v; }), 1, 1)}{num('Tinggi', o.h, v => edit(x => { x.h = v; }), 1, 1)}</>}
      {o.kind === 'particles' && <>{num('Jumlah', o.count ?? 120, v => edit(x => { x.count = Math.min(1000, v); }), 10, 1)}{num('Kecepatan', o.speed ?? 400, v => edit(x => { x.speed = v; }), 20, 0)}{num('Gravitasi', o.gravity ?? 300, v => edit(x => { x.gravity = v; }), 20)}{num('Sebaran', o.spread ?? 90, v => edit(x => { x.spread = v; }), 5, 0)}</>}
    </>}
    {tab === 'Warna' && <>
      {color('Isi', o.fill, v => edit(x => { x.fill = v; }))}
      <label><span><input type="checkbox" checked={!!o.fill2} onChange={e => once(x => { x.fill2 = e.target.checked ? '#3da5ff' : undefined; })} /> Gradasi</span></label>
      {o.fill2 && color('Warna kedua', o.fill2, v => edit(x => { x.fill2 = v; }))}
      {num('Tebal border', o.strokeW ?? 0, v => edit(x => { x.strokeW = v; }), 2, 0)}
      {color('Warna border', o.stroke ?? '#ffffff', v => edit(x => { x.stroke = v; }))}
      {o.kind === 'rect' && num('Radius sudut', o.radius, v => edit(x => { x.radius = v; }), 2, 0)}
    </>}
    {tab === 'Efek' && <>
      <label>Blending<select value={o.blend ?? 'source-over'} onChange={e => once(x => { x.blend = e.target.value as GlobalCompositeOperation; })}>{blends.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
      {num('Bayangan (jarak)', o.shadow ?? 0, v => edit(x => { x.shadow = v; }), 4, 0)}
      {num('Glow', o.glow ?? 0, v => edit(x => { x.glow = v; }), 5, 0)}
      {num('Blur', o.blur ?? 0, v => edit(x => { x.blur = v; }), 1, 0)}
      {num('Reaksi audio', o.react ?? 0, v => edit(x => { x.react = v; }), 0.1, 0)}
      <div className="actions">{Object.entries(presets).map(([n, apply]) => <button key={n} onClick={() => once(x => apply(x, t))}>{n}</button>)}</div>
    </>}
    {tab === 'Kurva' && <Graph o={o} t={t} />}
    {tab === 'Alat' && <Tools />}
    <h2>Layer</h2><div className="actions">
      <button onClick={split}>Potong di playhead</button>
      <button onClick={() => S().act(d => { const c = structuredClone(o); c.id += 'c' + Date.now(); c.name += ' salinan'; c.base.x += 40; c.keys.x?.forEach(k => { k.v += 40; }); d.objects.push(c); })}>Duplikat</button>
      <button onClick={() => S().act(d => { const i = d.objects.findIndex(x => x.id === o.id); d.objects.push(...d.objects.splice(i, 1)); })}>Ke depan</button>
      <button onClick={() => once(x => { x.hidden = !x.hidden; })}>{o.hidden ? 'Tampilkan' : 'Sembunyikan'}</button>
      <button onClick={() => once(x => { x.locked = !x.locked; })}>{o.locked ? 'Buka kunci' : 'Kunci'}</button>
      <button onClick={() => { S().act(d => { d.objects = d.objects.filter(x => x.id !== o.id); }); useStore.setState({ sel: null }); }}>Hapus</button>
      <button onClick={() => useStore.setState({ sel: null })}>Atur kanvas</button>
    </div>
  </aside>;
}
