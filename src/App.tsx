import { ChangeEvent, PointerEvent, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Easing, PROPS, Project, render, size, SOLIDS, TextAnim, valueAt } from './engine';
import { addObject, empty, setProp, snap, useStore } from './store';
import { download, exportPNG, exportWebM, loadLocal, parseProject, saveLocal } from './io';
import * as sound from './audio';
import { Num } from './Num';
import { Bot, Guide, Home, Lab, Splash, Tutorial } from './Extras';
import { presets } from './presets';
import { exportGIF, exportMP4 } from './encode';
import { Timeline } from './Timeline';
import { Panel } from './Panel';
import { startMenu, stopMenu } from './menuMusic';
import { Coach, Transport } from './Transport';
import { Intro } from './Intro';
import { Projects, Quests } from './Pages';
import { check, quests } from './quests';
import { editorSteps, markSeen, missionSteps, seen, Tour } from './Tour';
import { Track, tracks } from './tracks';
import { onImage } from './engine';
import { ImagePlus } from 'lucide-react';
import './style.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/chakra-petch/400.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import { Box, Circle, Cone, Cylinder, Globe, Heart, Hexagon, Music, Redo2, Sparkles, Square, Star, Torus, Triangle, Type, Undo2 } from 'lucide-react';

const tools = [['text', 'Teks', Type], ['rect', 'Kotak', Square], ['ellipse', 'Elips', Circle], ['triangle', 'Segitiga', Triangle], ['star', 'Bintang', Star], ['heart', 'Hati', Heart], ['hexagon', 'Segi enam', Hexagon], ['particles', 'Partikel', Sparkles], ['cube', 'Kubus', Box], ['sphere', 'Bola', Globe], ['torus', 'Torus', Torus], ['cylinder', 'Silinder', Cylinder], ['cone', 'Kerucut', Cone]] as const;

const S = useStore.getState;
const replace = (project: Project) => { S().checkpoint(); useStore.setState({ project, sel: null, t: 0, playing: false, future: [] }); };
const edit = (fn: (o: Project['objects'][number]) => void) => { const id = S().sel; S().change(p => { const o = p.objects.find(x => x.id === id); if (o) fn(o); }); };
const remove = () => { const id = S().sel; if (!id) return; S().act(p => { p.objects = p.objects.filter(o => o.id !== id); }); useStore.setState({ sel: null }); };

function Stage() {
  const { project: p, t, sel, playing, audioRev } = useStore();
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ dx: number; dy: number; resize: boolean } | null>(null);
  useEffect(() => { render(ref.current!.getContext('2d')!, p, t, playing ? null : sel); }, [p, t, sel, playing, audioRev]);
  const [view, setView] = useState({ z: 1, x: 0, y: 0 });
  const [grid, setGrid] = useState(false);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const zoom = (f: number) => setView(v => ({ ...v, z: Math.min(6, Math.max(0.3, v.z * f)) }));
  const pinch = (e: PointerEvent) => {
    const m = touches.current;
    if (!m.has(e.pointerId)) return false;
    const before = [...m.values()];
    m.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (m.size !== 2) return false;
    const after = [...m.values()];
    const dist = (q: typeof before) => Math.hypot(q[0].x - q[1].x, q[0].y - q[1].y) || 1;
    const f = dist(after) / dist(before);
    setView(v => ({ z: Math.min(6, Math.max(0.3, v.z * f)), x: v.x + (after[0].x + after[1].x - before[0].x - before[1].x) / 2, y: v.y + (after[0].y + after[1].y - before[0].y - before[1].y) / 2 }));
    return true;
  };
  const release = (e: PointerEvent) => { touches.current.delete(e.pointerId); drag.current = null; };
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    c.save(); c.lineWidth = 2;
    if (grid) { c.strokeStyle = '#ffffff22'; c.beginPath(); for (let x = 120; x < p.w; x += 120) { c.moveTo(x, 0); c.lineTo(x, p.h); } for (let y = 120; y < p.h; y += 120) { c.moveTo(0, y); c.lineTo(p.w, y); } c.stroke(); }
    const o = p.objects.find(q => q.id === sel);
    if (o && !playing) {
      c.strokeStyle = '#B7FF38'; c.setLineDash([12, 10]); c.beginPath();
      if (valueAt(o, 'x', t) === p.w / 2) { c.moveTo(p.w / 2, 0); c.lineTo(p.w / 2, p.h); }
      if (valueAt(o, 'y', t) === p.h / 2) { c.moveTo(0, p.h / 2); c.lineTo(p.w, p.h / 2); }
      c.stroke();
    }
    if (o && !playing && (o.keys.x || o.keys.y)) {
      const ks = [...(o.keys.x ?? []), ...(o.keys.y ?? [])].map(k => k.t), a = Math.min(...ks), b = Math.max(...ks);
      c.setLineDash([]); c.strokeStyle = c.fillStyle = '#3da5ff'; c.lineWidth = 4; c.beginPath();
      for (let i = 0; i <= 60; i++) { const q = a + (b - a) * i / 60; c.lineTo(valueAt(o, 'x', q), valueAt(o, 'y', q)); }
      c.stroke();
      new Set(ks).forEach(q => { c.beginPath(); c.arc(valueAt(o, 'x', q), valueAt(o, 'y', q), 14, 0, 7); c.fill(); });
    }
    c.restore();
  }, [p, t, sel, playing, audioRev, grid]);
  const point = (e: PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) * p.w / r.width, y: (e.clientY - r.top) * p.h / r.height }; };
  const local = (o: Project['objects'][number], q: { x: number; y: number }) => {
    const a = -valueAt(o, 'rotation', t) * Math.PI / 180, s = valueAt(o, 'scale', t) || 1;
    const x = q.x - valueAt(o, 'x', t), y = q.y - valueAt(o, 'y', t);
    return { x: (x * Math.cos(a) - y * Math.sin(a)) / s, y: (x * Math.sin(a) + y * Math.cos(a)) / s };
  };
  const down = (e: PointerEvent) => {
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    ref.current!.setPointerCapture(e.pointerId);
    if (touches.current.size > 1) { drag.current = null; return; }
    const q = point(e), slack = 24 * p.w / ref.current!.getBoundingClientRect().width;
    const cur = p.objects.find(o => o.id === sel);
    let resize = false, hit = cur;
    if (cur && !cur.locked) { const l = local(cur, q), z = size(cur); resize = Math.hypot(l.x - z.w / 2, l.y - z.h / 2) * (valueAt(cur, 'scale', t) || 1) < slack; }
    if (!resize) hit = [...p.objects].reverse().find(o => { if (o.locked || o.hidden || t < (o.start ?? 0) || t > (o.end ?? p.duration)) return false; const l = local(o, q), z = size(o); return Math.abs(l.x) <= z.w / 2 && Math.abs(l.y) <= z.h / 2; });
    useStore.setState({ sel: hit?.id ?? null, playing: false });
    if (!hit || hit.locked) return;
    S().checkpoint();
    drag.current = { resize, dx: q.x - valueAt(hit, 'x', t), dy: q.y - valueAt(hit, 'y', t) };
  };
  const move = (e: PointerEvent) => {
    if (pinch(e)) return;
    const d = drag.current; if (!d) return;
    const q = point(e);
    edit(o => {
      if (d.resize) { const z = size(o); setProp(o, 'scale', Math.max(0.05, +(Math.hypot(q.x - valueAt(o, 'x', t), q.y - valueAt(o, 'y', t)) / Math.hypot(z.w / 2, z.h / 2)).toFixed(3)), t); }
      else {
        const slack = 10 * p.w / ref.current!.getBoundingClientRect().width;
        const near = (v: number, mid: number) => Math.abs(v - mid) < slack ? mid : Math.round(v);
        setProp(o, 'x', near(q.x - d.dx, p.w / 2), t); setProp(o, 'y', near(q.y - d.dy, p.h / 2), t);
      }
    });
  };
  return <main onWheel={e => zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1)}>
    <Coach />
    <div className="view">
      <button aria-label="Perkecil" onClick={() => zoom(1 / 1.25)}>−</button>
      <button onClick={() => setView({ z: 1, x: 0, y: 0 })}>{Math.round(view.z * 100)}%</button>
      <button aria-label="Perbesar" onClick={() => zoom(1.25)}>+</button>
      <button className={grid ? 'on' : ''} onClick={() => setGrid(!grid)}>Grid</button>
    </div>
    <canvas style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }} ref={ref} width={p.w} height={p.h} onPointerDown={down} onPointerMove={move} onPointerUp={release} onPointerCancel={release} />
  </main>;
}

onImage(() => useStore.setState({ audioRev: S().audioRev + 1 }));
/** Gambar diperkecil lalu disimpan di dalam proyek. */
async function addImage(file: File) {
  if (file.type !== 'image/png') return alert('Hanya file PNG. Hapus background-nya dulu, lalu simpan sebagai PNG.');
  const bmp = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = bmp.width * k; c.height = bmp.height * k;
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
  let clear = false;
  for (let i = 3; i < px.length && !clear; i += 4) clear = px[i] < 250;
  if (!clear) return alert('PNG ini masih punya background. Hapus background-nya dulu, lalu impor lagi.');
  const src = c.toDataURL('image/png'), p = S().project, fit = Math.min(1, p.w * 0.8 / c.width, p.h * 0.8 / c.height);
  addObject('image');
  const id = S().sel;
  S().change(d => { const o = d.objects.find(x => x.id === id)!; o.src = src; o.w = c.width * fit; o.h = c.height * fit; o.radius = 0; o.name = file.name.slice(0, 20); });
}

function App() {
  const { project: p, playing, past, future } = useStore();
  const [sheet, setSheet] = useState(false);
  const [splash, setSplash] = useState(true);
  const [intro, setIntro] = useState(true);
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 2800); return () => clearTimeout(id); }, [toast]);
  const [mission, setMission] = useState('');
  const [tour, setTour] = useState(() => !seen('ml-editor-tour'));
  const endTour = () => { setTour(false); markSeen('ml-editor-tour'); };
  const [help, setHelp] = useState(false);
  const work = (id: string) => { setMission(id); setHelp(true); setPage(''); setSheet(false); };
  const quest = quests.find(q => q[0] === mission);
  const track = p.audio?.track;
  const preview = useRef(false);
  useEffect(() => {
    if (!track) return;
    sound.builtin(track, p.duration).then(() => { useStore.setState({ audioRev: S().audioRev + 1 }); if (preview.current) { preview.current = false; useStore.setState({ playing: true }); } }).catch(() => setStatus('Backsound gagal dibuat'));
  }, [track, p.duration]);
  const pickTrack = (v: string) => {
    useStore.setState({ playing: false });
    preview.current = !!v;
    if (!v) { sound.clear(); useStore.setState({ audioRev: S().audioRev + 1 }); }
    S().act(d => { d.audio = { ...sound.defaults, ...d.audio, track: (v || undefined) as Track | undefined }; });
  };

  const [guide, setGuide] = useState(false);
  const [page, setPage] = useState('home');
  const [chat, setChat] = useState(false);
  const go = (v: string) => { if (v === 'tutorial') { setPage(''); setGuide(true); } else setPage(v); };
  const [menuSong, setMenuSong] = useState(() => !seen('ml-menu-mute'));
  const onMenu = !splash && (intro || page === 'home');
  useEffect(() => { if (menuSong && onMenu) void startMenu(); else stopMenu(); }, [menuSong, onMenu]);
  const toggleSong = () => { const on = !menuSong; setMenuSong(on); try { on ? localStorage.removeItem('ml-menu-mute') : localStorage.setItem('ml-menu-mute', '1'); } catch { /* mode privat */ } };
  useEffect(() => { const id = setTimeout(() => setSplash(false), 2200); return () => clearTimeout(id); }, []);
  const closeGuide = () => setGuide(false);
  const [status, setStatus] = useState('Memuat…');
  const [ready, setReady] = useState(false);
  useEffect(() => { if (!ready) return; const id = setTimeout(() => { const got = check(S().project); if (got.length) setToast(`Misi selesai: ${got.join(', ')}`); }, 700); return () => clearTimeout(id); }, [p, ready]);
  const [job, setJob] = useState<{ n: number; stop: AbortController } | null>(null);
  useEffect(() => { loadLocal().then(v => { if (v) useStore.setState({ project: v }); setReady(true); }).catch(() => setStatus('Penyimpanan gagal dibaca, simpan otomatis mati')); }, []);
  useEffect(() => {
    if (!ready) return;
    setStatus('Menyimpan…');
    const id = setTimeout(() => saveLocal(p).then(() => setStatus('Tersimpan')).catch(() => setStatus('Gagal menyimpan')), 500);
    return () => clearTimeout(id);
  }, [p, ready]);
  useEffect(() => {
    if (!playing) return;
    let id = 0, prev = S().t; const start = performance.now() - prev * 1000;
    const audio = () => S().project.audio ?? sound.defaults;
    sound.play(prev, S().project.duration, audio());
    const step = (now: number) => { const q = S().project; const next = ((now - start) / 1000) % q.duration; if (next < prev) sound.play(next, q.duration, audio()); prev = next; useStore.setState({ t: next }); id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => { cancelAnimationFrame(id); sound.stop(); useStore.setState({ t: snap(S().t, S().project) }); };
  }, [playing]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches('input,select')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? S().redo() : S().undo(); }
      else if (e.code === 'Space') { e.preventDefault(); useStore.setState({ playing: !S().playing }); }
      else if (e.key === 'Delete') remove();
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  const open = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    try { replace(parseProject(await f.text())); } catch (err) { alert((err as Error).message); }
  };
  const [format, setFormat] = useState('mp4');
  const video = async () => {
    const stop = new AbortController(); useStore.setState({ playing: false }); setJob({ n: 0, stop });
    try { await ({ mp4: exportMP4, webm: exportWebM, gif: exportGIF }[format as 'mp4'])(S().project, n => setJob({ n, stop }), stop.signal); } catch (err) { alert((err as Error).message); }
    setJob(null);
  };
  return (
    <div className="app">
      <header>
        <button className="brand" onClick={() => setPage('home')}>Motion<i>Lab</i></button>
        <input aria-label="Nama proyek" value={p.name} onFocus={S().checkpoint} onChange={e => S().change(d => { d.name = e.target.value; })} />
        <button className="icon" aria-label="Undo" onClick={S().undo} disabled={!past.length}><Undo2 size={18} /></button>
        <button className="icon" aria-label="Redo" onClick={S().redo} disabled={!future.length}><Redo2 size={18} /></button>
        <div className="menu">
          <details onClick={e => { if ((e.target as HTMLElement).tagName === 'BUTTON') e.currentTarget.open = false; }}><summary>Berkas</summary><div>
            <button onClick={() => replace(empty())}>Proyek baru</button>
            <label className="file">Buka proyek<input type="file" accept=".mlab,.json" onChange={open} /></label>
            <button onClick={() => download(new Blob([JSON.stringify(p)], { type: 'application/json' }), `${p.name}.mlab`)}>Simpan .mlab</button>
            <button onClick={() => exportPNG(p, S().t)}>Gambar PNG</button>
          </div></details>
          <button data-k="proyek" onClick={() => setPage('proyek')}>Proyek</button>
          <button onClick={() => setPage('lab')}>Lab</button>
          <button onClick={() => setPage('misi')}>Misi</button>
          <button onClick={() => setPage('panduan')}>Panduan</button>
          <button onClick={() => { setPage(''); setSheet(false); setTour(true); }}>Pandu</button>
          <button onClick={() => setChat(!chat)}>Asisten</button>
          
        </div>
        <small>{status}</small>
        <div className="export"><select className="song" aria-label="Backsound" value={p.audio?.track ?? ''} onChange={e => pickTrack(e.target.value)}><option value="">Backsound</option>{Object.entries(tracks).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>{job ? <button onClick={() => job.stop.abort()}>Batalkan {Math.round(job.n * 100)}%</button> : <><select aria-label="Format ekspor" value={format} onChange={e => setFormat(e.target.value)}><option value="mp4">MP4</option><option value="webm">WebM</option><option value="gif">GIF</option></select><button className="primary" onClick={video}>Ekspor</button></>}</div>
      </header>
      <nav aria-label="Tambah objek"><label className="addimg"><ImagePlus size={20} strokeWidth={1.6} />PNG<input type="file" accept="image/png" hidden onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) addImage(f).catch(() => alert('Gambar tidak bisa dibaca.')); }} /></label>{tools.map(([k, label, Icon]) => <button data-k={k} key={k} onClick={() => addObject(k)}><Icon size={20} strokeWidth={1.6} />{label}</button>)}</nav>
      <Stage />
      <Panel open={sheet} />
      <Transport sheet={sheet} toggle={() => setSheet(!sheet)} />
      <Timeline />
      {chat && <Bot go={v => { setChat(false); go(v); }} close={() => setChat(false)} />}
      {page === 'home' && !splash && !guide && <Home go={go} song={menuSong} toggleSong={toggleSong} />}
      {page === 'proyek' && <Projects close={() => setPage('')} />}
      {page === 'misi' && <Quests close={() => setPage('')} work={work} />}
      {quest && !page && <div className="mission"><div><b>{quest[1]}</b><span>{quest[3](p) ? 'Misi berhasil.' : mission === 'ramai' ? `${p.objects.length} dari 4 objek` : quest[2]}</span></div>
        {quest[3](p) ? <button className="primary" onClick={() => { setMission(''); setPage('misi'); }}>Misi lain</button> : <button onClick={() => setHelp(true)}>Bantu</button>}
        <button onClick={() => { setMission(''); setHelp(false); }}>Tutup</button></div>}
      {quest && help && !page && !quest[3](p) && <Tour key={mission} steps={missionSteps[mission]} close={() => setHelp(false)} />}
      {tour && !splash && !intro && !page && !guide && !chat && !mission && <Tour steps={editorSteps} close={endTour} />}
      {toast && <div className="toast" role="status">{toast}</div>}
      {page === 'lab' && <Lab close={() => setPage('')} />}
      {page === 'panduan' && <Guide close={() => setPage('')} />}
      {guide && !splash && <Tutorial close={closeGuide} />}
      {splash ? <Splash /> : intro && <Intro done={() => setIntro(false)} />}
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
