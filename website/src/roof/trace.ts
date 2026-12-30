import { font, load } from '../lettering';
import { edges } from './edges';
import type { Job } from './tracer';

/** Asks a background worker; a browser that has none, or whose worker cannot draw letters, does the work here. */
export async function outline(text: string, id: string, W: number, H: number): Promise<Uint16Array<ArrayBuffer>> {
  const out = typeof OffscreenCanvas !== 'function' ? null : await new Promise<Uint16Array<ArrayBuffer> | null>((done) => {
    try {
      const worker = new Worker(new URL('./tracer.ts', import.meta.url), { type: 'module' }), end = (v: Uint16Array<ArrayBuffer> | null) => { worker.terminate(); done(v); };
      worker.onmessage = (e) => end(e.data); worker.onerror = () => end(null); worker.postMessage({ text, font: id, W, H, url: new URL(`${import.meta.env.BASE_URL}fonts/${id}.woff2`, location.href).href } satisfies Job);
    } catch { done(null); }
  });
  if (out) return out;
  await load(font(id)); return edges(text, id, W, H);
}
