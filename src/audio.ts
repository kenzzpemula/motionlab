import { compose, Track } from './tracks';
export interface Mix { volume: number; fadeIn: number; fadeOut: number; track?: Track }
export const defaults: Mix = { volume: 1, fadeIn: 0, fadeOut: 0 };
const RATE = 100;
let ctx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
export let buffer: AudioBuffer | null = null;
export let envelope = new Float32Array(0);

export async function load(file: File) {
  ctx ??= new AudioContext();
  use(await ctx.decodeAudioData(await file.arrayBuffer()));
}
export async function builtin(track: Track, duration: number) {
  ctx ??= new AudioContext();
  use(await compose(track, duration));
}
export function clear() { stop(); buffer = null; envelope = new Float32Array(0); }
function use(b: AudioBuffer) {
  const data = b.getChannelData(0), hop = Math.floor(b.sampleRate / RATE);
  const env = new Float32Array(Math.ceil(data.length / hop));
  let peak = 1e-6;
  env.forEach((_, i) => {
    let sum = 0, n = 0;
    for (let j = i * hop; j < Math.min(data.length, (i + 1) * hop); j++, n++) sum += data[j] * data[j];
    env[i] = Math.sqrt(sum / (n || 1)); peak = Math.max(peak, env[i]);
  });
  buffer = b; envelope = env.map(v => v / peak);
}
/** Amplitudo 0..1 pada waktu t, dari analisis berkas audio (deterministik). */
export const level = (t: number) => envelope[Math.floor(t * RATE)] ?? 0;

function connect(c: BaseAudioContext, out: AudioNode, offset: number, duration: number, m: Mix) {
  const src = c.createBufferSource(), gain = c.createGain(), now = c.currentTime;
  const at = (t: number) => m.volume * Math.max(0, Math.min(1, m.fadeIn ? t / m.fadeIn : 1, m.fadeOut ? (duration - t) / m.fadeOut : 1));
  src.buffer = buffer;
  gain.gain.setValueAtTime(at(offset), now);
  for (let t = offset + 0.05; t <= duration; t += 0.05) gain.gain.linearRampToValueAtTime(at(t), now + t - offset);
  src.connect(gain).connect(out);
  src.start(now, offset, Math.max(0, duration - offset));
  return src;
}
export function stop() { source?.stop(); source = null; }
let master: GainNode | null = null;
/** Volume pratinjau berubah langsung saat lagu diputar. */
export function setVolume(v: number) { if (master) master.gain.value = v; }
/** Browser HP baru mengizinkan suara setelah ada sentuhan. */
addEventListener('pointerdown', () => { ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume(); });
export function play(t: number, duration: number, m: Mix) {
  stop();
  if (!buffer || !ctx || t >= buffer.duration) return;
  void ctx.resume();
  if (!master) { master = ctx.createGain(); master.connect(ctx.destination); }
  master.gain.value = m.volume;
  source = connect(ctx, master, t, duration, { ...m, volume: 1 });
}
/** Track audio untuk perekaman WebM. */
export function streamFor(duration: number, m: Mix) {
  if (!buffer || !ctx) return null;
  void ctx.resume();
  const dest = ctx.createMediaStreamDestination();
  const src = connect(ctx, dest, 0, duration, m);
  return { tracks: dest.stream.getAudioTracks(), stop: () => src.stop() };
}
/** Audio final (stereo 48 kHz, volume dan fade diterapkan) untuk MP4. */
export function mixdown(duration: number, m: Mix) {
  const off = new OfflineAudioContext(2, Math.ceil(duration * 48000), 48000);
  connect(off, off.destination, 0, duration, m);
  return off.startRendering();
}
