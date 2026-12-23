import { FONTS, type Font } from '../fonts';
import { initTyping } from './typing';
import { $, $$, draw, el, family, font, load, ornament, setIn } from '../lettering';
import * as order from '../order';
import { readBar } from '../main';
import { initSay } from './say';

const lettering = FONTS.filter((f) => !ornament(f));
let now: Font = font('theenaalam'), caption = '';
const heard: ((f: Font) => void)[] = [];
const choose = (f: Font) => { now = f; heard.forEach((fn) => fn(f)); };

const breathe = () => new Promise((ok) => setTimeout(ok));          // lets the browser draw and answer between two pieces of work
export async function initSections(go: (to: HTMLElement) => void) { setNames(); await breathe(); rows(go); await breathe(); tester(); initSay(matchMedia('(prefers-reduced-motion: reduce)').matches); await breathe(); letters(go); nearly('.making', making); if (location.hash.startsWith('#font-')) { const f = font(location.hash.slice(6)); if (f) { choose(f); const show = () => setTimeout(() => go($('#try')), 300); if (document.readyState === 'complete') show(); else addEventListener('load', show); } } }

/* do something once, when the page is about two screens away from it */
function nearly(q: string, fn: () => void) { const o = new IntersectionObserver((l) => { if (l.some((i) => i.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: '250%' }); o.observe($(q)); }

/* words set in one of the fonts: the sentence, the posters, the brand and the footer */
function setNames() {
  setIn($('[data-brand]'), font('utsavam'), .6);
  const foot = $('[data-foot]'), f = font('utsavam'); load(f).then(() => draw(foot, 'ചുവർ', f, { lines: 1 }));
  /* soon after the page has loaded: these words change the height of the page, so they must be ready before anybody scrolls past */
  const saying = () => setTimeout(() => $$('[data-saying] [data-f]').forEach((n) => setIn(n, font(n.dataset.f!), .56)), 300); if (document.readyState === 'complete') saying(); else addEventListener('load', saying);
  const seen = new IntersectionObserver((list) => list.forEach((i) => { if (i.isIntersecting) { seen.unobserve(i.target); i.target.classList.add('is-near'); $$('[data-f]', i.target).forEach(async (n) => { const g = font(n.dataset.f!); await load(g); n.style.fontFamily = `"${family(g)}"`; if (n.tagName === 'P') { const t = n.textContent!; n.ariaLabel = t; n.setAttribute('role', 'img'); draw(n, t, g, { lines: 1 }); } }); } }), { rootMargin: '900px' });
  seen.observe($('.work'));
}

/* ---------- the street of walls: every font painted on its own ---------- */
const COATS: [string, string, string, string][] = [['Yellow', '#f5b01c', '#a3150f', '#14141c'], ['White', '#f3efe2', '#16348c', '#14141c'], ['Blue', '#16348c', '#f5b01c', '#f3efe2'], ['Green', '#0b5a40', '#f3efe2', '#f3efe2'], ['Red', '#b3201a', '#f3efe2', '#f3efe2'], ['Black', '#14141c', '#f5b01c', '#f3efe2']];
const coats = new Map<string, [string, string, string]>(), coatOf = (f: Font) => coats.get(f.id) ?? [f.wall, f.paint, f.small];

/** Two wide walls, then three, and no two neighbours in one colour. */
function arrange(list: HTMLElement[]) {
  const SPANS = [[7, 5], [4, 4, 4], [5, 7], [4, 4, 4]], put: { a: number; b: number; row: number; wall: string }[] = []; let i = 0, row = 0;
  while (i < list.length) {
    const left = list.length - i, spans = left === 1 ? [12] : left === 2 || left === 4 ? [[7, 5], [5, 7]][row % 2] : SPANS[row % 4]; let a = 0;
    for (const w of spans) {
      const li = list[i], f = font(li.dataset.id!), b = a + w, near = new Set([...put.slice(-2).map((p) => p.wall), ...put.filter((p) => p.row === row - 1 && p.a < b && p.b > a).map((p) => p.wall)]);
      const own: [string, string, string] = [f.wall, f.paint, f.small], other = COATS.map(([, ...c]) => c).find((c) => !near.has(c[0])), c = near.has(own[0]) && other ? other : own;
      coats.set(f.id, c); put.push({ a, b, row, wall: c[0] });
      li.style.cssText = `--wall:${c[0]};--paint:${c[1]};--small:${c[2]};--w:${w};--turn:${a / 12};--at:${(i * 37) % 100}% ${(i * 61) % 100}%`; li.classList.toggle('is-wide', spans.length < 3); li.classList.toggle('is-odd', i === list.length - 1 && list.length % 2 === 1); a = b; i++;
    }
    row++;
  }
}

function rows(go: (to: HTMLElement) => void) {
  const tools = $('[data-tools]'), list = $('[data-rows]'), kinds = { all: 'All', brush: 'Brush', block: 'Block', hand: 'Handwriting', special: 'Special' }, shown = () => $$('.row', list).filter((li) => !li.hidden);
  const set = async (li: HTMLElement) => { const f = font(li.dataset.id!); await load(f); draw($('.row__word', li), (!ornament(f) && caption.trim()) || (ornament(f) ? 'aef ngv' : `${f.ml} ${f.en}`), f, { lines: 3 }); li.classList.add('is-set'); };
  const seen = new IntersectionObserver((l) => l.forEach((i) => { if (i.isIntersecting) { seen.unobserve(i.target); set(i.target as HTMLElement); } }), { rootMargin: '600px' });
  const painted = new IntersectionObserver((l) => l.forEach((i) => { if (i.isIntersecting) { painted.unobserve(i.target); i.target.classList.add('is-painted'); } }), { threshold: .05 });
  for (const f of FONTS) {
    const add = el('button', { type: 'button', className: 'row__add', onclick: () => { if (!order.toggle(f.id)) go($('#order')); } });
    const li = el('li', { className: 'row' }, el('div', { className: 'row__wall' }, el('button', { type: 'button', className: 'row__open', ariaLabel: `Try ${f.name}`, onclick: () => { choose(f); go($(ornament(f) ? '#letters' : '#try')); } }, el('span', { className: 'row__word' }), el('span', { className: 'row__name' }, el('b', { textContent: f.name }), el('span', { textContent: f.note }))), add));
    li.dataset.id = f.id; li.dataset.kind = f.kind; list.append(li); seen.observe(li); painted.observe(li);
  }
  arrange(shown());
  order.watch(() => $$('.row', list).forEach((li) => { const b = $('.row__add', li), id = li.dataset.id!, on = order.has(id); b.textContent = order.all() ? 'In the pack' : on ? 'Added' : `Add ₹${order.PRICE_ONE}`; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', `${on ? (order.all() ? 'In your full pack:' : 'Remove') : 'Add'} ${font(id).name}`); }));
  /* once the big caption has scrolled away, the bar holds a small one */
  new IntersectionObserver(([i]) => { const off = !i.isIntersecting && i.boundingClientRect.top < 0; tools.classList.toggle('is-stuck', off); }, { rootMargin: '-80px 0px 0px' }).observe($('.say__field'));
  const bar = $('[data-filter]'); let wait = 0;
  const again = () => { clearTimeout(wait); wait = window.setTimeout(() => $$('.row.is-set', list).forEach(set), 120); };
  for (const [k, name] of Object.entries(kinds)) bar.append(el('button', { type: 'button', textContent: name, ariaPressed: String(k === 'all'), onclick: (e) => { [...bar.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); $$('.row', list).forEach((li) => { li.hidden = k !== 'all' && li.dataset.kind !== k; }); arrange(shown()); again(); dispatchEvent(new Event('page-height')); if (list.getBoundingClientRect().top < 0) { go($('.street')); } } }));
  addEventListener('caption', again); let w = innerWidth; addEventListener('resize', () => { if (w !== innerWidth) { w = innerWidth; again(); } });
}

/* ---------- the tester ---------- */
function tester() {
  const sec = $('.try'), board = $('[data-board]'), pick = $('[data-pick]'), names = $('[data-pick-list]'), add = $('[data-add-current]'), pots = $('[data-coats]');
  /* the list of fonts opens over the wall, every name in its own font */
  const open = (yes: boolean, back = false) => { names.hidden = !yes; pick.setAttribute('aria-expanded', String(yes)); sec.classList.toggle('is-picking', yes); if (yes) { if (!names.childElementCount) fillNames(); $<HTMLElement>('[aria-current]', names)?.focus({ preventScroll: true }); } else if (back) pick.focus(); };
  const mark = () => $$('button', names).forEach((b) => { if (b.dataset.id === now.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  const fillNames = () => { names.append(...lettering.map((f) => { const word = el('span', { className: 'try__word' }), b = el('button', { type: 'button', ariaLabel: f.name, onclick: () => { choose(f); open(false, true); } }, word, el('span', { textContent: f.name })); b.dataset.id = f.id; load(f).then(() => draw(word, f.ml, f, { lines: 1, align: 'min' })); return b; })); mark(); };
  pick.onclick = () => open(names.hidden);
  sec.addEventListener('keydown', (e) => {
    if (names.hidden) return; if (e.key === 'Escape') { e.preventDefault(); return open(false, true); }
    const all = $$('button', names), at = all.indexOf(document.activeElement as HTMLElement), across = getComputedStyle(names).gridTemplateColumns.split(' ').length, to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + across, ArrowUp: at - across, Home: 0, End: all.length - 1 }[e.key];
    if (at >= 0 && to !== undefined) { e.preventDefault(); all[to]?.focus(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!names.hidden && !names.contains(e.target as Node) && !pick.contains(e.target as Node)) open(false); });
  const paint = async () => { const f = ornament(now) ? font('theenaalam') : now, text = caption.trim() || (caption === '' ? 'ഓണാശംസകൾ' : f.ml); await load(f); if (f.id !== pick.dataset.id) return; draw(board, text, f); board.setAttribute('aria-label', `${text}, in ${f.name}`); };
  const coat = (wall: string, ink: string, small: string) => { sec.style.cssText = `--wall:${wall};--paint:${ink};--small:${small}`; dispatchEvent(new Event('coat')); sec.dataset.dark = small === '#f3efe2' ? '1' : '0'; [...pots.children].forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.wall === wall))); readBar(); };
  for (const [name, wall, ink, small] of COATS) { const b = el('button', { type: 'button', ariaLabel: `${name} wall`, onclick: () => coat(wall, ink, small) }); b.dataset.wall = wall; b.style.cssText = `--c:${wall};--p:${ink}`; pots.append(b); }
  const label = () => { if (ornament(now)) return; add.textContent = order.all() ? 'In your full pack' : order.has(now.id) ? `Remove ${now.name}` : `Add ${now.name}, ₹${order.PRICE_ONE}`; };
  heard.push((f) => { if (ornament(f)) return; pick.dataset.id = f.id; $('[data-pick-name]').textContent = f.name; mark(); coat(...coatOf(f)); label(); paint(); });
  order.watch(label); add.onclick = () => { if (!order.toggle(now.id)) $<HTMLAnchorElement>('.nav__order').click(); };
  $$('[data-step]').forEach((b) => { b.onclick = () => choose(lettering[(lettering.indexOf(now) + +b.dataset.step! + lettering.length) % lettering.length]); });
  /* the box above the walls and the one in the tester always hold the same words */
  initTyping((t) => { if (t === caption) return; caption = t; paint(); dispatchEvent(new Event('caption')); });
  let wait = 0; addEventListener('resize', () => { clearTimeout(wait); wait = window.setTimeout(paint, 150); });
  choose(now);
}

/* ---------- letters ---------- */
const SET = 'അ ആ ഇ ഈ ഉ ഊ ഋ എ ഏ ഐ ഒ ഓ ഔ ക ഖ ഗ ഘ ങ ച ഛ ജ ഝ ഞ ട ഠ ഡ ഢ ണ ത ഥ ദ ധ ന പ ഫ ബ ഭ മ യ ര ല വ ശ ഷ സ ഹ ള ഴ റ ൺ ൻ ർ ൽ ൾ ക്ക ങ്ക ങ്ങ ച്ച ഞ്ച ഞ്ഞ ട്ട ണ്ട ത്ത ന്ത ന്ദ ന്ന പ്പ മ്പ മ്മ യ്യ ല്ല ള്ള റ്റ ക്ഷ ജ്ഞ സ്ഥ ഷ്ണ പ്ര ക്ര സ്വ A B C D E F G H I J K L M N O P Q R S T U V W X Y Z a b c d e f g h i j k l m n o p q r s t u v w x y z 0 1 2 3 4 5 6 7 8 9 ₹ % & @ # ! ? *'.split(' ');
const NAMES = 'Pookkalam|Small pookkalam|Mandaram flower|Round flower|Oil lamp|Standing lamp|Mango leaf garland|Heart|Vine|Vine, turned|Leaf|Banana leaf|Moon|Lantern|Temple umbrella|Coconut palm|Balloon|Fireworks|Star|Four-point star|Rising sun|Snake boat|Snowflake|Heart divider|Wave|Swoosh|Spiral|Spiral, turned|Two arcs|Three arcs|Ring of dots'.split('|');
function letters(go: (to: HTMLElement) => void) {
  const grid = $('[data-grid]'), big = $('[data-big]'), note = $('[data-big-note]'), name = $('[data-letters-font]'); let f = now, ready = false;
  const show = async (t: string) => { await load(f); draw(big, t, f, { lines: 1 }); const i = [...'abcdefghijklmnopqrstuvwxyz12345'].indexOf(t); note.textContent = ornament(f) ? `${NAMES[i]}, on the ${t} key` : `${t} in ${f.name}`; $$('button', grid).forEach((b) => { const on = b.dataset.t === t; b.classList.toggle('is-on', on); b.tabIndex = on ? 0 : -1; }); };
  const keys = [...'abcdefghijklmnopqrstuvwxyz12345'], about = $('[data-letters-about]');
  const fill = async () => {                        // the buttons come first and the font later, so the page never changes height while it scrolls
    const orn = ornament(f); name.textContent = f.name; about.textContent = orn ? 'Thirty-one ornaments, each on a letter or number key. This is' : 'Vowels, consonants, joined letters and chillu letters, with English, numbers and ₹. This is';
    grid.lang = 'ml'; grid.classList.toggle('is-orn', orn); grid.replaceChildren(...(orn ? keys : SET).map((t) => { const b = el('button', { type: 'button', textContent: t }); b.dataset.t = t; b.tabIndex = t === (orn ? 'a' : 'അ') ? 0 : -1; if (orn) b.ariaLabel = NAMES[keys.indexOf(t)]; return b; }));
    if (!ready) return; const g = f; await load(g); if (g !== f) return; grid.style.fontFamily = `"${family(f)}"`; show(orn ? 'a' : 'അ');
  };
  for (const type of ['pointerover', 'focusin', 'click']) grid.addEventListener(type, (e) => { const b = (e.target as Element).closest<HTMLElement>('button'); if (b) show(b.dataset.t!); });
  /* one stop for the Tab key, then the arrow keys move between the letters */
  grid.addEventListener('keydown', (e) => {
    const all = $$('button', grid), at = all.indexOf(document.activeElement as HTMLElement), across = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + across, ArrowUp: at - across, Home: 0, End: all.length - 1 }[e.key]; if (at < 0 || to === undefined) return; e.preventDefault(); all[to]?.focus();
  });
  heard.push((g) => { f = g; fill(); }); fill(); name.onclick = () => go($('#fonts'));
  new IntersectionObserver((l, o) => { if (l.some((i) => i.isIntersecting)) { ready = true; o.disconnect(); fill(); } }, { rootMargin: '700px' }).observe(grid);
}

/* ---------- from pen line to letter; motion.ts moves it with the scroll ---------- */
async function making() {
  const svg = $<SVGSVGElement>('[data-making]'), { default: data } = await import('../strokes.json'), d = data[0], NS = svg.namespaceURI!;
  svg.setAttribute('viewBox', `-40 -40 ${d.w + 80} ${d.h + 80}`); const make = (tag: string, a: Record<string, string>) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); svg.append(n); return n; };
  d.shapes.forEach(([key, path], i) => { const n = make('path', { d: path as string, class: 'form' }); n.setAttribute('data-name', { Theeram: 'Theeram', Aana: 'Aana', Utsavam: 'Utsavam', Nilaavu: 'Theenaalam', Hridyam: 'Hridyam', Kamaanam: 'Kamaanam' }[key as string]!); if (!i) n.classList.add('is-on'); });
  d.lines.forEach((l) => { make('path', { d: l, class: 'brush', pathLength: '1' }); }); d.lines.forEach((l) => { make('path', { d: l, class: 'line', pathLength: '1' }); });
  $('[data-making-name]').textContent = 'Theeram'; svg.dataset.ready = '1'; dispatchEvent(new Event('making'));
}
