import { Easing, Obj, Prop, valueAt } from './engine';
type Step = [number, number, Easing?];
const set = (o: Obj, p: Prop, t: number, steps: Step[]) => {
  const end = t + steps[steps.length - 1][0];
  const keep = (o.keys[p] ?? []).filter(k => k.t < t - 1e-3 || k.t > end + 1e-3);
  o.keys[p] = [...keep, ...steps.map(([d, v, e = 'out']) => ({ t: t + d, v, e }))].sort((a, b) => a.t - b.t);
};
/** Preset dimulai dari playhead dan memakai nilai objek saat itu. */
export const presets: Record<string, (o: Obj, t: number) => void> = {
  'Fade in': (o, t) => set(o, 'opacity', t, [[0, 0], [0.8, 1]]),
  'Fade out': (o, t) => set(o, 'opacity', t, [[0, valueAt(o, 'opacity', t), 'in'], [0.8, 0]]),
  'Slide in': (o, t) => { const x = valueAt(o, 'x', t); set(o, 'x', t, [[0, x - 600], [1, x]]); set(o, 'opacity', t, [[0, 0], [0.6, 1]]); },
  'Pop': (o, t) => { const s = valueAt(o, 'scale', t) || 1; set(o, 'scale', t, [[0, 0, 'back'], [0.7, s]]); },
  'Zoom out': (o, t) => { const s = valueAt(o, 'scale', t) || 1; set(o, 'scale', t, [[0, s * 3], [0.9, s]]); set(o, 'opacity', t, [[0, 0], [0.9, 1]]); },
  'Naik': (o, t) => { const y = valueAt(o, 'y', t); set(o, 'y', t, [[0, y + 300], [1, y]]); set(o, 'opacity', t, [[0, 0], [1, 1]]); },
  'Denyut': (o, t) => { const s = valueAt(o, 'scale', t) || 1; set(o, 'scale', t, [[0, s, 'inout'], [0.3, s * 1.2, 'inout'], [0.6, s, 'inout'], [0.9, s * 1.2, 'inout'], [1.2, s]]); },
  'Goyang': (o, t) => { const x = valueAt(o, 'x', t); set(o, 'x', t, [0, 1, 2, 3, 4, 5, 6].map(i => [i * 0.1, x + (i && i < 6 ? (i % 2 ? -40 : 40) : 0), 'linear'] as Step)); },
  'Putar': (o, t) => { const r = valueAt(o, 'rotation', t); set(o, 'rotation', t, [[0, r, 'inout'], [1.5, r + 360]]); },
  'Bounce': (o, t) => { const y = valueAt(o, 'y', t); set(o, 'y', t, [[0, y], [0.3, y - 220, 'in'], [0.6, y], [0.8, y - 80, 'in'], [1, y]]); },
};
