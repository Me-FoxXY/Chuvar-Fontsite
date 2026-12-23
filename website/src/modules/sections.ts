import { FONTS, type Font } from '../fonts';
import { manglish } from '../manglish';
import { $, $$, draw, el, family, font, load, ornament, setIn } from '../lettering';
import * as order from '../order';
import { readBar } from '../main';

const lettering = FONTS.filter((f) => !ornament(f));
let now: Font = font('theenaalam'), caption = '';
const heard: ((f: Font) => void)[] = [];
const choose = (f: Font) => { now = f; heard.forEach((fn) => fn(f)); };

const breathe = () => new Promise((ok) => setTimeout(ok));          // lets the browser draw and answer between two pieces of work
export async function initSections(go: (to: HTMLElement) => void) { setNames(); await breathe(); rows(go); await breathe(); tester(); await breathe(); letters(go); nearly('.making', making); if (location.hash.startsWith('#font-')) { const f = font(location.hash.slice(6)); if (f) { choose(f); const show = () => setTimeout(() => go($('#try')), 300); if (document.readyState === 'complete') show(); else addEventListener('load', show); } } }

/* do something once, when the page is about two screens away from it */
function nearly(q: string, fn: () => void) { const o = new IntersectionObserver((l) => { if (l.some((i) => i.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: '250%' }); o.observe($(q)); }

/* words set in one of the fonts: the sentence, the posters, the brand and the footer */
function setNames() {
  setIn($('[data-brand]'), font('utsavam'), .6);
  const foot = $('[data-foot]'), f = font('utsavam'); load(f).then(() => draw(foot, 'ചുവർ', f, { lines: 1 }));
  nearly('[data-saying]', () => $$('[data-saying] [data-f]').forEach((n) => setIn(n, font(n.dataset.f!), .56)));
  const seen = new IntersectionObserver((list) => list.forEach((i) => { if (i.isIntersecting) { seen.unobserve(i.target); i.target.classList.add('is-near'); $$('[data-f]', i.target).forEach(async (n) => { const g = font(n.dataset.f!); await load(g); n.style.fontFamily = `"${family(g)}"`; if (n.tagName === 'P') { const t = n.textContent!; n.ariaLabel = t; n.setAttribute('role', 'img'); draw(n, t, g, { lines: 1 }); } }); } }), { rootMargin: '900px' });
  seen.observe($('.work'));
}

/* ---------- the list ---------- */
function rows(go: (to: HTMLElement) => void) {
  const wideRow = matchMedia('(min-width: 56rem)'), tools = $('[data-tools]'), list = $('[data-rows]'), kinds = { all: 'All', brush: 'Brush', block: 'Block', hand: 'Handwriting', special: 'Special' };
  const set = async (li: HTMLElement) => { const f = font(li.dataset.id!); await load(f); draw($('.row__word', li), (!ornament(f) && caption.trim()) || (ornament(f) ? 'aefngv' : wideRow.matches ? `${f.ml} ${f.en}` : f.ml), f, { lines: 1, align: 'min' }); li.classList.add('is-set'); };
  const seen = new IntersectionObserver((l) => l.forEach((i) => { if (i.isIntersecting) { seen.unobserve(i.target); set(i.target as HTMLElement); } }), { rootMargin: '600px' });
  for (const f of FONTS) {
    const add = el('button', { type: 'button', className: 'row__add', onclick: () => { if (!order.toggle(f.id)) go($('#order')); } });
    const li = el('li', { className: 'row' }, el('button', { type: 'button', className: 'row__open', ariaLabel: `Try ${f.name}`, onclick: () => { choose(f); go($(ornament(f) ? '#letters' : '#try')); } }, el('span', { className: 'row__word' }), el('span', { className: 'row__name' }, el('b', { textContent: f.name }), el('span', { textContent: f.note }))), add);
    li.dataset.id = f.id; li.dataset.kind = f.kind; li.style.cssText = `--wall:${f.wall};--paint:${f.paint};--small:${f.small}`; list.append(li); seen.observe(li);
  }
  order.watch(() => $$('.row', list).forEach((li) => { const b = $('.row__add', li), id = li.dataset.id!, on = order.has(id); b.textContent = order.all() ? 'In the pack' : on ? 'Added' : `Add ₹${order.PRICE_ONE}`; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', `${on ? (order.all() ? 'In your full pack:' : 'Remove') : 'Add'} ${font(id).name}`); }));
  const bar = $('[data-filter]');
  for (const [k, name] of Object.entries(kinds)) bar.append(el('button', { type: 'button', textContent: name, ariaPressed: String(k === 'all'), onclick: (e) => { [...bar.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); $$('.row', list).forEach((li) => { li.hidden = k !== 'all' && li.dataset.kind !== k; }); dispatchEvent(new Event('page-height')); if (list.getBoundingClientRect().top < 0) go(tools); } }));
  let wait = 0; const again = () => { clearTimeout(wait); wait = window.setTimeout(() => $$('.row.is-set', list).forEach(set), 160); };
  addEventListener('caption', again); let w = innerWidth; addEventListener('resize', () => { if (w !== innerWidth) { w = innerWidth; again(); } });
}

/* ---------- the tester ---------- */
const COATS: [string, string, string, string][] = [['Yellow', '#f5b01c', '#a3150f', '#14141c'], ['White', '#f3efe2', '#16348c', '#14141c'], ['Blue', '#16348c', '#f5b01c', '#f3efe2'], ['Green', '#0b5a40', '#f3efe2', '#f3efe2'], ['Red', '#b3201a', '#f3efe2', '#f3efe2'], ['Black', '#14141c', '#f5b01c', '#f3efe2']];
function tester() {
  const sec = $('.try'), board = $('[data-board]'), pick = $<HTMLSelectElement>('[data-pick]'), boxes = $$<HTMLInputElement>('[data-caption]'), switches = $$<HTMLInputElement>('[data-keys]'), add = $('[data-add-current]'), coats = $('[data-coats]');
  pick.append(...lettering.map((f) => new Option(f.name, f.id)));
  const paint = async () => { const f = ornament(now) ? font('theenaalam') : now, text = caption.trim() || (caption === '' ? 'ഓണാശംസകൾ' : f.ml); await load(f); if (f.id !== pick.value) return; draw(board, text, f); board.setAttribute('aria-label', `${text}, in ${f.name}`); };
  const coat = (wall: string, ink: string, small: string) => { sec.style.cssText = `--wall:${wall};--paint:${ink};--small:${small}`; dispatchEvent(new Event('coat')); sec.dataset.dark = small === '#f3efe2' ? '1' : '0'; [...coats.children].forEach((b) => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.wall === wall))); readBar(); };
  for (const [name, wall, ink, small] of COATS) { const b = el('button', { type: 'button', ariaLabel: `${name} wall`, onclick: () => coat(wall, ink, small) }); b.dataset.wall = wall; b.style.cssText = `--c:${wall};--p:${ink}`; coats.append(b); }
  const label = () => { if (ornament(now)) return; add.textContent = order.all() ? 'In your full pack' : order.has(now.id) ? `Remove ${now.name}` : `Add ${now.name}, ₹${order.PRICE_ONE}`; };
  heard.push((f) => { if (ornament(f)) return; pick.value = f.id; coat(f.wall, f.paint, f.small); label(); paint(); });
  order.watch(label); add.onclick = () => { if (!order.toggle(now.id)) $<HTMLAnchorElement>('.nav__order').click(); };
  pick.onchange = () => choose(font(pick.value));
  $$('[data-step]').forEach((b) => { b.onclick = () => choose(lettering[(lettering.indexOf(now) + +b.dataset.step! + lettering.length) % lettering.length]); });
  /* the box above the list and the one in the tester always hold the same words */
  const said = (t: string) => { caption = t; boxes.forEach((b) => { if (b.value !== t) b.value = t; }); paint(); dispatchEvent(new Event('caption')); };
  let typed = '';                                   // the English letters behind the Malayalam, while that is switched on
  boxes.forEach((box) => box.addEventListener('input', (e) => {
    if (!switches[0].checked) return said(box.value);
    const shown = manglish(typed);
    if (box.value.startsWith(shown)) typed += box.value.slice(shown.length);
    else if ((e as InputEvent).inputType?.startsWith('delete') && shown.startsWith(box.value)) typed = box.value ? typed.slice(0, -1) : '';
    else typed = box.value;
    box.value = manglish(typed); said(box.value);
  }));
  switches.forEach((k, i) => { k.onchange = () => { typed = caption; switches.forEach((o) => { o.checked = k.checked; }); $$('[data-hint]').forEach((h) => { h.hidden = !k.checked; }); boxes[i].focus(); }; });
  boxes.forEach((box) => { box.onkeydown = (e) => { if (e.key === 'Enter') box.blur(); }; });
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
