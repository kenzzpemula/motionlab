import { Kind, Obj, Project } from './engine';
import { empty } from './store';
import { presets } from './presets';

let n = 0;
function obj(p: Project, kind: Kind, extra: Partial<Obj>, y = 0.5, preset?: string, at = 0) {
  const o: Obj = { id: `t${Date.now()}-${n++}`, kind, name: `${kind} ${p.objects.length + 1}`, w: 300, h: 300, radius: 24, fill: '#B7FF38', text: '', fontSize: 130, keys: {},
    base: { x: p.w / 2, y: p.h * y, scale: 1, rotation: 0, opacity: 1, rx: 25, ry: 35 }, ...extra };
  if (preset) presets[preset](o, at);
  p.objects.push(o);
}
const make = (name: string, build: (p: Project) => void, size?: [number, number]) => () => {
  const p = empty(); p.name = name; if (size) [p.w, p.h] = size; build(p); return p;
};
export const templates: Record<string, () => Project> = {
  'Intro judul': make('Intro judul', p => {
    obj(p, 'rect', { w: 900, h: 14 }, 0.62, 'Slide in', 0.3);
    obj(p, 'text', { text: 'Judul Videomu', fill: '#F2F5F0', anim: 'stagger' }, 0.48);
  }),
  'Logo reveal': make('Logo reveal', p => {
    obj(p, 'hexagon', { w: 420, h: 420, glow: 60 }, 0.42, 'Pop');
    obj(p, 'text', { text: 'BRAND KAMU', fill: '#F2F5F0', anim: 'words' }, 0.78, 'Fade in', 0.8);
  }),
  'Pesta partikel': make('Pesta partikel', p => {
    obj(p, 'particles', { count: 500, speed: 700, spread: 360, dot: 10 });
    obj(p, 'text', { text: 'SELAMAT!', fill: '#F2F5F0', fontSize: 220 }, 0.5, 'Pop', 0.5);
  }),
  'Promo 9:16': make('Promo vertikal', p => {
    obj(p, 'heart', { fill: '#FF4D6D', glow: 40 }, 0.3, 'Bounce', 0.6);
    obj(p, 'text', { text: 'Diskon 50%', fill: '#F2F5F0' }, 0.52, 'Slide in');
    obj(p, 'text', { text: 'Hari ini saja', fill: '#B7FF38', fontSize: 80, anim: 'type' }, 0.62);
  }, [1080, 1920]),
  'Putaran 3D': make('Putaran 3D', p => {
    obj(p, 'torus', { w: 650, h: 650 }, 0.5, 'Pop');
    p.objects[0].keys.ry = [{ t: 0, v: 0, e: 'linear' }, { t: 5, v: 360, e: 'linear' }];
  }),
};

const W = '#F2F5F0';
const txt = (p: Project, text: string, y: number, extra: Partial<Obj> = {}, preset?: string, at = 0) => obj(p, 'text', { text, fill: W, ...extra }, y, preset, at);
type Spec = [string, string, string, string, Kind, string, ('tall' | 'square')?];
// nama, latar, judul, subjudul, hiasan, warna hiasan, ukuran
const specs: Spec[] = [
  ['Ulang tahun', '#2a1038', 'Selamat Ulang Tahun', 'Semoga bahagia selalu', 'star', '#ffd93d', 'tall'],
  ['Undangan', '#0f2a24', 'Kamu Diundang', 'Sabtu, pukul 19.00', 'heart', '#ff6fb5', 'tall'],
  ['Flash sale', '#3b0a0a', 'FLASH SALE', 'Hanya 24 jam', 'star', '#ff8c2b', 'square'],
  ['Menu baru', '#2b1a0c', 'Menu Baru', 'Coba sekarang', 'ellipse', '#ffd93d', 'square'],
  ['Buka lowongan', '#0d1b33', 'Kami Mencari Kamu', 'Kirim lamaranmu', 'hexagon', '#3da5ff', 'tall'],
  ['Kutipan', '#101014', 'Mulai saja dulu', 'sempurna belakangan', 'rect', '#a66bff'],
  ['Intro channel', '#090B0A', 'NAMA CHANNEL', 'video baru tiap minggu', 'triangle', '#B7FF38'],
  ['Akhir video', '#111827', 'Terima kasih', 'ikuti untuk lanjutannya', 'heart', '#ff4d4d'],
  ['Pengumuman', '#1f1a05', 'PENGUMUMAN', 'baca sampai habis', 'rect', '#ffd93d', 'square'],
  ['Countdown', '#04101f', '3 Hari Lagi', 'siap-siap', 'torus', '#22e0e0', 'tall'],
  ['Produk 3D', '#07070c', 'Produk Unggulan', 'lihat dari dekat', 'cube', '#5b5bf0'],
  ['Juara', '#14100a', 'SELAMAT JUARA 1', 'kerja keras terbayar', 'star', '#d4a017', 'square'],
];
specs.forEach(([name, bg, title, sub, deco, color, shape], i) => {
  templates[name] = make(name, p => {
    p.bg = bg;
    const solidDeco = deco === 'torus' || deco === 'cube';
    obj(p, deco, { fill: color, w: deco === 'rect' ? 700 : 340, h: deco === 'rect' ? 14 : 340, glow: solidDeco ? 0 : 35 }, deco === 'rect' ? 0.63 : 0.27, i % 2 ? 'Bounce' : 'Pop');
    if (solidDeco) p.objects[0].keys.ry = [{ t: 0, v: 0, e: 'linear' }, { t: 5, v: 360, e: 'linear' }];
    const size = Math.min(130, (p.w * 1.55) / title.length);
    txt(p, title, 0.5, { fontSize: size, anim: i % 3 === 0 ? 'stagger' : i % 3 === 1 ? 'words' : 'none' }, i % 3 === 2 ? 'Zoom out' : 'Naik', 0.3);
    txt(p, sub, 0.73, { fontSize: 64, fill: color, anim: 'type', animDur: 2 }, 'Fade in', 1);
  }, shape === 'tall' ? [1080, 1920] : shape === 'square' ? [1080, 1080] : undefined);
});
export const categories: Record<string, string[]> = {
  Video: ['Intro judul', 'Intro channel', 'Akhir video', 'Kutipan', 'Putaran 3D'],
  Jualan: ['Promo 9:16', 'Flash sale', 'Menu baru', 'Produk 3D', 'Logo reveal'],
  Acara: ['Ulang tahun', 'Undangan', 'Countdown', 'Juara', 'Pesta partikel'],
  Info: ['Pengumuman', 'Buka lowongan'],
};
