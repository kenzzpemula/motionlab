import { useEffect, useRef, useState } from 'react';
import { render } from './engine';
import { useStore } from './store';
import { answer, addShape, commands } from './bot';
import { applyMotion, colors, library, Motion } from './library';
import { shapes } from './shapes';
import { categories, templates } from './templates';
import { BookOpen, FlaskConical, FolderOpen, Trophy, Volume2, VolumeX } from 'lucide-react';
import { labSteps, Tour } from './Tour';

export const hints = [
  'Seret objek ke tengah kanvas, ia akan menempel.', 'Cubit dengan dua jari untuk zoom.', 'Ketuk angka persen untuk mengembalikan zoom.', 'Tombol Grid membantu meratakan objek.',
  'Ketuk berlian di samping properti untuk membuat keyframe.', 'Seret keyframe di timeline untuk mengatur waktu.', 'Easing Overshoot memberi efek membal.', 'Undo tersedia di bar atas.',
  'Ketik "bantuan" di asisten untuk semua perintah.', 'Ketik "semua muncul" agar objek tampil bergiliran.', 'Ketik "tulis Halo" untuk membuat teks langsung.', 'Ketik "latar navy" untuk mengganti latar.',
  'Di Lab, tombol Acak memberi ide gerakan.', 'Lab bisa memasang gerakan ke semua objek sekaligus.', 'Playhead menentukan awal preset.', 'Kunci objek latar agar tidak tergeser.',
  'Sembunyikan objek untuk fokus pada yang lain.', 'Glow cocok untuk judul di latar gelap.', 'Blur kecil memberi kesan kedalaman.', 'Partikel dengan sebaran 360 menjadi ledakan.',
  'Gravitasi negatif membuat partikel naik.', 'Kubus 3D: keyframe rx dan ry untuk memutarnya.', 'Metalness tinggi membuat 3D tampak logam.', 'Letter stagger cocok untuk judul pendek.',
  'Typewriter cocok untuk kalimat.', 'Impor lagu di Properti kanvas.', 'Reaksi audio membuat objek berdetak mengikuti lagu.', 'Fade out 1 detik membuat akhir lagu halus.',
  'Ukuran 1080x1920 cocok untuk video vertikal.', 'GIF paling pas untuk animasi pendek.', 'MP4 paling lancar di Chrome.', 'Simpan .mlab sebagai cadangan proyek.',
  'Musik di bar atas hanya untuk menemani mengedit.', 'Biarkan layar menyala saat ekspor WebM.', 'Durasi proyek bisa sampai 60 detik.', 'Tekan spasi di keyboard untuk putar atau jeda.',
  'Duplikat lalu geser untuk pola berulang.', 'Ke depan memindahkan objek ke lapisan teratas.', 'Template bisa dibatalkan dengan Undo.', 'Mulai dari sedikit objek agar pesannya jelas.',
];

export const Splash = () => <div className="splash" role="status" aria-label="Memuat MotionLab">
  <b>{Array.from('MotionLab').map((c, i) => <span key={i} style={{ animationDelay: `${i * 0.07}s` }}>{c}</span>)}</b>
  <div className="track">{[0, 1, 2, 3, 4].map(i => <i key={i} style={{ left: `${i * 25}%`, animationDelay: `${0.2 + i * 0.4}s` }} />)}<u /></div>
  <p>Versi 1.1</p>
</div>;
function Head({ title, close }: { title: string; close: () => void }) { return <div className="head"><h2>{title}</h2><button onClick={close}>Tutup</button></div>; }

/** Pratinjau hidup: proyek sungguhan yang diputar ulang. */
function Preview({ name }: { name: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [p] = useState(() => templates[name]());
  useEffect(() => {
    const c = ref.current!.getContext('2d')!; c.setTransform(0.25, 0, 0, 0.25, 0, 0);
    let id = 0;
    const step = (now: number) => { render(c, p, (now / 1000) % 4); id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [p]);
  return <canvas ref={ref} width={p.w / 4} height={p.h / 4} />;
}
const how = [['Taruh objek', 'Teks, bentuk, partikel, atau benda 3D. Geser langsung di kanvas.'], ['Beri gerakan', 'Pilih gerakan jadi, rancang sendiri di Lab, atau atur keyframe satu per satu.'], ['Bawa pulang', 'Ekspor MP4, WebM, atau GIF. Semua diproses di perangkatmu.']];
const menus = [['proyek', 'Proyek', 'Karya tersimpan', FolderOpen], ['lab', 'Lab gerak', 'Rancang gerakan', FlaskConical], ['misi', 'Misi', 'Belajar sambil main', Trophy], ['panduan', 'Panduan', 'Cari petunjuk', BookOpen]] as const;
export function Home({ go, song, toggleSong }: { go: (v: string) => void; song: boolean; toggleSong: () => void }) {
  const [cat, setCat] = useState(Object.keys(categories)[0]);
  const p = useStore(s => s.project);
  const open = (name: string) => { useStore.getState().checkpoint(); useStore.setState({ project: templates[name](), sel: null, t: 0, playing: true }); go(''); };
  return <div className="page home">
    <header className="top"><span className="brand">Motion<i>Lab</i></span><small>Versi 1.1</small></header>
    <div className="bento" role="navigation" aria-label="Menu utama">{menus.map(([v, a, b, Icon]) => <button key={v} className={v} onClick={() => go(v)}><Icon size={26} strokeWidth={1.5} /><b>{a}</b><span>{b}</span></button>)}
      <button className="music" aria-pressed={song} onClick={toggleSong}>{song ? <Volume2 size={20} /> : <VolumeX size={20} />}<b>Musik menu {song ? 'nyala' : 'mati'}</b></button></div>
    <section className="hero">
      <h1>Make ideas <em>move.</em></h1>
      <p>Studio animasi kecil di browser HP-mu. Buat judul video, promo, atau logo bergerak tanpa pasang aplikasi edit.</p>
      <div className="actions"><button className="primary" onClick={() => go('')}>{p.objects.length ? `Lanjutkan ${p.name}` : 'Mulai dari kanvas kosong'}</button><button onClick={() => go('tutorial')}>Lihat cara pakai</button></div>
      <Preview name="Logo reveal" />
    </section>
    <section><h2>Cara kerjanya</h2><ol className="how">{how.map(([a, b]) => <li key={a}><b>{a}</b><p>{b}</p></li>)}</ol></section>
    <section><h2>{Object.keys(templates).length} template</h2>
      <div className="cats">{Object.keys(categories).map(c => <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="gallery">{categories[cat].map(n => <button key={n} onClick={() => open(n)}><Preview name={n} /><span>{n}</span></button>)}</div></section>
    <section className="lab-pitch"><h2>Gerakanmu sendiri</h2><p>Di Lab kamu mengatur arah, skala, putaran, dan durasi sambil melihat hasilnya langsung.</p><button onClick={() => go('lab')}>Buka Lab</button></section>
  </div>;
}
export function Guide({ close }: { close: () => void }) {
  const [q, setQ] = useState('');
  const match = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  return <div className="page"><Head title="Buku panduan" close={close} />
    <input aria-label="Cari petunjuk" placeholder="Cari petunjuk atau perintah" value={q} onChange={e => setQ(e.target.value)} />
    <h3>Petunjuk</h3><ol>{hints.filter(match).map(h => <li key={h}>{h}</li>)}</ol>
    <h3>Perintah asisten</h3><p>{commands.filter(match).join(', ')}</p>
  </div>;
}
export function Lab({ close }: { close: () => void }) {
  const [tour, setTour] = useState(() => { try { return !localStorage.getItem('ml-lab-tour'); } catch { return true; } });
  const endTour = () => { setTour(false); try { localStorage.setItem('ml-lab-tour', '1'); } catch { /* mode privat */ } };
  const [m, setM] = useState<Motion>({ x: -600, scale: 0.3, rotation: -90, opacity: 0, dur: 1, e: 'back' });
  const [all, setAll] = useState(false);
  const [note, setNote] = useState('');
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const o = { id: 'lab', kind: 'star' as const, name: '', w: 260, h: 260, radius: 0, fill: '#B7FF38', text: '', fontSize: 80, keys: {}, base: { x: 800, y: 450, scale: 1, rotation: 0, opacity: 1, rx: 0, ry: 0 } };
    applyMotion(o, m, 0);
    let id = 0;
    const step = (now: number) => { render(c, { name: '', w: 1600, h: 900, bg: '#090B0A', duration: 8, fps: 30, objects: [o] }, (now / 1000) % (m.dur + 0.6)); id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, [m]);
  const slider = (k: 'x' | 'y' | 'scale' | 'rotation' | 'opacity' | 'dur', label: string, min: number, max: number, step: number) =>
    <label>{label}: {+(m[k] ?? (k === 'scale' || k === 'opacity' ? 1 : 0)).toFixed(1)}<input type="range" min={min} max={max} step={step} value={m[k] ?? (k === 'scale' || k === 'opacity' ? 1 : 0)} onChange={e => setM({ ...m, [k]: +e.target.value })} /></label>;
  const apply = () => {
    const { sel, t, act, project } = useStore.getState();
    if (!all && !sel) return setNote('Pilih objek di editor dulu, atau centang Semua objek.');
    if (!project.objects.length) return setNote('Kanvas masih kosong.');
    act(p => p.objects.filter(o => all || o.id === sel).forEach((o, i) => applyMotion(o, m, t + i * 0.2)));
    useStore.setState({ playing: true }); close();
  };
  return <div className="page"><Head title="Lab gerak" close={close} />
    <button onClick={() => setTour(true)}>Pandu saya</button>
    {tour && <Tour steps={labSteps} close={endTour} />}
    <canvas ref={ref} width={1600} height={900} />
    <div className="sliders">{slider('x', 'Geser datar', -900, 900, 20)}{slider('y', 'Geser tegak', -600, 600, 20)}{slider('scale', 'Skala awal', 0, 4, 0.1)}{slider('rotation', 'Putaran', -720, 720, 15)}{slider('opacity', 'Transparansi awal', 0, 1, 0.1)}{slider('dur', 'Durasi (dtk)', 0.2, 4, 0.1)}</div>
    <div className="actions">
      <select aria-label="Easing" value={m.e} onChange={e => setM({ ...m, e: e.target.value as Motion['e'] })}>{['linear', 'in', 'out', 'inout', 'back'].map(x => <option key={x}>{x}</option>)}</select>
      <label><input type="checkbox" checked={!!m.loop} onChange={e => setM({ ...m, loop: e.target.checked })} /> Bolak-balik</label>
      <label><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> Semua objek</label>
      <button className="lab-random" onClick={() => { const v = Object.values(library); setM(v[Math.floor(Math.random() * v.length)]); }}>Acak</button>
      <button className="primary lab-apply" onClick={apply}>Pasang</button>
    </div><p role="status">{note}</p>
    <h3>{Object.keys(library).length} gerakan siap pakai</h3><div className="chips motions">{Object.entries(library).map(([n, v]) => <button key={n} onClick={() => setM(v)}>{n}</button>)}</div>
    <h3>Tambah bentuk</h3><div className="chips">{Object.keys(shapes).map(n => <button key={n} onClick={() => { addShape(n); setNote(`${n} ditambahkan ke kanvas.`); }}>{n}</button>)}</div>
    <h3>Warna objek terpilih</h3><div className="chips">{Object.entries(colors).map(([n, v]) => <button key={n} style={{ borderBottom: `4px solid ${v}` }} onClick={() => setNote(answer('warna ' + n, () => {}))}>{n}</button>)}</div>
  </div>;
}
const steps = [
  ['Selamat datang', 'MotionLab membuat teks dan bentuk bergerak, lalu menyimpannya sebagai video.'],
  ['1. Tambah objek', 'Pilih bentuk di deretan alat, bentuk tambahan di Lab, atau contoh jadi di Beranda.'],
  ['2. Atur di kanvas', 'Seret untuk memindahkan. Cubit dengan dua jari untuk zoom.'],
  ['3. Gerakkan', 'Pilih objek, lalu buka Lab. Atur gerakannya dan ketuk Pasang.'],
  ['4. Ekspor', 'Ketuk Putar, pilih format, lalu Ekspor. Bingung? Buka Asisten.'],
];
export function Tutorial({ close }: { close: () => void }) {
  const [i, setI] = useState(0);
  return <div className="modal"><div className="card" role="dialog" aria-label="Tutorial" key={i}><h2>{steps[i][0]}</h2><p>{steps[i][1]}</p>
    <div className="actions"><button onClick={close}>Tutup</button>{i > 0 && <button onClick={() => setI(i - 1)}>Kembali</button>}
      <button className="primary" onClick={() => i < steps.length - 1 ? setI(i + 1) : close()}>{i < steps.length - 1 ? `Lanjut (${i + 1}/5)` : 'Mulai'}</button></div></div></div>;
}
export function Bot({ go, close }: { go: (v: string) => void; close: () => void }) {
  const [text, setText] = useState('');
  const [log, setLog] = useState([['bot', 'Halo. Ketik "bantuan" untuk daftar perintah.']]);
  const send = (s: string) => { if (!s.trim()) return; const reply = answer(s, v => { go(v === 'beranda' ? 'home' : v); }); setLog(l => [...l.slice(-30), ['me', s], ['bot', reply]]); setText(''); };
  return <div className="chat" role="dialog" aria-label="Asisten"><Head title="Asisten" close={close} /><div className="log" aria-live="polite" ref={el => { if (el) el.scrollTop = el.scrollHeight; }}>{log.map(([who, m], i) => <p key={i} className={who}>{m}</p>)}</div>
      <div className="suggest">{commands.map(s => <button key={s} onClick={() => send(s)}>{s}</button>)}</div>
      <div className="send"><input aria-label="Pesan untuk asisten" value={text} placeholder="Tulis perintah" onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send(text)} /><button className="primary" onClick={() => send(text)}>Kirim</button></div></div>;
}
