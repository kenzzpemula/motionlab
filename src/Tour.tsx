import { useEffect, useState } from 'react';
export type Step = [string, string, string];

/** Asisten pemandu: menyorot satu bagian per langkah tanpa menghalangi sentuhan. */
export function Tour({ steps, close }: { steps: Step[]; close: () => void }) {
  const [i, setI] = useState(0);
  const [r, setR] = useState<DOMRect | null>(null);
  const [selector, title, text] = steps[i];
  useEffect(() => {
    document.querySelector(selector)?.scrollIntoView({ block: 'center', inline: 'center' });
    const measure = () => setR(document.querySelector(selector)?.getBoundingClientRect() ?? null);
    measure(); const id = setInterval(measure, 250); return () => clearInterval(id);
  }, [selector]);
  const top = !!r && r.top + r.height / 2 > innerHeight / 2;
  return <>
    {r && <div className="spot" style={{ left: r.left - 5, top: r.top - 5, width: r.width + 10, height: r.height + 10 }} />}
    <div className={`guide ${top ? 'up' : ''}`} role="dialog" aria-label="Pemandu">
      <small>Asisten, langkah {i + 1} dari {steps.length}</small><b>{title}</b><p>{text}</p>
      <div className="actions"><button onClick={close}>Lewati</button>{i > 0 && <button onClick={() => setI(i - 1)}>Kembali</button>}
        <button className="primary" onClick={() => i < steps.length - 1 ? setI(i + 1) : close()}>{i < steps.length - 1 ? 'Lanjut' : 'Selesai'}</button></div>
    </div>
  </>;
}

export const labSteps: Step[] = [
  ['.page canvas', 'Pratinjau', 'Bintang ini memperagakan gerakan yang sedang kamu rancang.'],
  ['.sliders', 'Atur gerakan', 'Geser slider: arah datang, ukuran awal, putaran, transparansi, dan durasi.'],
  ['[aria-label=Easing]', 'Rasa gerak', 'back membal, out melambat di akhir, linear rata.'],
  ['.lab-random', 'Cari ide', 'Ketuk Acak untuk mencoba gerakan lain.'],
  ['.lab-apply', 'Pasang', 'Pilih objek di editor atau centang Semua objek, lalu ketuk Pasang.'],
  ['.motions', 'Gerakan jadi', 'Malas mengatur? Ketuk salah satu, lalu Pasang.'],
];

const add = (k: string, title: string, text: string): Step => [`nav [data-k="${k}"]`, title, text];
const pick: Step = add('rect', 'Siapkan objek', 'Kalau kanvas masih kosong, ketuk Kotak. Kalau sudah ada, ketuk objeknya.');
const start: Step[] = [pick, ['.lane.ruler', 'Detik awal', 'Ketuk angka 0 di timeline.'], ['.kf', 'Keyframe pertama', 'Ketuk Keyframe (kalau tulisannya Hapus key, sudah ada).'], ['.lane.ruler', 'Detik tujuan', 'Ketuk angka 2 di timeline.']];
export const missionSteps: Record<string, Step[]> = {
  obj: [['nav', 'Tambah objek', 'Ketuk salah satu alat di sini.']],
  teks: [add('text', 'Tambah teks', 'Ketuk Teks. Isinya bisa diganti di Properti.')],
  gerak: [...start, ['main canvas', 'Gerakkan', 'Seret objek ke tempat lain. Keyframe kedua dibuat otomatis.']],
  ukuran: [...start, ['main canvas', 'Ubah ukuran', 'Tarik kotak kecil di sudut objek.']],
  png: [['.addimg', 'Impor PNG', 'Pilih PNG yang latarnya sudah transparan.']],
  lagu: [['.song', 'Backsound', 'Pilih Santai, Semangat, atau Sinematik.']],
  ramai: [['nav', 'Ramaikan', 'Tambah objek sampai jumlahnya 4.']],
  simpan: [['[data-k="proyek"]', 'Buka Proyek', 'Ketuk Proyek, lalu Simpan proyek ini.']],
};
