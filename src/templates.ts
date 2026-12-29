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
