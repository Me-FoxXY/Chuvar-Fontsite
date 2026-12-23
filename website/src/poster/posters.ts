import { family, font, load } from '../lettering';

/* One poster for each font: paper, ink, a shade of the paper for the ornament, an ornament key of Alankaram, and how the ornament is used. */
type Kind = 'bloom' | 'rays' | 'row' | 'field' | 'bands' | 'sun';
export interface Poster { id: string; paper: string; ink: string; shade: string; key: string; kind: Kind }
const P = (id: string, paper: string, ink: string, shade: string, key: string, kind: Kind): Poster => ({ id, paper, ink, shade, key, kind });
export const POSTERS: Poster[] = [
  P('utsavam', '#f5b01c', '#b3201a', '#e39a10', 'a', 'bloom'), P('kottaram', '#0b5a40', '#f5b01c', '#0f7452', 'f', 'row'), P('theyyam', '#14141c', '#f4631e', '#2b2023', 'u', 'rays'),
  P('kalyanam', '#f0a9a4', '#8c1330', '#e8928d', 'c', 'field'), P('vilakku', '#16348c', '#f5b01c', '#21459f', 'e', 'bloom'), P('aana', '#e4562a', '#fff1cf', '#cf4319', 'o', 'row'),
  P('theeram', '#f3efe2', '#16348c', '#cfdce0', 'v', 'bands'), P('idi', '#8e1420', '#f5b01c', '#a61d29', 't', 'rays'), P('chaayam', '#86c5b4', '#123a34', '#72b5a3', 'l', 'field'),
  P('mela', '#f5b01c', '#16348c', '#e39a10', 'n', 'row'), P('chuzhali', '#1c2350', '#f3efe2', '#2a3468', '1', 'bloom'), P('kurumbu', '#ef7d2e', '#14141c', '#de6a1b', '5', 'field'),
  P('onappattu', '#f3efe2', '#b3201a', '#f2cf6d', 'b', 'bloom'), P('minnal', '#14141c', '#ffd23d', '#2a2a36', 't', 'field'), P('hridyam', '#c4243a', '#ffe9d6', '#b0182d', 'h', 'bloom'),
  P('kari', '#0b5a40', '#f3efe2', '#0f7452', 'p', 'row'), P('veyil', '#ffc93f', '#b3201a', '#f7b41f', 'r', 'sun'), P('mazha', '#1f4f8f', '#f3efe2', '#2a62ab', 'y', 'bands'),
  P('kamaanam', '#7a1f4a', '#f5b01c', '#8f2b5a', 'd', 'row'), P('pookkalam', '#f3efe2', '#0b5a40', '#f3c9a8', 'a', 'sun'), P('theenaalam', '#3b0f16', '#f4631e', '#57141c', 'e', 'rays'),
  P('rekha', '#f5b01c', '#14141c', '#e39a10', 'z', 'bands'), P('kuttan', '#1a7f8c', '#fff1cf', '#13707c', 'q', 'field'), P('pulli', '#b3201a', '#f3efe2', '#c93026', '5', 'bloom'),
  P('kadalas', '#dfe6d3', '#0b5a40', '#c5d3b5', 'j', 'field'), P('aarambham', '#5a1a78', '#ffd23d', '#6d2790', 's', 'rays'),
];
export const at = (n: number) => POSTERS[((n % POSTERS.length) + POSTERS.length) % POSTERS.length];
const light = (hex: string) => { const n = parseInt(hex.slice(1), 16); return .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255) > 132; };
/** Small text and buttons on this paper. */
export const small = (p: Poster) => (light(p.paper) ? '#14141c' : '#f3efe2');

export const GREETING = 'ഓണാശംസകൾ';
export interface Line { t: string; from: number; to: number; x: number; y: number; size: number }
interface Box { x: number; y: number; w: number; h: number }
const pen = document.createElement('canvas').getContext('2d')!;
const fontOf = (id: string, size: number) => `${size}px "${family(font(id))}"`;

/** Words, and the place where a long greeting may break: ഓണാ | ശംസകൾ. */
function words(text: string) {
  const out: { from: number; to: number }[] = [];
  for (const m of text.matchAll(/\S+/g)) { const cut = m[0].search(/(?<=ാ)ശംസകൾ/); if (cut > 0) out.push({ from: m.index, to: m.index + cut }, { from: m.index + cut, to: m.index + m[0].length }); else out.push({ from: m.index, to: m.index + m[0].length }); }
  return out;
}
/** The largest setting of the text in a box, in one to three lines. */
export function layout(text: string, id: string, box: Box, most = 3): Line[] {
  const w = words(text); if (!w.length) return []; pen.font = fontOf(id, 200);
  let best: { scale: number; rows: { t: string; from: number; to: number; l: number; y: number }[]; h: number } | null = null;
  const cuts = (n: number, from = 0): number[][] => (n === 1 ? [[]] : Array.from({ length: w.length - from - n + 1 }, (_, i) => from + i + 1).flatMap((c) => cuts(n - 1, c).map((r) => [c, ...r])));
  for (let n = 1; n <= Math.min(most, w.length); n++) for (const c of w.length > 9 ? [Array.from({ length: n - 1 }, (_, i) => Math.round((i + 1) * w.length / n))] : cuts(n)) {
    let y = 0, wide = 0; const edges = [0, ...c, w.length];
    const rows = edges.slice(1).map((e, i) => { const from = w[edges[i]].from, to = w[e - 1].to, t = text.slice(from, to), m = pen.measureText(t); y += m.actualBoundingBoxAscent + (i ? 30 : 0); const row = { t, from, to, l: m.actualBoundingBoxLeft, y }; y += m.actualBoundingBoxDescent; wide = Math.max(wide, m.actualBoundingBoxLeft + m.actualBoundingBoxRight); return row; });
    const scale = Math.min(box.w / wide, box.h / y, box.h / (most === 1 ? 190 : 300)); if (!best || scale > best.scale) best = { scale, rows, h: y };
  }
  const { scale, rows, h } = best!, top = box.y + (box.h - h * scale) / 2;
  return rows.map((r) => ({ t: r.t, from: r.from, to: r.to, x: box.x + r.l * scale, y: top + r.y * scale, size: 200 * scale }));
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

/** The part of a poster for the caption: what stays when the strip is torn off. */
let edge = .036, low = false;
/** The margin of the page, as a part of its width, and whether the screen is very low, such as a phone on its side. */
export const margins = (part: number, isLow: boolean) => { edge = part; low = isLow; };
export const place = (w: number, h: number): Box => (w > h ? { x: w * edge, y: h * (low ? .2 : .15), w: w * (.625 - edge), h: h * (low ? .4 : .47) } : { x: w * edge, y: h * .115, w: w * (.96 - edge * 2), h: h * (w / h > .52 ? .27 : .31) });

let grain: HTMLImageElement | null = null;
const ready = new Set<string>();
export async function prepare(p: Poster) {
  if (ready.has(p.id)) return; grain ??= Object.assign(new Image(), { src: `${import.meta.env.BASE_URL}scene/grain.webp` });
  await Promise.all([load(font(p.id)), load(font('alankaram')), grain.decode().catch(() => undefined)]); ready.add(p.id);
}
export const isReady = (p: Poster) => ready.has(p.id);

/** Paints a whole poster. `ghost` prints the caption faintly, as an example to write over. */
export function paint(c: HTMLCanvasElement, p: Poster, text: string, ghost = false): Line[] {
  const g = c.getContext('2d')!, w = c.width, h = c.height, tall = h > w, u = Math.min(w, h), key = (k: string, size: number, x: number, y: number) => { g.font = fontOf('alankaram', size); const m = g.measureText(k); g.fillText(k, x - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = p.paper; g.fillRect(0, 0, w, h); g.fillStyle = p.shade;
  const strip = tall ? { x: w * .5, y: h * .86 } : { x: w * .83, y: h * .7 };
  if (p.kind === 'bloom') { key(p.key, u * (tall ? 1.55 : 1.15), tall ? w * .42 : w * .235, tall ? h * .62 : h * .93); key(p.key, u * (tall ? .5 : .6), strip.x + (tall ? w * .3 : 0), strip.y); }
  if (p.kind === 'rays' || p.kind === 'sun') {
    const x = tall ? w * .5 : w * .3, y = p.kind === 'sun' ? h * .4 : h * 1.02, n = p.kind === 'sun' ? 22 : 34, r = w + h; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = a + Math.PI / n; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.fill();
    g.fillStyle = p.ink; key(p.key, u * (tall ? .34 : .36), strip.x, strip.y + (tall ? h * .02 : 0)); g.fillStyle = p.shade;
  }
  if (p.kind === 'row') { const n = tall ? 4 : 9, s = w / n; for (let i = 0; i < n; i++) key(p.key, s * 1.02, s * (i + .5), h * (tall ? .575 : .865)); key(p.key, u * (tall ? .52 : .66), strip.x, strip.y - (tall ? 0 : h * .03)); }
  if (p.kind === 'field') { const s = u / (tall ? 3.2 : 5); for (let y = 0, r = 0; y < h + s; y += s * .9, r++) for (let x = (r % 2) * s * .55; x < w + s; x += s * 1.1) key(p.key, s * .5, x, y); }
  if (p.kind === 'bands') { const s = u * .16; for (let y = tall ? h * .52 : h * .7; y < h + s; y += s * .9) { const n = Math.ceil(w / s / 1.6) + 1; for (let i = 0; i < n; i++) key(p.key, s * 1.9, i * s * 1.72, y); } }

  const box = place(w, h), lines = layout(text, p.id, box); g.fillStyle = p.ink; g.globalAlpha = ghost ? .38 : 1; lines.forEach((l) => { g.font = fontOf(p.id, l.size); g.fillText(l.t, l.x, l.y); });
  /* the last line once more on the strip: it is what shows below the poster on top */
  g.globalAlpha = 1; const last = lines[lines.length - 1]; if (last) layout(last.t, p.id, tall ? { x: w * edge, y: h * .77, w: w * .8, h: h * .1 } : { x: w * .748, y: h * .29, w: w * (.252 - edge), h: h * .2 }, 1).forEach((l) => { g.font = fontOf(p.id, l.size); g.fillText(l.t, l.x, l.y); });

  /* folds and old paper */
  const fold = (x0: number, y0: number, x1: number, y1: number, r: [number, number, number, number]) => { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, '#fff0'); f.addColorStop(.46, '#ffffff1f'); f.addColorStop(.5, '#0000002e'); f.addColorStop(.56, '#0000000d'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.fillRect(...r); };
  const k = u * .035; for (const q of tall ? [.5] : [.25, .5, .75]) fold(w * q - k, 0, w * q + k, 0, [w * q - k, 0, k * 2, h]); for (const q of tall ? [.25, .5, .75] : [.5]) fold(0, h * q - k, 0, h * q + k, [0, h * q - k, w, k * 2]);
  if (grain?.complete && grain.naturalWidth) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = .34; const s = Math.max(w / grain.naturalWidth, h / grain.naturalHeight); g.drawImage(grain, 0, 0, grain.naturalWidth * s, grain.naturalHeight * s); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  return lines;
}
