import { Obj, valueAt } from './engine';
import { setProp, useStore } from './store';

let clipboard: Pick<Obj, 'keys'> & { x: number; y: number } | null = null;
const S = useStore.getState;
const act = (fn: (o: Obj, w: number, h: number) => void) => { const id = S().sel; S().act(p => { const o = p.objects.find(x => x.id === id); if (o) fn(o, p.w, p.h); }); };
const place = (prop: 'x' | 'y', v: number) => act(o => setProp(o, prop, v, S().t));
const order = (to: 'back' | 'front') => { const id = S().sel; S().act(p => { const i = p.objects.findIndex(x => x.id === id); const [o] = p.objects.splice(i, 1); to === 'back' ? p.objects.unshift(o) : p.objects.push(o); }); };

export function Tools() {
  const { project: p, sel, t } = useStore();
  const o = p.objects.find(x => x.id === sel)!;
  const s = valueAt(o, 'scale', t), w = (o.w * s) / 2, h = (o.h * s) / 2;
  return <>
    <h2>Rata posisi</h2><div className="actions">
      <button onClick={() => place('x', w)}>Kiri</button><button onClick={() => place('x', p.w / 2)}>Tengah</button><button onClick={() => place('x', p.w - w)}>Kanan</button>
      <button onClick={() => place('y', h)}>Atas</button><button onClick={() => place('y', p.h / 2)}>Tengah tegak</button><button onClick={() => place('y', p.h - h)}>Bawah</button></div>
    <h2>Animasi</h2><div className="actions">
      <button onClick={() => { clipboard = { keys: structuredClone(o.keys), x: valueAt(o, 'x', 0), y: valueAt(o, 'y', 0) }; }}>Salin gerakan</button>
      <button onClick={() => { const c = clipboard; if (!c) return alert('Salin gerakan dari objek lain dulu.'); act(x => { const dx = x.base.x - c.x, dy = x.base.y - c.y; x.keys = structuredClone(c.keys); x.keys.x?.forEach(k => { k.v += dx; }); x.keys.y?.forEach(k => { k.v += dy; }); }); }}>Tempel gerakan</button>
      <button onClick={() => act(x => Object.values(x.keys).forEach(ks => { if (!ks) return; const v = ks.map(k => k.v).reverse(); ks.forEach((k, i) => { k.v = v[i]; }); }))}>Balik arah</button>
      <button onClick={() => act(x => { x.keys = {}; })}>Hapus gerakan</button></div>
    <h2>Susunan</h2><div className="actions">
      <button onClick={() => act(x => { x.flip = !x.flip; })}>Cermin</button><button onClick={() => order('back')}>Ke belakang</button><button onClick={() => order('front')}>Ke depan</button></div>
  </>;
}
