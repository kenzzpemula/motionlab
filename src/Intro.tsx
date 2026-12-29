import { useEffect, useRef } from 'react';

const colors = ['#B7FF38', '#75D91C', '#3da5ff', '#ff6fb5', '#F2F5F0'];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (p: number) => 1 - (1 - clamp(p)) ** 4;

/** Pembuka: bilah kipas mekar, berputar, lalu nama muncul. Ketuk untuk lewati. */
export function Intro({ done }: { done: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!;
    let id = 0, start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = (now - start) / 1000, W = cv.width = innerWidth, H = cv.height = innerHeight;
      const R = Math.min(W, H) * 0.34, cy = H * 0.43;
      c.save(); c.translate(W / 2, cy); c.rotate(out(t / 2.6) * Math.PI * 1.5);
      for (let i = 0; i < 10; i++) {
        const open = out((t - i * 0.07) / 1.1), r = R * open * (1 - (i % 2) * 0.22);
        c.save(); c.rotate(open * i * Math.PI / 5); c.fillStyle = colors[i % 5]; c.globalAlpha = 0.92;
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -0.27, 0.27); c.closePath(); c.fill(); c.restore();
      }
      c.fillStyle = '#090B0A'; c.beginPath(); c.arc(0, 0, R * 0.2 * out(t / 1.2), 0, 7); c.fill(); c.restore();
      c.textAlign = 'center'; c.font = `900 ${Math.min(64, W * 0.13)}px 'Archivo Variable', sans-serif`;
      Array.from('MotionLab').forEach((ch, i, all) => {
        const k = out((t - 1.1 - i * 0.06) / 0.5), full = c.measureText(all.join('')).width;
        const x = W / 2 - full / 2 + c.measureText(all.slice(0, i).join('')).width + c.measureText(ch).width / 2;
        c.globalAlpha = k; c.fillStyle = i > 5 ? '#B7FF38' : '#F2F5F0';
        c.fillText(ch, x, cy + R + 70 + (1 - k) * 40);
      });
      c.globalAlpha = clamp((t - 2) / 0.4); c.font = "600 15px 'Chakra Petch', sans-serif"; c.fillStyle = '#89918A';
      c.fillText('Motion grafis di genggamanmu', W / 2, cy + R + 104);
      if (t < 3.6) id = requestAnimationFrame(step); else done();
    };
    id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, []);
  return <div className="intro" onClick={done}><canvas ref={ref} /><button>Lewati</button></div>;
}
