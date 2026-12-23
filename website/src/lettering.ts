import { FONTS, type Font } from './fonts';

export const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q)!;
export const $$ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => [...root.querySelectorAll<T>(q)];
export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
export const font = (id: string) => FONTS.find((f) => f.id === id)!;
export const family = (f: Font) => `cv-${f.id}`;
export const ornament = (f: Font) => f.id === 'alankaram';

/* Fonts load only when something needs them. */
const loading = new Map<string, Promise<unknown>>();
export function load(f: Font) {
  if (!loading.has(f.id)) {
    const face = new FontFace(family(f), `url(${import.meta.env.BASE_URL}fonts/${f.id}.woff2)`);
    document.fonts.add(face); loading.set(f.id, face.load().catch(() => undefined));
  }
  return loading.get(f.id)!;
}

const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;      // only measures, so it needs no graphics card
const wide = (t: string) => pen.measureText(t).width;

/* The best way to break the words over n lines. */
function lay(words: string[], n: number): string[] {
  if (n === 1) return [words.join(' ')];
  let best: string[] | null = null; const size = (l: string[]) => Math.max(...l.map(wide));
  for (let i = 1; i <= words.length - n + 1; i++) { const l = [words.slice(0, i).join(' '), ...lay(words.slice(i), n - 1)]; if (!best || size(l) < size(best)) best = l; }
  return best!;
}

/** Fill a box with words, measured by their ink and not by their line height. */
export function draw(box: HTMLElement, text: string, f: Font, { lines: max = 3, align = 'mid' as 'min' | 'mid' } = {}) {
  pen.font = `200px "${family(f)}"`;
  const words = text.trim().split(/\s+/), ratio = (box.clientWidth || 600) / (box.clientHeight || 300);
  let best: { scale: number; rows: { t: string; l: number; r: number; y: number }[]; w: number; h: number } | null = null;
  for (let n = 1; n <= Math.min(max, words.length); n++) {
    let y = 0; const rows = lay(words, n).map((t, i) => { const m = pen.measureText(t); y += m.actualBoundingBoxAscent + (i ? 26 : 0); const row = { t, l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, y }; y += m.actualBoundingBoxDescent; return row; });
    const w = Math.max(...rows.map((q) => q.l + q.r)), scale = Math.min(ratio / w, 1 / y);
    if (!best || scale > best.scale) best = { scale, rows, w, h: y };
  }
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), b = best!;
  svg.setAttribute('viewBox', `-3 -3 ${b.w + 6} ${b.h + 6}`); svg.setAttribute('preserveAspectRatio', `x${align === 'min' ? 'Min' : 'Mid'}YMid meet`); svg.setAttribute('aria-hidden', 'true');
  for (const q of b.rows) {
    const t = document.createElementNS(NS, 'text'); t.setAttribute('x', String((align === 'min' ? 0 : (b.w - q.l - q.r) / 2) + q.l)); t.setAttribute('y', String(q.y)); t.setAttribute('font-size', '200'); t.setAttribute('font-family', family(f)); t.textContent = q.t; svg.append(t);
  }
  box.replaceChildren(svg);
}

/** Set running text in one of the fonts at an even height, whatever the proportions of that font. */
export async function setIn(node: HTMLElement, f: Font, height = .62) {
  await load(f); pen.font = `200px "${family(f)}"`; const m = pen.measureText(ornament(f) ? 'a' : 'പ');
  node.style.fontFamily = `"${family(f)}"`; node.style.fontSize = `${(height * 200 / m.actualBoundingBoxAscent).toFixed(3)}em`;
}
