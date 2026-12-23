import { family, font } from '../lettering';

/* Setting a caption as large as it goes, and finding the place of the cursor in it. */
export const GREETING = 'ഓണാശംസകൾ';
export interface Line { t: string; from: number; to: number; x: number; y: number; size: number }
export interface Box { x: number; y: number; w: number; h: number }
export const pen = document.createElement('canvas').getContext('2d')!;
export const fontOf = (id: string, size: number) => `${size}px "${family(font(id))}"`;

/** Words, and the place where a long greeting may break: ഓണാ | ശംസകൾ. */
function words(text: string) {
  const out: { from: number; to: number }[] = [];
  for (const m of text.matchAll(/\S+/g)) { const cut = m[0].search(/(?<=ാ)ശംസകൾ/); if (cut > 0) out.push({ from: m.index, to: m.index + cut }, { from: m.index + cut, to: m.index + m[0].length }); else out.push({ from: m.index, to: m.index + m[0].length }); }
  return out;
}
/** The largest setting of the text in a box, in one to three lines. */
export function layout(text: string, id: string, box: Box, most = 3, mid = false): Line[] {
  const w = words(text); if (!w.length) return []; pen.font = fontOf(id, 200);
  let best: { scale: number; rows: { t: string; from: number; to: number; l: number; r: number; y: number }[]; h: number; wide: number } | null = null;
  const cuts = (n: number, from = 0): number[][] => (n === 1 ? [[]] : Array.from({ length: w.length - from - n + 1 }, (_, i) => from + i + 1).flatMap((c) => cuts(n - 1, c).map((r) => [c, ...r])));
  for (let n = 1; n <= Math.min(most, w.length); n++) for (const c of w.length > 9 ? [Array.from({ length: n - 1 }, (_, i) => Math.round((i + 1) * w.length / n))] : cuts(n)) {
    let y = 0, wide = 0; const edges = [0, ...c, w.length];
    const rows = edges.slice(1).map((e, i) => { const from = w[edges[i]].from, to = w[e - 1].to, t = text.slice(from, to), m = pen.measureText(t); y += m.actualBoundingBoxAscent + (i ? 30 : 0); const row = { t, from, to, l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, y }; y += m.actualBoundingBoxDescent; wide = Math.max(wide, m.actualBoundingBoxLeft + m.actualBoundingBoxRight); return row; });
    const scale = Math.min(box.w / wide, box.h / y, box.h / (most === 1 ? 190 : 300)); if (!best || scale > best.scale) best = { scale, rows, h: y, wide };
  }
  const { scale, rows, h, wide } = best!, shift = mid ? (box.w - wide * scale) / 2 : 0, top = box.y + (box.h - h * scale) / 2;
  return rows.map((r) => ({ t: r.t, from: r.from, to: r.to, x: box.x + shift + (r.l + (mid ? (wide - r.l - r.r) / 2 : 0)) * scale, y: top + r.y * scale, size: 200 * scale }));
}
/** Where the painted cursor stands: x, top and height. */
export function cursor(lines: Line[], text: string, id: string, index: number) {
  const l = lines.find((q) => index <= q.to) ?? lines[lines.length - 1]; pen.font = fontOf(id, l.size); const m = pen.measureText('പ');
  const over = text.slice(l.to, index); return { x: l.x + pen.measureText(text.slice(l.from, Math.max(l.from, Math.min(index, l.to))) + (l === lines[lines.length - 1] ? over : '')).width, y: l.y - m.actualBoundingBoxAscent * 1.12, h: m.actualBoundingBoxAscent * 1.24, size: l.size };
}
/** The letter nearest to a point, to put the cursor where somebody clicks. */
export function indexAt(lines: Line[], id: string, x: number, y: number) {
  const l = lines.find((q) => y < q.y + q.size * .22) ?? lines[lines.length - 1]; let best = l.to, near = 1e9; pen.font = fontOf(id, l.size);
  for (let i = 0; i <= l.t.length; i++) { if (/[\u0d3e-\u0d4d\u0d57\u0d02]/.test(l.t[i] ?? '')) continue; const d = Math.abs(l.x + pen.measureText(l.t.slice(0, i)).width - x); if (d < near) { near = d; best = l.from + i; } }
  return best;
}
