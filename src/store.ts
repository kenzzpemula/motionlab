import { create } from 'zustand';
import { Kind, Obj, Project, Prop, SOLIDS, valueAt } from './engine';

export const empty = (): Project => ({ name: 'Tanpa judul', w: 1920, h: 1080, bg: '#090B0A', duration: 5, fps: 30, objects: [] });

interface State {
  project: Project; sel: string | null; t: number; playing: boolean; past: Project[]; future: Project[]; audioRev: number;
  checkpoint(): void;
  change(fn: (p: Project) => void): void;
  act(fn: (p: Project) => void): void;
  undo(): void; redo(): void;
}
export const useStore = create<State>((set, get) => ({
  project: empty(), sel: null, t: 0, playing: false, past: [], future: [], audioRev: 0,
  checkpoint: () => set(s => s.past[s.past.length - 1] === s.project ? s : { past: [...s.past.slice(-60), s.project] }),
  change: fn => set(s => { const p = structuredClone(s.project); fn(p); return { project: p, future: [] }; }),
  act: fn => { get().checkpoint(); get().change(fn); },
  undo: () => set(s => s.past.length ? { project: s.past[s.past.length - 1], past: s.past.slice(0, -1), future: [s.project, ...s.future] } : s),
  redo: () => set(s => s.future.length ? { project: s.future[0], future: s.future.slice(1), past: [...s.past, s.project] } : s),
}));

export const snap = (t: number, p: Project) => Math.min(p.duration, Math.max(0, Math.round(t * p.fps) / p.fps));

/** Ubah nilai: jika properti sudah dianimasikan, tulis keyframe di waktu t. */
export function setProp(o: Obj, prop: Prop, v: number, t: number) {
  const k = o.keys[prop];
  if (!k) { o.base[prop] = v; return; }
  const hit = k.find(x => Math.abs(x.t - t) < 1e-3);
  if (hit) hit.v = v; else { k.push({ t, v, e: 'inout' }); k.sort((a, b) => a.t - b.t); }
}
export function toggleKey(o: Obj, prop: Prop, t: number) {
  const k = o.keys[prop] ?? [];
  const i = k.findIndex(x => Math.abs(x.t - t) < 1e-3);
  if (i >= 0) { o.base[prop] = k[i].v; k.splice(i, 1); }
  else { k.push({ t, v: valueAt(o, prop, t), e: 'inout' }); k.sort((a, b) => a.t - b.t); }
  if (k.length) o.keys[prop] = k; else delete o.keys[prop];
}

export function addObject(kind: Kind) {
  const { project: p, act } = useStore.getState();
  const id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
  act(d => d.objects.push({
    id, kind, name: `${kind} ${p.objects.length + 1}`, w: kind === 'particles' ? 100 : 300, h: kind === 'particles' ? 100 : 300, radius: 24, fill: kind === 'text' ? '#F2F5F0' : '#B7FF38',
    text: 'Make Ideas Move', fontSize: 120, keys: {},
    base: { x: p.w / 2, y: p.h / 2, scale: 1, rotation: 0, opacity: 1, rx: SOLIDS.includes(kind) ? 25 : 0, ry: SOLIDS.includes(kind) ? 35 : 0 },
  }));
  useStore.setState({ sel: id });
}
