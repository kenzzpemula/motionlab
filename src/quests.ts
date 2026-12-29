import { Project } from './engine';
export const quests: [string, string, string, (p: Project) => boolean][] = [
  ['obj', 'Langkah pertama', 'Tambahkan satu objek ke kanvas', p => p.objects.length > 0],
  ['teks', 'Punya pesan', 'Tambahkan teks', p => p.objects.some(o => o.kind === 'text')],
  ['gerak', 'Bikin jalan', 'Buat objek berpindah dengan 2 keyframe', p => p.objects.some(o => new Set(o.keys.x?.map(k => k.v)).size > 1 || new Set(o.keys.y?.map(k => k.v)).size > 1)],
  ['ukuran', 'Kembang kempis', 'Animasikan ukuran objek', p => p.objects.some(o => new Set(o.keys.scale?.map(k => k.v)).size > 1)],
  ['png', 'Tempel gambar', 'Impor PNG transparan', p => p.objects.some(o => o.kind === 'image')],
  ['lagu', 'Ada suaranya', 'Pilih backsound bawaan', p => !!p.audio?.track],
  ['ramai', 'Sutradara', 'Susun 4 objek dalam satu proyek', p => p.objects.length >= 4],
  ['simpan', 'Arsip', 'Simpan proyek di menu Proyek', p => !!p.id],
];
export const done = (): string[] => { try { return JSON.parse(localStorage.getItem('ml-quests') ?? '[]'); } catch { return []; } };
/** Catat misi yang baru selesai, kembalikan judulnya. */
export function check(p: Project): string[] {
  const old = done(), fresh = quests.filter(q => !old.includes(q[0]) && q[3](p));
  if (fresh.length) try { localStorage.setItem('ml-quests', JSON.stringify([...old, ...fresh.map(q => q[0])])); } catch { /* mode privat */ }
  return fresh.map(q => q[1]);
}
