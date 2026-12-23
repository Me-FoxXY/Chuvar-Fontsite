import type { Font } from '../fonts';
import { font, load } from '../lettering';
import { fontOf, layout, pen, type Box, type Line } from './lines';
import type { Sheet } from './screen';

/* The pictures that are laid in petals. The colours are the flowers people use: marigold, chrysanthemum, thumba, globe amaranth, hibiscus, butterfly pea and leaves. */
const SUN = '#fbb41a', ORANGE = '#f0691c', WHITE = '#f7f1e1', PURPLE = '#93206f', RED = '#b8142a', BLUE = '#3a3da6', LEAF = '#3d7a2c', DARK = '#6d0f1e';
interface Look { disc: string; ink: string; rings: [string, string][]; bands: [string, string, string]; edge: [string, string] }
const LOOKS: Look[] = [
  { disc: SUN, ink: DARK, rings: [[RED, WHITE], [WHITE, PURPLE], [PURPLE, SUN]], bands: [WHITE, LEAF, ORANGE], edge: [ORANGE, SUN] },
  { disc: WHITE, ink: RED, rings: [[ORANGE, DARK], [PURPLE, WHITE], [SUN, RED]], bands: [LEAF, SUN, LEAF], edge: [RED, WHITE] },
  { disc: PURPLE, ink: SUN, rings: [[WHITE, BLUE], [ORANGE, DARK], [RED, WHITE]], bands: [SUN, LEAF, WHITE], edge: [SUN, ORANGE] },
  { disc: ORANGE, ink: '#4b0a18', rings: [[SUN, RED], [BLUE, WHITE], [WHITE, PURPLE]], bands: [WHITE, ORANGE, LEAF], edge: [PURPLE, WHITE] },
  { disc: RED, ink: WHITE, rings: [[SUN, DARK], [WHITE, RED], [ORANGE, WHITE]], bands: [LEAF, PURPLE, SUN], edge: [WHITE, ORANGE] },
];
export const ORDER = ['utsavam', 'kottaram', 'kalyanam', 'aana', 'theyyam', 'vilakku', 'theeram', 'idi', 'chaayam', 'onappattu', 'mela', 'chuzhali', 'minnal', 'hridyam', 'kurumbu', 'kari', 'veyil', 'kamaanam', 'theenaalam', 'pookkalam', 'kuttan', 'mazha', 'pulli', 'kadalas', 'rekha', 'aarambham'];
export const id = (n: number) => ORDER[((n % ORDER.length) + ORDER.length) % ORDER.length];
/** Thin letters need petals laid with more care. */
export const fine = (n: number) => (['mazha', 'rekha', 'pulli', 'pookkalam', 'vilakku', 'mela', 'kadalas', 'chuzhali'].includes(id(n)) ? .92 : .5);
const look = (n: number) => LOOKS[((n % LOOKS.length) + LOOKS.length) % LOOKS.length];
/** The rings of letters: from, to, as parts of the whole. The shader turns the same three. */
export const RINGS = [[.548, .682], [.706, .823], [.85, .937]] as const;
export const DISC = .52;
/** The caption lies in a box inside the round middle. */
export const middle = (cx: number, cy: number, r: number): Box => ({ x: cx - .455 * r, y: cy - .27 * r, w: .91 * r, h: .54 * r });

const ready = new Set<string>();
export const prepare = (f: Font) => load(f).then(() => { ready.add(f.id); });
export const isReady = (n: number) => [n, n + 1, n + 2, n + 3].every((k) => ready.has(id(k))) && ready.has('alankaram');
export const fetchFor = (n: number) => Promise.all([font('alankaram'), ...[0, 1, 2, 3].map((k) => font(id(n + k)))].map(prepare));

/** Letters that belong together: a consonant with its joined ones and its signs. */
const clusters = (t: string) => t.match(/[\u0d15-\u0d39\u0d7a-\u0d7f](?:\u0d4d[\u200c\u200d]?[\u0d15-\u0d39])*[\u0d3e-\u0d4d\u0d57\u0d02\u0d03\u200c\u200d]*|[\s\S]/gu) ?? [];

/** The whole pookkalam: the words large in the middle, and around them in the next three fonts. */
export function paintCarpet(c: Sheet, n: number, text: string, ghost = false): Line[] {
  const g = c.getContext('2d') as CanvasRenderingContext2D, S = c.width, m = S / 2, R = m * .97, L = look(n); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.textAlign = 'left';
  const disc = (r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(m, m, r * R, 0, 7); g.fill(); };
  const petals = (count: number, r: number, size: number, fill: string, shift = 0) => { g.fillStyle = fill; for (let i = 0; i < count; i++) { const a = (i + shift) / count * Math.PI * 2; g.beginPath(); g.arc(m + Math.cos(a) * r * R, m + Math.sin(a) * r * R, size * R, 0, 7); g.fill(); } };
  petals(28, .952, .062, L.edge[0]); petals(28, .956, .034, L.edge[1]); petals(28, .986, .022, LEAF, .5); disc(.952, L.bands[2]);
  disc(RINGS[2][1], L.rings[2][0]); disc(RINGS[2][0], L.bands[1]); petals(72, .8365, .008, L.edge[1]); disc(RINGS[1][1], L.rings[1][0]); disc(RINGS[1][0], L.bands[0]); petals(60, .694, .008, L.edge[0]); disc(RINGS[0][1], L.rings[0][0]); disc(RINGS[0][0], L.bands[2]); disc(DISC + .015, L.disc);
  RINGS.forEach(([from, to], i) => {
    const f = id(n + i + 1), all = clusters(text), size = 100; pen.font = fontOf(f, size); const box = pen.measureText(text), up = Math.max(box.actualBoundingBoxAscent, 50), down = Math.max(box.actualBoundingBoxDescent, 0);
    const k = (to - from) * R * .82 / (up + down), foot = from * R + (to - from) * R * .1 + down * k, wide = all.map((t) => pen.measureText(t).width * k), gap = size * k * .95, one = wide.reduce((a, b) => a + b, 0) + gap, around = 2 * Math.PI * (foot + up * k * .42);
    const times = Math.max(1, Math.round(around / one)), fit = around / (times * one); g.fillStyle = L.rings[i][1]; let a = -Math.PI / 2 - (one - gap) * fit / 2 / around * 2 * Math.PI;
    for (let q = 0; q < times; q++) {
      all.forEach((t, j) => { const step = wide[j] * fit / around * 2 * Math.PI; if (t.trim()) { g.save(); g.translate(m, m); g.rotate(a + step / 2 + Math.PI / 2); g.translate(0, -foot); g.font = fontOf(f, size * k); g.fillText(t, -wide[j] / 2, 0); g.restore(); } a += step; });
      const step = gap * fit / around * 2 * Math.PI, w = a + step / 2, r = (from + to) / 2 * R; g.save(); g.translate(m + Math.cos(w) * r, m + Math.sin(w) * r); for (let e = 0; e < 5; e++) { g.rotate(Math.PI * .4); g.beginPath(); g.arc(0, (to - from) * R * .14, (to - from) * R * .1, 0, 7); g.fill(); } g.restore(); a += step;
    }
  });
  const lines = layout(text, id(n), middle(m, m, R), 3, true);
  g.fillStyle = L.ink; g.globalAlpha = 1; if (ghost) g.globalAlpha = .4; lines.forEach((l) => { g.font = fontOf(id(n), l.size); g.fillText(l.t, l.x, l.y); }); g.globalAlpha = 1; return lines;
}
export const CARPET_MAP: [number, number, number, number] = [.485, .485, .5, .5];

/** What is left on the floor in the evening: the name, and a few petals the wind forgot. */
export function paintName(c: Sheet) {
  const g = c.getContext('2d') as CanvasRenderingContext2D, w = c.width, h = c.height; g.clearRect(0, 0, w, h); const f = g.createLinearGradient(0, h * .1, 0, h * .92); f.addColorStop(0, SUN); f.addColorStop(.46, SUN); f.addColorStop(.62, ORANGE); f.addColorStop(1, RED);
  g.fillStyle = f; pen.font = fontOf('utsavam', 200); const q = pen.measureText('ചുവർ'), wide = q.actualBoundingBoxLeft + q.actualBoundingBoxRight, high = q.actualBoundingBoxAscent + q.actualBoundingBoxDescent, k = Math.min(w * .94 / wide, h * .92 / high);
  g.font = fontOf('utsavam', 200 * k); g.fillText('ചുവർ', (w - wide * k) / 2 + q.actualBoundingBoxLeft * k, (h - high * k) / 2 + q.actualBoundingBoxAscent * k);
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i++) { g.fillStyle = [SUN, ORANGE, WHITE, PURPLE, RED][i % 5]; g.beginPath(); g.arc(rnd() * w, h * (.02 + rnd() * .96), w * .0045, 0, 7); g.fill(); }
}
