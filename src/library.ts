import { Easing, Obj, valueAt } from './engine';

export interface Motion { x?: number; y?: number; scale?: number; rotation?: number; opacity?: number; dur: number; e: Easing; loop?: boolean }
/** Gerak dari keadaan "from" menuju keadaan sekarang; loop = pergi lalu kembali. */
export function applyMotion(o: Obj, m: Motion, t: number) {
  (['x', 'y', 'scale', 'rotation', 'opacity'] as const).forEach(p => {
    const d = m[p]; if (d === undefined) return;
    const now = valueAt(o, p, t);
    const other = p === 'scale' ? now * d : p === 'opacity' ? d : now + d;
    const steps = m.loop ? [now, other, now] : [other, now];
    const keys = steps.map((v, i) => ({ t: t + i * m.dur / (steps.length - 1), v, e: m.e }));
    o.keys[p] = [...(o.keys[p] ?? []).filter(k => k.t < t - 1e-3 || k.t > t + m.dur + 1e-3), ...keys].sort((a, b) => a.t - b.t);
  });
}
const base: Record<string, Omit<Motion, 'dur'>> = {
  'muncul': { opacity: 0, e: 'out' }, 'dari kiri': { x: -700, opacity: 0, e: 'out' }, 'dari kanan': { x: 700, opacity: 0, e: 'out' },
  'dari atas': { y: -500, opacity: 0, e: 'out' }, 'dari bawah': { y: 500, opacity: 0, e: 'out' }, 'membesar': { scale: 0, e: 'back' },
  'mengecil': { scale: 3, opacity: 0, e: 'out' }, 'berputar': { rotation: -360, scale: 0, e: 'out' }, 'jatuh': { y: -700, e: 'back' },
  'meluncur miring': { x: -500, y: 300, rotation: -45, e: 'out' }, 'denyut': { scale: 1.3, e: 'inout', loop: true }, 'ayun': { rotation: 25, e: 'inout', loop: true },
  'lompat': { y: -250, e: 'out', loop: true }, 'geser': { x: 250, e: 'inout', loop: true }, 'kedip': { opacity: 0, e: 'linear', loop: true },
  'melayang': { y: -60, rotation: 6, e: 'inout', loop: true }, 'tekan': { scale: 0.7, e: 'inout', loop: true }, 'balik': { rotation: 180, e: 'inout', loop: true },
};
const speeds: [string, number][] = [['', 1], [' cepat', 0.5], [' lambat', 2]];
export const library: Record<string, Motion> = Object.fromEntries(Object.entries(base).flatMap(([n, m]) => speeds.map(([s, d]) => [n + s, { ...m, dur: d }])));

export const colors: Record<string, string> = {
  putih: '#f2f5f0', hitam: '#111111', abu: '#89918a', merah: '#ff4d4d', marun: '#9b1c31', pink: '#ff6fb5', magenta: '#e335c4', ungu: '#a66bff',
  nila: '#5b5bf0', biru: '#3da5ff', langit: '#8fd3ff', navy: '#14213d', sian: '#22e0e0', toska: '#14b8a6', hijau: '#b7ff38', daun: '#3fae49',
  zaitun: '#7a8b2e', kuning: '#ffd93d', emas: '#d4a017', oranye: '#ff8c2b', koral: '#ff7a66', coklat: '#8b5e3c', krem: '#f5e6c8', lavender: '#c9b6ff',
};
