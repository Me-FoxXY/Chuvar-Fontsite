import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, font } from '../lettering';
import * as order from '../order';
import { GREETING, at, cursor, indexAt, isReady, layout, margins, paint, place, prepare, small, type Line } from '../poster/posters';
import { Tear } from '../poster/Tear';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t: number) => t * t * (3 - 2 * t);
const TEARS = 3;                                    // so many posters are torn by scrolling; the hand can go on through all of them

/** The opening: a pile of posters with your words on them. One number says how far the pile has been torn. */
export function initOpening(still: boolean, readBar: () => void) {
  const root = document.documentElement, section = $('.tear'), pin = $('.tear__pin'), canvas = $<HTMLCanvasElement>('[data-tear]'), box = $<HTMLInputElement>('[data-poster]'), caret = $('.tear__caret'), nav = $('[data-nav]');
  const title = $('.tear__title'), name = $('.tear__name'), take = $<HTMLButtonElement>('[data-take]'), next = $<HTMLButtonElement>('[data-tear-next]'), back = $<HTMLButtonElement>('[data-tear-back]');
  let tear: Tear | null = null; try { tear = new Tear(canvas); } catch { root.classList.add('no-tear'); }
  const s = { base: still || !tear ? 0 : -.42, scroll: 0, lift: 0 }, sheet = document.createElement('canvas');
  let text = '', mark = 0, lines: Line[] = [], shown = -99, dirty = true, busy = false, seen = true, w = 0, h = 0, dpr = 1, version = 0; const painted = new Map<number, number>();
  const pos = () => s.base + s.scroll, words = () => text.trim() || GREETING, top = () => { const p = pos(), n = Math.floor(p + 1e-4); return { n, u: clamp(p - n) }; };
  const current = () => { const { n, u } = top(); return n + (u > .55 ? 1 : 0); };

  /* ---------- painting: only what is needed, one poster in a frame ---------- */
  const size = () => {
    const W = pin.clientWidth, H = pin.clientHeight; if (W === w && H === h) return; w = W; h = H; margins(parseFloat(getComputedStyle($('.tear__say')).left) / W, W > H && H < 480); dpr = Math.min(devicePixelRatio || 1, 2, 2600 / Math.max(w, h)); canvas.width = sheet.width = Math.round(w * dpr); canvas.height = sheet.height = Math.round(h * dpr);
    tear?.forget(); painted.clear(); dirty = true; root.classList.toggle('tear-tall', h > w); shown = -99;
  };
  const work = () => {
    const { n } = top(), want = tear ? [n, n + 1, n + 2, n + 3] : [n], todo = want.find((k) => isReady(at(k)) && painted.get(k) !== version);
    want.forEach((k) => { if (!isReady(at(k))) prepare(at(k)).then(() => { dirty = true; }); }); prepare(at(n + 4));
    if (todo !== undefined) {
      paint(sheet, at(todo), words(), !text.trim() && document.activeElement === box); painted.set(todo, version);
      if (tear) tear.put(todo, sheet); else canvas.getContext('2d')!.drawImage(sheet, 0, 0);
      tear?.keep([n - 1, ...want]); for (const k of painted.keys()) if (!want.includes(k) && !(tear && k === n - 1)) painted.delete(k); dirty = true; return true;
    }
    return false;
  };
  const colours = (n: number) => {                  // the bar, the words and the buttons take the colours of the paper below them
    const a = at(n), b = at(n + 1); pin.style.setProperty('--over', small(a)); pin.style.setProperty('--over-paper', a.paper); pin.style.setProperty('--ink-now', a.ink); pin.style.setProperty('--under', small(b)); pin.style.setProperty('--under-paper', b.paper);
  };
  let bar = ''; const barColours = (n: number, u: number) => {      // each part of the bar changes when the paper below it does
    const tall = h > w, k = tall ? [.68, .68, .68] : [.6, .3, .8], [l, m, r] = [n + +(u > k[0]), n + +(u > k[1]), n + (tall || !tear ? 0 : 1) + +(u > k[2])].map(at), now = l.id + m.id + r.id; if (now === bar) return; bar = now;
    nav.style.setProperty('--nav', small(l)); nav.style.setProperty('--nav-mid', small(m)); nav.style.setProperty('--nav-end', small(r)); nav.style.setProperty('--nav-end-paper', r.paper);
  };
  const label = () => { const f = font(at(current()).id); take.textContent = order.has(f.id) ? `${f.name} is in your order` : `Take ${f.name}, ₹${order.PRICE_ONE}`; take.setAttribute('aria-pressed', String(order.has(f.id))); };
  const say = (n: number) => {
    const f = font(at(n).id), g = font(at(n + 1).id), start = ((n % 26) + 26) % 26 === 0; title.classList.toggle('is-off', !start); name.classList.toggle('is-off', start);
    $('b', name).textContent = f.name; $('span', name).textContent = f.note; $('[data-next-name]').textContent = g.name; next.ariaLabel = `Tear this poster and see ${g.name}`; back.classList.toggle('is-off', s.base < .5); colours(n); label();
  };
  const spot = () => {                              // the painted cursor and the place to click
    const p = at(current()), W = w, H = h; if (!isReady(p)) return; lines = layout(words(), p.id, place(W, H)); const c = cursor(lines, words(), p.id, text.trim() ? mark : 0); caret.style.cssText = `transform:translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px);height:${c.h.toFixed(1)}px;width:${Math.max(3, c.size * .035).toFixed(1)}px`;
    caret.getAnimations().forEach((a) => { a.currentTime = 0; });
  };
  const frame = () => {
    if (!seen) return; const more = work(); if (!dirty && !more) return; dirty = false; const { n, u } = top(), now = current();
    /* first the poster on top is pulled away, then the strip of the one below is ripped off */
    const pull = clamp(u / .74 + (u ? 0 : s.lift)), rip = u ? ease(clamp((u - .52) / .48)) : 0; tear?.draw(n, pull, rip);
    barColours(n, u); if (now !== shown) { shown = now; say(now); spot(); }
    const calm = u < .04 || u > .985; if (calm === busy) { busy = !calm; pin.classList.toggle('is-tearing', busy); if (calm) spot(); }
    if (!canvas.classList.contains('is-ready') && painted.get(tear ? n + 1 : n) !== undefined) { canvas.classList.add('is-ready'); start(); }
  };

  /* ---------- tearing by hand ---------- */
  let used = still, run: gsap.core.Tween | null = null; const touched = () => { used = true; gsap.killTweensOf(s, 'lift'); s.lift = 0; };
  const goTo = (n: number, time = 1.35) => { touched(); run?.kill(); run = gsap.to(s, { base: n, duration: still ? 0 : time, ease: 'power2.inOut', onUpdate: () => { dirty = true; }, onComplete: () => { dirty = true; } }); if (still) dirty = true; };
  const goal = () => Math.round((run?.isActive() ? run.vars.base as number : s.base));
  next.onclick = () => goTo(goal() + 1); back.onclick = () => goTo(Math.max(0, goal() - 1));
  take.onclick = () => { if (!order.toggle(at(current()).id)) $('#order').scrollIntoView(); }; order.watch(() => { if (shown > -99) label(); });

  let hold: { x: number; y: number; from: number; id: number; on: boolean } | null = null;
  const along = (e: PointerEvent) => { const r = pin.getBoundingClientRect(); return h > w ? (e.clientY - r.top) / w : (e.clientX - r.left) / h; };       // in the units of the shader: the short side is 1
  /* the torn edge follows the pointer: the paper rolls over, so the roll stands halfway between the two */
  const pulled = (X: number) => { const A = Math.max(w, h) / Math.min(w, h), R = .13, c = (X + A * .7 - Math.PI * R) / 2, from = A * .7 + .07, to = -.2 - R - .06; return clamp((c - from) / (to - from), 0, .999) * .74; };
  pin.addEventListener('pointerdown', (e) => { if (e.button || (e.target as Element).closest('button, .words') || busy || (e.pointerType === 'touch' && h > w)) return; hold = { x: e.clientX, y: e.clientY, from: Math.round(s.base), id: e.pointerId, on: false }; });
  addEventListener('pointermove', (e) => {
    if (!hold || e.pointerId !== hold.id) return; const far = h > w ? hold.y - e.clientY : hold.x - e.clientX;
    if (!hold.on) { if (far < 10) return; hold.on = true; box.blur(); touched(); run?.kill(); pin.classList.add('is-held'); }
    gsap.to(s, { base: hold.from + pulled(along(e)), duration: .28, ease: 'power3.out', overwrite: true, onUpdate: () => { dirty = true; } });
  });
  const release = (e: PointerEvent) => { if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; if (!was.on) return; pin.classList.remove('is-held'); const far = s.base - was.from; gsap.killTweensOf(s); goTo(was.from + (far > .2 && e.type !== 'pointercancel' ? 1 : 0), far > .2 ? 1.1 : .7); };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('keydown', (e) => { if (!seen || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || (e.target as Element).closest?.('input, [data-track]') || scrollY > innerHeight * .5 + section.offsetHeight - innerHeight) return; if (e.key === 'ArrowRight') next.click(); if (e.key === 'ArrowLeft' && s.base > .5) back.click(); });

  /* ---------- writing on it ---------- */
  box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; e.preventDefault(); });
  box.addEventListener('click', (e) => { if (busy) return; const r = pin.getBoundingClientRect(); box.focus({ preventScroll: true }); if (text.trim() && box.value === text) { const i = indexAt(lines, at(current()).id, e.clientX - r.left, e.clientY - r.top); box.setSelectionRange(i, i); } });
  const caretMoved = () => { if (document.activeElement !== box) return; mark = box.value === text ? box.selectionStart ?? text.length : mark; spot(); };
  addEventListener('typed', (e) => { const d = (e as CustomEvent<{ text: string; at: number }>).detail; mark = d.at; if (d.text !== text) { text = d.text; version++; dirty = true; } spot(); });
  document.addEventListener('selectionchange', caretMoved); for (const t of ['focus', 'blur']) box.addEventListener(t, () => { pin.classList.toggle('is-writing', document.activeElement === box); version++; dirty = true; spot(); });

  /* ---------- life ---------- */
  const start = () => {
    root.classList.add('is-open'); readBar(); if (still || !tear) return;
    gsap.to(s, { base: 0, duration: 1.7, delay: .45, ease: 'power2.inOut', onUpdate: () => { dirty = true; }, onComplete: () => { if (!used) gsap.to(s, { lift: .075, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1, repeatDelay: .15, delay: 1.6, onUpdate: () => { dirty = true; } }); } });
  };
  size(); if (s.base < 0) s.base = -.42;
  new ResizeObserver(() => { size(); spot(); }).observe(pin); gsap.ticker.add(frame);
  new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; if (seen) dirty = true; }).observe(section);
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { tear?.again(); painted.clear(); dirty = true; });
  if (!still && tear) ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom bottom', onUpdate: (t) => { const q = t.progress * TEARS, n = Math.min(TEARS - 1, Math.floor(q)); s.scroll = n + ease(clamp((q - n - .12) / .76)); if (q > .15) touched(); dirty = true; } });
}
