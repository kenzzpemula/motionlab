/** Backsound bawaan, disintesis di perangkat sehingga ikut terekspor. */
export const tracks = { santai: 'Santai', semangat: 'Semangat', sinematik: 'Sinematik' } as const;
export type Track = keyof typeof tracks;
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);
const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];

export function compose(kind: Track, duration: number) {
  const c = new OfflineAudioContext(2, Math.ceil(duration * 44100), 44100);
  const note = (n: number, at: number, len: number, vol: number, type: OscillatorType, to?: number) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz(n), at);
    if (to !== undefined) o.frequency.exponentialRampToValueAtTime(hz(to), at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.03, len / 4)); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(c.destination); o.start(at); o.stop(at + len);
  };
  const beat = 60 / { santai: 84, semangat: 120, sinematik: 66 }[kind];
  for (let i = 0; i * beat < duration; i++) {
    const t = i * beat, chord = chords[Math.floor(i / 4) % 4];
    if (i % 4 === 0) chord.forEach(n => note(n, t, beat * 4, kind === 'sinematik' ? 0.09 : 0.045, 'sine'));
    note(chord[0] - 12, t, beat * 0.9, 0.12, 'triangle');
    if (kind === 'santai') [0, 1].forEach(k => note(chord[(i + k) % 3] + 12, t + k * beat / 2, beat * 0.7, 0.07, 'triangle'));
    if (kind === 'semangat') { note(45, t, 0.18, 0.5, 'sine', 24); [0, 1, 2, 3].forEach(k => note(chord[(i + k) % 3] + 12, t + k * beat / 4, beat / 5, 0.04, 'square')); note(110, t + beat / 2, 0.04, 0.02, 'square'); }
    if (kind === 'sinematik' && i % 2 === 0) { note(36, t, 0.6, 0.45, 'sine', 24); note(chord[2] + 12, t + beat, beat * 2, 0.06, 'sine'); }
  }
  // Kencangkan ke puncak 0.9 agar terdengar di speaker HP.
  return c.startRendering().then(b => {
    let peak = 1e-6;
    for (let ch = 0; ch < 2; ch++) for (const v of b.getChannelData(ch)) peak = Math.max(peak, Math.abs(v));
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= 0.9 / peak; }
    return b;
  });
}
