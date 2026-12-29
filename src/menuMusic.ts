import { compose } from './tracks';
/** Musik menu. Di APK langsung bunyi; di browser mulai pada sentuhan pertama. */
let ctx: AudioContext | null = null;
let wanted = false;
export async function startMenu() {
  wanted = true;
  if (ctx) return void ctx.resume();
  const c = (ctx = new AudioContext());
  void c.resume();
  const buffer = await compose('santai', 11.43);
  if (ctx !== c) return;
  const src = c.createBufferSource(), gain = c.createGain();
  src.buffer = buffer; src.loop = true; gain.gain.value = 0.55;
  src.connect(gain).connect(c.destination); src.start();
}
export function stopMenu() { wanted = false; void ctx?.close(); ctx = null; }
addEventListener('pointerdown', () => { if (wanted && ctx?.state === 'suspended') void ctx.resume(); });
