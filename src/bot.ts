import { Kind, Obj, valueAt } from './engine';
import { addObject, empty, setProp, useStore } from './store';
import { colors, library, applyMotion } from './library';
import { shapes } from './shapes';
import { templates } from './templates';
import { exportPNG } from './io';

export const kinds: [string, Kind][] = [['teks', 'text'], ['kotak', 'rect'], ['elips', 'ellipse'], ['lingkaran', 'ellipse'], ['segitiga', 'triangle'], ['bintang', 'star'], ['hati', 'heart'], ['segi enam', 'hexagon'], ['partikel', 'particles'], ['kubus', 'cube'], ['bola', 'sphere'], ['torus', 'torus'], ['silinder', 'cylinder'], ['kerucut', 'cone'], ['bidang', 'plane']];
export const addShape = (name: string) => { addObject('shape'); const id = useStore.getState().sel; useStore.getState().change(p => { const o = p.objects.find(x => x.id === id)!; o.shape = name; o.name = `${name} ${p.objects.length}`; }); };
export const commands = ['tambah bintang', 'tulis Halo Dunia', 'warna merah', 'latar navy', 'dari kiri', 'denyut cepat', 'besarkan', 'kecilkan', 'miringkan 45', 'ke kiri', 'tengah', 'duplikat', 'glow', 'blur', 'transparan', 'sembunyikan', 'tampilkan', 'kunci', 'buka kunci', 'ke depan', 'acak', 'semua muncul', 'hapus', 'hapus semua', 'undo', 'redo', 'durasi 8', 'intro judul', 'putar', 'jeda', 'ekspor png', 'buka lab', 'buka panduan', 'beranda'];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** Asisten berbasis perintah, berjalan tanpa internet. */
export function answer(raw: string, go: (view: string) => void): string {
  const q = raw.toLowerCase().trim(), S = useStore.getState, { sel, t, project } = S();
  const has = (r: RegExp) => r.test(q);
  const num = Number(q.match(/-?\d+/)?.[0]);
  const onSel = (fn: (o: Obj) => void, msg: string) => {
    if (!sel) return 'Pilih satu objek dulu.';
    S().act(p => { const o = p.objects.find(x => x.id === sel); if (o) fn(o); }); return msg;
  };
  const shift = (prop: 'x' | 'y', d: number) => (o: Obj) => { o.base[prop] += d; o.keys[prop]?.forEach(k => { k.v += d; }); };
  if (has(/^(bantuan|help|perintah)/)) return 'Perintah: ' + commands.join(', ') + '.';
  if (has(/^tulis /)) { addObject('text'); const id = S().sel; S().change(p => { p.objects.find(x => x.id === id)!.text = raw.trim().slice(6); }); return 'Teks ditambahkan.'; }
  const view = ['lab', 'panduan', 'beranda', 'tutorial'].find(v => q.includes(v));
  if (view) { go(view); return `Membuka ${view}.`; }
  const tpl = Object.keys(templates).find(n => q.includes(n.toLowerCase()));
  if (tpl) { S().checkpoint(); useStore.setState({ project: templates[tpl](), sel: null, t: 0, playing: true }); return `Template ${tpl} dibuka. Ketik undo untuk kembali.`; }
  const shape = Object.keys(shapes).find(n => q.includes(n)), kind = kinds.find(([w]) => q.includes(w));
  if (has(/tambah|buat/)) {
    if (shape) { addShape(shape); return `${shape} ditambahkan.`; }
    if (kind) { addObject(kind[1]); return `${kind[0]} ditambahkan.`; }
    return 'Mau tambah apa? Contoh: tambah panah.';
  }
  const color = Object.keys(colors).find(c => q.includes(c));
  if (color) { if (has(/latar/)) { S().act(p => { p.bg = colors[color]; }); return `Latar jadi ${color}.`; } return onSel(o => { o.fill = colors[color]; }, `Warna jadi ${color}.`); }
  const motion = Object.keys(library).sort((a, b) => b.length - a.length).find(n => q.includes(n));
  if (motion) {
    if (has(/semua/)) { S().act(p => p.objects.forEach((o, i) => applyMotion(o, library[motion], t + i * 0.2))); return `Semua objek: ${motion}.`; }
    return onSel(o => applyMotion(o, library[motion], t), `Gerak ${motion} dipasang. Ketik putar.`);
  }
  if (has(/^acak/)) return onSel(o => { const n = pick(Object.keys(library)); applyMotion(o, library[n], t); o.fill = pick(Object.values(colors)); }, 'Gerak dan warna diacak.');
  if (has(/undo|batal/)) { S().undo(); return 'Dibatalkan.'; }
  if (has(/redo|ulangi/)) { S().redo(); return 'Diulangi.'; }
  if (has(/hapus semua/)) { S().act(p => { p.objects = []; }); useStore.setState({ sel: null }); return 'Kanvas dikosongkan. Ketik undo kalau salah.'; }
  if (has(/hapus/)) { if (!sel) return 'Pilih satu objek dulu.'; S().act(p => { p.objects = p.objects.filter(o => o.id !== sel); }); useStore.setState({ sel: null }); return 'Objek dihapus.'; }
  if (has(/proyek baru/)) { S().checkpoint(); useStore.setState({ project: empty(), sel: null, t: 0 }); return 'Proyek baru.'; }
  if (has(/duplikat|salin/)) return onSel(o => { const c = structuredClone(o); c.id += 'c' + Date.now(); c.base.x += 60; c.keys.x?.forEach(k => { k.v += 60; }); S().change(p => p.objects.push(c)); }, 'Disalin.');
  if (has(/besar/)) return onSel(o => setProp(o, 'scale', valueAt(o, 'scale', t) * 1.25, t), 'Diperbesar.');
  if (has(/kecil/)) return onSel(o => setProp(o, 'scale', valueAt(o, 'scale', t) * 0.8, t), 'Diperkecil.');
  if (has(/miring/)) return onSel(o => { o.base.rotation = Number.isFinite(num) ? num : 15; }, 'Dimiringkan.');
  if (has(/tengah/)) return onSel(o => { shift('x', project.w / 2 - o.base.x)(o); shift('y', project.h / 2 - o.base.y)(o); }, 'Di tengah.');
  if (has(/kiri/)) return onSel(shift('x', -100), 'Digeser ke kiri.');
  if (has(/kanan/)) return onSel(shift('x', 100), 'Digeser ke kanan.');
  if (has(/atas/)) return onSel(shift('y', -100), 'Digeser ke atas.');
  if (has(/bawah/)) return onSel(shift('y', 100), 'Digeser ke bawah.');
  if (has(/glow|cahaya/)) return onSel(o => { o.glow = o.glow ? 0 : 50; }, 'Cahaya diubah.');
  if (has(/blur|buram/)) return onSel(o => { o.blur = o.blur ? 0 : 8; }, 'Blur diubah.');
  if (has(/transparan/)) return onSel(o => { o.base.opacity = 0.5; }, 'Jadi setengah transparan.');
  if (has(/sembunyi/)) return onSel(o => { o.hidden = true; }, 'Disembunyikan. Ketik tampilkan.');
  if (has(/tampil/)) return onSel(o => { o.hidden = false; }, 'Ditampilkan.');
  if (has(/buka kunci/)) return onSel(o => { o.locked = false; }, 'Kunci dibuka.');
  if (has(/kunci/)) return onSel(o => { o.locked = true; }, 'Dikunci.');
  if (has(/depan/)) return onSel(o => { S().change(p => { const i = p.objects.findIndex(x => x.id === o.id); p.objects.push(...p.objects.splice(i, 1)); }); }, 'Dibawa ke depan.');
  if (has(/durasi/) && num > 0) { S().act(p => { p.duration = Math.min(60, num); }); return `Durasi ${Math.min(60, num)} detik.`; }
  if (has(/^(putar|play)/)) { useStore.setState({ playing: true }); return 'Memutar.'; }
  if (has(/jeda|stop/)) { useStore.setState({ playing: false }); return 'Dijeda.'; }
  if (has(/png|foto/)) { exportPNG(project, t); return 'Gambar PNG diunduh.'; }
  if (has(/ekspor|video/)) return 'Pilih MP4, WebM, atau GIF di bar atas, lalu ketuk Ekspor.';
  return 'Belum paham. Ketik bantuan untuk daftar perintah.';
}
