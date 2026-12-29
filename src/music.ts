/** Backsound editor: nada lembut yang disintesis, tidak ikut ke hasil ekspor. */
let ctx: AudioContext | null = null;
let timer = 0;
const chords = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 196, 246.9]];
export function music(on: boolean) {
  clearInterval(timer);
  if (!on) { void ctx?.close(); ctx = null; return; }
  const c = (ctx = new AudioContext());
  let n = 0;
  const beat = () => {
    const chord = chords[Math.floor(n / 8) % 4];
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'triangle'; o.frequency.value = chord[[0, 1, 2, 1][n % 4]] * (n % 8 > 3 ? 2 : 1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.3); n++;
  };
  beat(); timer = window.setInterval(beat, 380);
}
