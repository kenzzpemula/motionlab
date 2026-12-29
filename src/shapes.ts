type Pt = [number, number];
const ngon = (n: number, inner = 1): Pt[] => Array.from({ length: inner === 1 ? n : n * 2 }, (_, i, ) => {
  const count = inner === 1 ? n : n * 2, a = -Math.PI / 2 + i * 2 * Math.PI / count, r = i % 2 ? inner : 1;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
/** Titik dalam rentang -1..1. */
export const shapes: Record<string, Pt[]> = {
  wajik: ngon(4), pentagon: ngon(5), heptagon: ngon(7), oktagon: ngon(8), kilau: ngon(4, 0.3), ledakan: ngon(12, 0.7), matahari: ngon(16, 0.5), bunga: ngon(8, 0.6),
  panah: [[-1, -0.35], [0.1, -0.35], [0.1, -0.8], [1, 0], [0.1, 0.8], [0.1, 0.35], [-1, 0.35]],
  plus: [[-0.3, -1], [0.3, -1], [0.3, -0.3], [1, -0.3], [1, 0.3], [0.3, 0.3], [0.3, 1], [-0.3, 1], [-0.3, 0.3], [-1, 0.3], [-1, -0.3], [-0.3, -0.3]],
  petir: [[0.2, -1], [-0.6, 0.1], [-0.05, 0.1], [-0.25, 1], [0.6, -0.2], [0.05, -0.2]],
  pita: [[-1, -0.3], [1, -0.3], [0.75, 0], [1, 0.3], [-1, 0.3], [-0.75, 0]],
};
