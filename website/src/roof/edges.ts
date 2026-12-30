import { half } from './gl';

const make = (w: number, h: number) => (typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h })) as HTMLCanvasElement, pen = make(1, 1).getContext('2d')!;
export const fontOf = (id: string, size: number) => `${size}px "cv-${id}"`;
/** Where a word stands when it fills a box, measured by its ink. */
export function fill(text: string, id: string, box: { x: number; y: number; w: number; h: number }) {
  pen.font = fontOf(id, 200); const m = pen.measureText(text), l = m.actualBoundingBoxLeft, up = m.actualBoundingBoxAscent, wide = l + m.actualBoundingBoxRight, high = up + m.actualBoundingBoxDescent, k = Math.min(box.w / wide, box.h / high, box.h / 190);
  return { x: box.x + (box.w - wide * k) / 2 + l * k, y: box.y + (box.h - high * k) / 2 + up * k, size: 200 * k };
}

/** How far every dot is from the edge of a word (below zero inside it), so letters, glow and reflection stay smooth at any size. */
export function edges(text: string, id: string, W: number, H: number) {
  const c = make(W, H), g = c.getContext('2d', { willReadFrequently: true })!, box = { x: 118, y: 40, w: W - 236, h: H - 80 }, l = fill(text, id, box); g.font = fontOf(id, l.size); const m = g.measureText(text); g.fillStyle = '#fff'; g.fillText(text, l.x + (W / 2 - (l.x + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2)), H - 60 - m.actualBoundingBoxDescent);
  const a = g.getImageData(0, 0, W, H).data, n = W * H, INF = 1e9, out = new Float32Array(n), inn = new Float32Array(n); for (let i = 0; i < n; i++) { const v = a[i * 4 + 3] / 255; out[i] = v >= .996 ? 0 : v > .004 ? Math.max(0, .5 - v) ** 2 : INF; inn[i] = v <= .004 ? 0 : v < .996 ? Math.max(0, v - .5) ** 2 : INF; }
  const line = (d: Float32Array, o: number, s: number, len: number, f: Float64Array, v: Int32Array, z: Float64Array) => { for (let i = 0; i < len; i++) f[i] = d[o + i * s]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < len; q++) { let x = 0; do { const r = v[k]; x = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (x <= z[k] && --k > -1); k++; v[k] = q; z[k] = x; z[k + 1] = INF; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[o + q * s] = f[r] + (q - r) ** 2; } };
  for (const d of [out, inn]) { const f = new Float64Array(W), v = new Int32Array(W), z = new Float64Array(W + 1); for (let x = 0; x < W; x++) line(d, x, W, H, f, v, z); for (let y = 0; y < H; y++) line(d, y * W, 1, W, f, v, z); }
  let d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i]); for (let k = 0; k < 8; k++) { const e = d.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (Math.abs(d[i]) < 60) e[i] = (d[i] * 4 + (d[i - 1] + d[i + 1] + d[i - W] + d[i + W]) * 2 + d[i - W - 1] + d[i - W + 1] + d[i + W - 1] + d[i + W + 1]) / 16; } d = e; }
  const a16 = new Uint16Array(n); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a16[(H - 1 - y) * W + x] = half(d[y * W + x]); return a16;
}
