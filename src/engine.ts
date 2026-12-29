import { solid, Solid } from './three';
import { level, Mix } from './audio';
import { shapes } from './shapes';
export type TextAnim = 'none' | 'type' | 'words' | 'stagger';
export type Prop = 'rx' | 'ry' | 'x' | 'y' | 'scale' | 'rotation' | 'opacity';
export type Easing = 'linear' | 'in' | 'out' | 'inout' | 'back' | 'bezier';
export type Kind = 'rect' | 'ellipse' | 'triangle' | 'star' | 'heart' | 'hexagon' | 'shape' | 'image' | 'text' | 'particles' | Solid;
export interface Key { t: number; v: number; e: Easing; b?: number[] }
export interface Obj {
  start?: number; end?: number; blend?: GlobalCompositeOperation; fill2?: string; stroke?: string; strokeW?: number; shadow?: number; src?: string; shape?: string; flip?: boolean; glow?: number; blur?: number; hidden?: boolean; locked?: boolean; react?: number; anim?: TextAnim; animDur?: number; rough?: number; metal?: number; count?: number; speed?: number; gravity?: number; life?: number; spread?: number; dot?: number;
  id: string; kind: Kind; name: string; w: number; h: number; fill: string; radius: number;
  text: string; fontSize: number; base: Record<Prop, number>; keys: Partial<Record<Prop, Key[]>>;
}
export interface Project { id?: string; name: string; w: number; h: number; bg: string; duration: number; fps: number; objects: Obj[]; audio?: Mix }
export const PROPS: Prop[] = ['x', 'y', 'scale', 'rotation', 'opacity', 'rx', 'ry'];
export const SOLIDS: Kind[] = ['cube', 'sphere', 'torus', 'cylinder', 'cone', 'plane'];

/** Cubic bezier: cari parameter untuk x=p, kembalikan y. */
function bezier([x1, y1, x2, y2]: number[], p: number) {
  const at = (u: number, a: number, b: number) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (at(m, x1, x2) < p) lo = m; else hi = m; }
  return at(lo, y1, y2);
}
const images = new Map<string, HTMLImageElement>();
let repaint = () => {};
export const onImage = (fn: () => void) => { repaint = fn; };
function picture(src: string) {
  let i = images.get(src);
  if (!i) { i = new Image(); i.onload = () => repaint(); i.src = src; images.set(src, i); }
  return i;
}
const ease: Record<Exclude<Easing, 'bezier'>, (p: number) => number> = {
  linear: p => p,
  in: p => p * p * p,
  out: p => 1 - (1 - p) ** 3,
  inout: p => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  back: p => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2,
};

/** Nilai properti pada waktu t. Easing milik keyframe awal tiap segmen. */
export function valueAt(o: Obj, prop: Prop, t: number): number {
  const k = o.keys[prop];
  if (!k || !k.length) return o.base[prop] ?? 0;
  if (t <= k[0].t) return k[0].v;
  for (let i = 1; i < k.length; i++) {
    const a = k[i - 1], b = k[i];
    if (t <= b.t) return a.v + (b.v - a.v) * (a.e === 'bezier' ? bezier(a.b ?? [0.4, 0, 0.2, 1], (t - a.t) / (b.t - a.t)) : ease[a.e]((t - a.t) / (b.t - a.t)));
  }
  return k[k.length - 1].v;
}

const meter = document.createElement('canvas').getContext('2d')!;
const font = (o: Obj) => `700 ${o.fontSize}px system-ui, sans-serif`;
export function size(o: Obj) {
  if (o.kind !== 'text') return { w: o.w, h: o.h };
  meter.font = font(o);
  return { w: Math.max(20, meter.measureText(o.text).width), h: o.fontSize * 1.2 };
}

const rand = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** Deterministik: posisi partikel hanya bergantung pada t. */
function particles(c: CanvasRenderingContext2D, o: Obj, t: number) {
  const n = o.count ?? 120, life = o.life ?? 2, alpha = c.globalAlpha;
  for (let i = 0; i < n; i++) {
    const clock = t - (i / n) * life;
    if (clock < 0) continue;
    const age = clock % life, seed = i + Math.floor(clock / life) * n;
    const a = (-90 + (rand(seed) - 0.5) * (o.spread ?? 90)) * Math.PI / 180;
    const v = (o.speed ?? 400) * (0.5 + rand(seed + 0.3) / 2);
    c.globalAlpha = alpha * (1 - age / life);
    c.beginPath();
    c.arc(Math.cos(a) * v * age, Math.sin(a) * v * age + (o.gravity ?? 300) * age * age / 2, (o.dot ?? 8) * (0.5 + rand(seed + 0.7) / 2), 0, Math.PI * 2);
    c.fill();
  }
}

function writing(c: CanvasRenderingContext2D, o: Obj, t: number, width: number) {
  const anim = o.anim ?? 'none', q = Math.min(1, t / (o.animDur || 1.5));
  c.font = font(o); c.textBaseline = 'middle'; c.textAlign = 'left';
  const left = -width / 2, chars = Array.from(o.text);
  if (anim === 'type') c.fillText(chars.slice(0, Math.floor(q * chars.length)).join(''), left, 0);
  else if (anim === 'words') { const w = o.text.split(' '); c.fillText(w.slice(0, Math.floor(q * w.length)).join(' '), left, 0); }
  else if (anim === 'stagger') {
    const alpha = c.globalAlpha;
    let before = '';
    chars.forEach((ch, i) => {
      const k = Math.min(1, Math.max(0, q * (chars.length + 3) - i) / 3);
      c.globalAlpha = alpha * k;
      c.fillText(ch, left + c.measureText(before).width, (1 - k) ** 3 * o.fontSize);
      before += ch;
    });
  } else c.fillText(o.text, left, 0);
}

export function render(c: CanvasRenderingContext2D, p: Project, t: number, selected?: string | null) {
  c.clearRect(0, 0, p.w, p.h);
  c.fillStyle = p.bg; c.fillRect(0, 0, p.w, p.h);
  for (const o of p.objects) {
    if (o.hidden || t < (o.start ?? 0) || t > (o.end ?? p.duration)) continue;
    const { w, h } = size(o);
    c.save();
    c.translate(valueAt(o, 'x', t), valueAt(o, 'y', t));
    c.rotate(valueAt(o, 'rotation', t) * Math.PI / 180);
    const s = valueAt(o, 'scale', t) * (1 + (o.react ?? 0) * level(t)); c.scale(o.flip ? -s : s, s);
    c.globalAlpha = Math.min(1, Math.max(0, valueAt(o, 'opacity', t)));
    c.globalCompositeOperation = o.blend ?? 'source-over';
    c.fillStyle = o.fill;
    if (o.fill2) { const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, o.fill); g.addColorStop(1, o.fill2); c.fillStyle = g; }
    c.shadowColor = o.glow ? o.fill : '#000a'; c.shadowBlur = o.glow ?? (o.shadow ?? 0);
    if (!o.glow) c.shadowOffsetX = c.shadowOffsetY = o.shadow ?? 0;
    if (o.blur) c.filter = `blur(${o.blur}px)`;
    c.beginPath();
    if (o.kind === 'shape') (shapes[o.shape ?? ''] ?? []).forEach(([x, y]) => c.lineTo(x * w / 2, y * h / 2));
    else if (o.kind === 'hexagon') for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * Math.PI / 3) * w / 2, Math.sin(i * Math.PI / 3) * h / 2);
    else if (o.kind === 'heart') { c.moveTo(0, h / 2); c.bezierCurveTo(-w * 0.8, 0, -w * 0.35, -h * 0.75, 0, -h * 0.2); c.bezierCurveTo(w * 0.35, -h * 0.75, w * 0.8, 0, 0, h / 2); }
    else if (o.kind === 'rect') c.roundRect(-w / 2, -h / 2, w, h, Math.max(0, o.radius));
    else if (o.kind === 'ellipse') c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if (o.kind === 'triangle') { c.moveTo(0, -h / 2); c.lineTo(w / 2, h / 2); c.lineTo(-w / 2, h / 2); }
    else if (o.kind === 'star') for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1;
      c.lineTo(Math.cos(a) * r * w / 2, Math.sin(a) * r * h / 2);
    }
    if (o.kind === 'text') writing(c, o, t, w);
    else if (o.kind === 'particles') particles(c, o, t);
    else if (SOLIDS.includes(o.kind)) {
      try { c.drawImage(solid(o.kind as Solid, o.fill, valueAt(o, 'rx', t), valueAt(o, 'ry', t), o.rough ?? 0.4, o.metal ?? 0.2), -w / 2, -h / 2, w, h); }
      catch { c.font = '32px system-ui'; c.fillText('WebGL tidak tersedia', -w / 2, 0); }
    } else if (o.kind === 'image') { const i = picture(o.src ?? ''); if (i.complete && i.naturalWidth) c.drawImage(i, -w / 2, -h / 2, w, h); }
    else c.fill();
    if (o.strokeW && o.kind !== 'particles') {
      c.shadowColor = 'transparent'; c.strokeStyle = o.stroke ?? '#ffffff'; c.lineWidth = o.strokeW;
      if (o.kind === 'text') c.strokeText(o.text, -w / 2, 0); else if (SOLIDS.includes(o.kind) || o.kind === 'image') c.strokeRect(-w / 2, -h / 2, w, h); else c.stroke();
    }
    if (o.id === selected) {
      c.globalAlpha = 1; c.shadowColor = 'transparent'; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.strokeStyle = '#B7FF38'; c.fillStyle = '#B7FF38'; c.lineWidth = 3 / (s || 1);
      c.strokeRect(-w / 2, -h / 2, w, h);
      const hs = 30 / (s || 1); c.fillRect(w / 2 - hs / 2, h / 2 - hs / 2, hs, hs);
    }
    c.restore();
  }
}
