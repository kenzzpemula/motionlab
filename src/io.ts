import { PROPS, Project, render } from './engine';
import { isApp, shareFile } from './native';
import { defaults, streamFor } from './audio';

const db = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('motionlab', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('p');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  try {
    return await new Promise<T>((ok, no) => { const x = d.transaction('p', mode), r = run(x.objectStore('p')); x.oncomplete = () => ok(r.result); x.onerror = x.onabort = () => no(x.error); });
  } finally { d.close(); }
}
export const storeProject = (p: Project) => tx('readwrite', s => s.put(p, `proj:${p.id}`));
export const removeProject = (id: string) => tx('readwrite', s => s.delete(`proj:${id}`));
export const listProjects = () => tx<Project[]>('readonly', s => s.getAll(IDBKeyRange.bound('proj:', 'proj:\uffff')));
export async function saveLocal(p: Project) {
  await tx('readwrite', s => s.put(p, 'current'));
  if (p.id) await storeProject(p);
}
export const loadLocal = () => tx<Project | undefined>('readonly', s => s.get('current'));

export function parseProject(json: string): Project {
  const p = JSON.parse(json) as Project;
  p?.objects?.forEach?.(o => { if (o.base) { o.base.rx ??= 0; o.base.ry ??= 0; } });
  const ok = p && p.w > 0 && p.h > 0 && p.fps > 0 && p.duration > 0 && Array.isArray(p.objects)
    && p.objects.every(o => o.id && o.base && o.keys && PROPS.every(k => Number.isFinite(o.base[k])));
  if (!ok) throw new Error('Berkas ini bukan proyek MotionLab yang valid.');
  return p;
}

export function download(blob: Blob, name: string) {
  if (isApp) return void shareFile(blob, name);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const canvasFor = (p: Project) => { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; return c; };

export function exportPNG(p: Project, t: number) {
  const c = canvasFor(p); render(c.getContext('2d')!, p, t);
  c.toBlob(b => b && download(b, `${p.name}.png`), 'image/png');
}

/** Rekam real-time dengan MediaRecorder; biarkan tab tetap terbuka. */
export function exportWebM(p: Project, progress: (n: number) => void, signal: AbortSignal) {
  return new Promise<void>((ok, no) => {
    if (!window.MediaRecorder) return no(new Error('Browser ini tidak mendukung MediaRecorder.'));
    const mime = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
    if (!mime) return no(new Error('Browser ini tidak bisa merekam WebM. Coba Chrome atau Firefox.'));
    const c = canvasFor(p), ctx = c.getContext('2d')!; render(ctx, p, 0);
    const stream = c.captureStream(p.fps);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => { sound?.stop(); stream.getTracks().forEach(x => x.stop()); if (!signal.aborted) download(new Blob(chunks, { type: mime }), `${p.name}.webm`); ok(); };
    const sound = streamFor(p.duration, p.audio ?? defaults);
    sound?.tracks.forEach(x => stream.addTrack(x));
    rec.start();
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.max(0, (now - start) / 1000);
      render(ctx, p, Math.min(t, p.duration)); progress(Math.min(1, t / p.duration));
      if (t < p.duration && !signal.aborted) requestAnimationFrame(step); else rec.stop();
    };
    requestAnimationFrame(step);
  });
}
