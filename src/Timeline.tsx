import { PointerEvent, useMemo } from 'react';
import { PROPS, Prop, Obj } from './engine';
import { snap, useStore } from './store';
import { envelope } from './audio';
import { Clip } from './Clip';

export function Timeline() {
  const { project: p, t, sel } = useStore();
  const rev = useStore(s => s.audioRev);
  const wave = useMemo(() => (
    <svg viewBox="0 0 400 34" preserveAspectRatio="none" width="100%" height="34">
          {Array.from({ length: 200 }, (_, i) => { const h = (envelope[Math.floor(i / 200 * p.duration * 100)] ?? 0) * 30; return <rect key={i} x={i * 2} y={17 - h / 2} width="1.4" height={h} fill="#75D91C" />; })}
        </svg>
  ), [rev, p.duration]);
  const timeAt = (e: PointerEvent<HTMLElement>, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return snap((e.clientX - r.left) / r.width * p.duration, useStore.getState().project);
  };
  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    useStore.setState({ t: timeAt(e, e.currentTarget), playing: false });
  };
  const row = (o: Obj, props: Prop[], label: string) => {
    const times = [...new Set(props.flatMap(k => o.keys[k]?.map(x => x.t) ?? []))];
    return (
      <div className="row" key={o.id + label}>
        <button className={sel === o.id ? 'on' : ''} onClick={() => useStore.setState({ sel: o.id })}>{label}</button>
        <div className="lane">
          {props.length > 1 && <Clip o={o} />}
          {times.map((time, i) => <i key={i} style={{ left: `${time / p.duration * 100}%` }}
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); useStore.getState().checkpoint(); useStore.setState({ sel: o.id, t: time, playing: false }); }}
            onPointerMove={e => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const from = useStore.getState().t, to = timeAt(e, e.currentTarget.parentElement!);
              if (from === to) return;
              const cur = useStore.getState().project.objects.find(x => x.id === o.id)!;
              if (props.some(k => cur.keys[k]?.some(x => x.t === to))) return;
              useStore.getState().change(d => {
                const target = d.objects.find(x => x.id === o.id)!;
                props.forEach(k => { target.keys[k]?.forEach(x => { if (x.t === from) x.t = to; }); target.keys[k]?.sort((a, b) => a.t - b.t); });
              });
              useStore.setState({ t: to });
            }} />)}
          <u style={{ left: `${t / p.duration * 100}%` }} />
        </div>
      </div>
    );
  };
  return (
    <section className="timeline">
      <div className="row">
        <span>{t.toFixed(2)} dtk, f{Math.round(t * p.fps)}</span>
        <div className="lane ruler" onPointerDown={scrub} onPointerMove={scrub}>
          {Array.from({ length: Math.floor(p.duration) + 1 }, (_, s) => <small key={s} style={{ left: `${s / p.duration * 100}%` }}>{s}</small>)}
          <u style={{ left: `${t / p.duration * 100}%` }} />
        </div>
      </div>
      {envelope.length > 0 && <div className="row"><span>Audio</span><div className="lane">
        {wave}
        <u style={{ left: `${t / p.duration * 100}%` }} />
      </div></div>}
      {p.objects.length === 0 && <p>Tambahkan bentuk atau teks untuk membuat track pertama.</p>}
      {p.objects.map(o => [row(o, PROPS, o.name), ...(o.id === sel ? PROPS.filter(k => o.keys[k]).map(k => row(o, [k], '  ' + k)) : [])])}
    </section>
  );
}
