import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { Project, render } from './engine';
import { buffer, defaults, mixdown } from './audio';
import { download } from './io';

type Progress = (n: number) => void;
const tick = () => new Promise(r => setTimeout(r));

export async function exportGIF(p: Project, progress: Progress, signal: AbortSignal) {
  const k = Math.min(1, 480 / Math.max(p.w, p.h)), fps = 20;
  const full = document.createElement('canvas'); full.width = p.w; full.height = p.h;
  const small = document.createElement('canvas'); small.width = Math.round(p.w * k); small.height = Math.round(p.h * k);
  const fc = full.getContext('2d')!, sc = small.getContext('2d', { willReadFrequently: true })!;
  const gif = GIFEncoder(), frames = Math.round(p.duration * fps);
  for (let i = 0; i < frames && !signal.aborted; i++) {
    render(fc, p, i / fps); sc.drawImage(full, 0, 0, small.width, small.height);
    const { data } = sc.getImageData(0, 0, small.width, small.height);
    const palette = quantize(data, 256);
    gif.writeFrame(applyPalette(data, palette), small.width, small.height, { palette, delay: 1000 / fps, repeat: 0 });
    progress((i + 1) / frames); await tick();
  }
  if (signal.aborted) return;
  gif.finish();
  download(new Blob([new Uint8Array(gif.bytes())], { type: 'image/gif' }), `${p.name}.gif`);
}

export async function exportMP4(p: Project, progress: Progress, signal: AbortSignal) {
  if (!('VideoEncoder' in window)) throw new Error('Browser ini tidak mendukung WebCodecs. Pakai Chrome/Edge terbaru atau ekspor WebM.');
  const width = p.w & ~1, height = p.h & ~1;
  const video: VideoEncoderConfig = { codec: 'avc1.640033', width, height, bitrate: 8_000_000, framerate: p.fps };
  if (!(await VideoEncoder.isConfigSupported(video)).supported) throw new Error('Encoder H.264 tidak tersedia untuk ukuran ini.');
  const audio: AudioEncoderConfig = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 128_000 };
  const withAudio = !!buffer && 'AudioEncoder' in window && !!(await AudioEncoder.isConfigSupported(audio)).supported;
  if (buffer && !withAudio && !confirm('Encoder AAC tidak tersedia. Ekspor MP4 tanpa suara?')) return;

  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width, height }, audio: withAudio ? { codec: 'aac', sampleRate: 48000, numberOfChannels: 2 } : undefined });
  let failure: Error | null = null;
  const fail = (e: DOMException) => { failure = e; };
  const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: fail });
  ve.configure(video);
  const canvas = document.createElement('canvas'); canvas.width = p.w; canvas.height = p.h;
  const ctx = canvas.getContext('2d')!, frames = Math.round(p.duration * p.fps);
  for (let i = 0; i < frames && !signal.aborted && !failure; i++) {
    render(ctx, p, i / p.fps);
    const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / p.fps), duration: Math.round(1e6 / p.fps), visibleRect: { x: 0, y: 0, width, height } });
    ve.encode(frame, { keyFrame: i % (p.fps * 2) === 0 }); frame.close();
    while (ve.encodeQueueSize > 4 && !failure) await tick();
    progress((i + 1) / frames); await tick();
  }
  if (signal.aborted) { if (ve.state !== 'closed') ve.close(); return; }
  if (failure) throw failure;
  await ve.flush(); ve.close();
  if (withAudio) {
    const mix = await mixdown(p.duration, p.audio ?? defaults);
    const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: fail });
    ae.configure(audio);
    for (let at = 0; at < mix.length; at += 4800) {
      const n = Math.min(4800, mix.length - at), data = new Float32Array(n * 2);
      data.set(mix.getChannelData(0).subarray(at, at + n), 0);
      data.set(mix.getChannelData(1).subarray(at, at + n), n);
      const chunk = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(at / 48000 * 1e6), data });
      ae.encode(chunk); chunk.close();
    }
    await ae.flush(); ae.close();
  }
  muxer.finalize();
  download(new Blob([muxer.target.buffer], { type: 'video/mp4' }), `${p.name}.mp4`);
}
