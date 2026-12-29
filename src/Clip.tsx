import { PointerEvent, useRef } from 'react';
import { Obj } from './engine';
import { snap, useStore } from './store';

/** Bar layer: seret tengah untuk memindah, ujung untuk memangkas. */
export function Clip({ o }: { o: Obj }) {
  const p = useStore(s => s.project);
  const from = useRef<{ x: number; o: Obj; mode: string; px: number } | null>(null);
  const start = o.start ?? 0, end = Math.min(o.end ?? p.duration, p.duration);
  const down = (e: PointerEvent<HTMLElement>) => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
    useStore.getState().checkpoint(); useStore.setState({ sel: o.id, playing: false });
    from.current = { x: e.clientX, o, mode: (e.target as HTMLElement).dataset.edge ?? 'move', px: e.currentTarget.parentElement!.getBoundingClientRect().width };
  };
  const move = (e: PointerEvent) => {
    const f = from.current; if (!f) return;
    const q = useStore.getState().project, a = f.o.start ?? 0, b = f.o.end ?? q.duration;
    let d = snap(Math.abs(e.clientX - f.x) / f.px * q.duration, q) * Math.sign(e.clientX - f.x);
    if (f.mode === 'move') d = Math.max(-a, Math.min(q.duration - b, d));
    useStore.getState().change(n => {
      const x = n.objects.find(k => k.id === o.id)!;
      if (f.mode === 'left') x.start = Math.max(0, Math.min(b - 0.1, a + d));
      else if (f.mode === 'right') x.end = Math.min(q.duration, Math.max(a + 0.1, b + d));
      else { x.start = a + d; x.end = b + d; x.keys = structuredClone(f.o.keys); Object.values(x.keys).forEach(ks => ks?.forEach(k => { k.t += d; })); }
    });
  };
  return <div className="clip" style={{ left: `${start / p.duration * 100}%`, width: `${(end - start) / p.duration * 100}%`, borderColor: o.fill }}
    onPointerDown={down} onPointerMove={move} onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}>
    <b data-edge="left" /><b data-edge="right" />
  </div>;
}
