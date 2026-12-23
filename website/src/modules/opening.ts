import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, font } from '../lettering';
import * as order from '../order';
import { freeze, spread, type View } from '../flowers/Carpet';
import { CARPET_MAP, DISC, RINGS, fetchFor, fine, id, isReady, middle, paintCarpet } from '../flowers/design';
import { GREETING, cursor, indexAt, layout, type Line } from '../flowers/lines';
import { clamp, lie, newSheet, petal, sharp, side } from '../flowers/screen';

const TURNS = 3;                                    // so many fonts pass by scrolling; the keys, the button and the rings go through all of them

/** The opening: a pookkalam with your words in it, one font in the middle and the next three around it. */
export function initOpening(still: boolean, readBar: () => void) {
  const root = document.documentElement, section = $('.bloom'), pin = $('.bloom__pin'), box = $<HTMLInputElement>('[data-petals]'), caret = $('.bloom__caret'), tag = $('[data-tag]');
  const title = $('.bloom__title'), name = $('.bloom__name'), take = $<HTMLButtonElement>('[data-take]'), next = $<HTMLButtonElement>('[data-next]'), back = $<HTMLButtonElement>('[data-back]');
  const [carpet, canvas] = spread($<HTMLCanvasElement>('[data-bloom]')); if (!carpet) root.classList.add('no-petals');
  const sheet = newSheet(), v: View = { cx: 0, cy: 0, r: 1, tilt: 0, spin: [0, 0, 0], go: 0, wind: false, loose: false, hand: [9, 9, 0, 0], top: 1, petal: 6 };
  const cam = { tilt: still || !carpet ? 0 : 1.02, zoom: still || !carpet ? 1 : 1.35, slide: still || !carpet ? 1 : 0 }, turn = [0, 0, 0], roll = { by: 0 };
  let text = '', mark = 0, lines: Line[] = [], w = 0, h = 0, seen = true, dirty = true, shown = 0, goal = 0, scrolled = 0, opened = false, busy = false, old = false, base = { cx: 0, cy: 0, r: 1 };
  const words = () => text.trim() || GREETING, ghost = () => !text.trim() && document.activeElement === box, paint = (n: number) => paintCarpet(sheet, n, words(), ghost());

  const size = () => {
    const W = pin.clientWidth, H = pin.clientHeight; if (W === w && H === h) return; w = W; h = H; base = lie(w, h); const dpr = sharp(w, h); sheet.width = sheet.height = side(base.r, dpr); v.petal = petal(base.r);
    if (carpet) carpet.size(w, h, dpr); else { canvas.width = w * dpr; canvas.height = h * dpr; }
    const d = base.r * DISC; box.style.cssText = `left:${base.cx - d}px;top:${base.cy - d}px;width:${d * 2}px;height:${d * 2}px`; old = true; dirty = true;
  };
  const place = () => { const k = cam.slide, r = base.r * cam.zoom; v.r = r; v.cx = w * .5 + (base.cx - w * .5) * k; v.cy = h * .56 + (base.cy - h * .56) * k; v.tilt = cam.tilt; v.petal = petal(base.r) * cam.zoom; v.spin = turn.map((t, i) => t + roll.by * [1, -.8, .62][i]) as View['spin']; };
  /** Paints what lies there again: other words, another size, or another state of the box. */
  const again = async () => { old = false; if (!isReady(shown)) return; paint(shown); if (carpet) await carpet.put(opened ? 0 : 1, sheet, CARPET_MAP, fine(shown)); else { const g = canvas.getContext('2d')!, k = canvas.width / w, s = base.r / .485; g.fillStyle = '#6f1b12'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(sheet, (base.cx - s / 2) * k, (base.cy - s / 2) * k, s * k, s * k); const f = g.createLinearGradient(0, 0, 0, 120 * k); f.addColorStop(0, '#1c0503e6'); f.addColorStop(.55, '#1c0503a6'); f.addColorStop(1, '#1c050300'); g.fillStyle = f; g.fillRect(0, 0, canvas.width, 120 * k); } dirty = true; };

  const label = () => { const f = font(id(shown)); take.textContent = order.has(f.id) ? 'In your order' : `Take ${f.name}, ₹${order.PRICE_ONE}`; take.setAttribute('aria-pressed', String(order.has(f.id))); };
  const say = () => { const f = font(id(shown)), g = font(id(shown + 1)), start = shown % 26 === 0; title.classList.toggle('is-off', !start); name.classList.toggle('is-off', start); $('b', name).textContent = f.name; $('span', name).textContent = f.note; next.ariaLabel = next.title = `Next font, ${g.name}`; back.ariaLabel = back.title = `Previous font, ${font(id(shown - 1)).name}`; back.disabled = shown < 1; label(); };
  const spot = () => {
    if (!isReady(shown)) return; lines = layout(words(), id(shown), middle(base.cx, base.cy, base.r), 3, true); const c = cursor(lines, words(), id(shown), text.trim() ? mark : 0);
    caret.style.cssText = `transform:translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px);height:${c.h.toFixed(1)}px;width:${Math.max(3, c.size * .03).toFixed(1)}px`; caret.getAnimations().forEach((a) => { a.currentTime = 0; });
  };

  /* Drawing three fonts for the first time takes a moment, so the next pictures are made while nothing moves. */
  const ahead = new Map<string, ImageBitmap>(), key = (n: number) => `${n}|${sheet.width}|${words()}`; let timer = 0, moved = 0;
  const prepareNext = () => { clearTimeout(timer); if (!carpet || still) return; timer = window.setTimeout(async () => {
    const want = [1, 2, 3].map((k) => shown + k); for (const [k, pic] of ahead) if (!want.some((n) => key(n) === k)) { pic.close(); ahead.delete(k); }
    const n = want.find((q) => !ahead.has(key(q))); if (n === undefined || !seen) return; if (busy || !opened || performance.now() - moved < 260) return prepareNext();
    await fetchFor(n); if (busy) return prepareNext(); const k = key(n); paintCarpet(sheet, n, words()); ahead.set(k, await freeze(sheet)); prepareNext();
  }, 280); };
  addEventListener('scroll', () => { moved = performance.now(); }, { passive: true }); pin.addEventListener('pointermove', () => { moved = performance.now(); });

  /* ---------- from one font to the next, petal by petal ---------- */
  const change = async () => {
    if (busy || !opened || goal === shown) return; busy = true; const n = goal; await fetchFor(n);
    const made = ahead.get(key(n)); if (made) ahead.delete(key(n)); else paint(n); shown = n; say(); spot(); tag.classList.remove('is-on');
    if (!carpet || still) { if (carpet) { await carpet.put(0, made ?? sheet, CARPET_MAP, fine(n)); dirty = true; } else again(); busy = false; return void change(); }
    await carpet.put(1, made ?? sheet, CARPET_MAP, fine(n)); v.go = 0; v.loose = false; gsap.to(turn, { 0: turn[0] + .5, 1: turn[1] - .4, 2: turn[2] + .3, duration: 1.5, ease: 'power2.out', overwrite: 'auto' });
    gsap.to(v, { go: 1, duration: 1.05, ease: 'power1.inOut', onUpdate: () => { dirty = true; }, onComplete: () => { carpet!.swap(); v.go = 0; busy = false; dirty = true; change(); prepareNext(); } });
  };
  const goTo = (n: number) => { goal = Math.max(0, n); fetchFor(goal + 1); change(); };
  next.onclick = () => goTo(goal + 1); back.onclick = () => goTo(goal - 1);
  take.onclick = () => { if (!order.toggle(id(shown))) $('#order').scrollIntoView(); }; order.watch(label);

  /* ---------- the hand: petals move aside, rings turn, a click brings the font of a ring to the middle ---------- */
  const polar = (e: PointerEvent) => { const r = pin.getBoundingClientRect(), x = (e.clientX - r.left - base.cx) / base.r, y = (e.clientY - r.top - base.cy) / base.r; return { x, y, d: Math.hypot(x, y), a: Math.atan2(y, x) }; };
  const ringAt = (d: number) => RINGS.findIndex(([a, b]) => d > a - .012 && d < b + .012), push = { x: 0, y: 0 }; let last = { x: 9, y: 9 };
  let hold: { ring: number; a: number; far: number; id: number; speed: number; at: number } | null = null;
  pin.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || !opened) return; const p = polar(e), over = !(e.target as Element).closest('button, .words'), ring = over ? ringAt(p.d) : -1;
    if (!still && carpet) { push.x = clamp(push.x * .7 + (p.x - last.x) * 1.3, -.07, .07); push.y = clamp(push.y * .7 + (p.y - last.y) * 1.3, -.07, .07); if (last.x > 8) push.x = push.y = 0; last = p; v.hand[0] = p.x; v.hand[1] = p.y; dirty = true; }
    pin.classList.toggle('is-ring', ring >= 0); tag.classList.toggle('is-on', ring >= 0 && !hold); if (ring >= 0) { tag.textContent = font(id(shown + ring + 1)).name; const r = pin.getBoundingClientRect(), x = e.clientX - r.left, wide = tag.offsetWidth; tag.style.transform = `translate(${x + 18 + wide > w ? x - wide - 12 : x + 18}px,${e.clientY - r.top + 14}px)`; }
  });
  pin.addEventListener('pointerleave', () => { tag.classList.remove('is-on'); last = { x: 9, y: 9 }; });
  pin.addEventListener('pointerdown', (e) => { if (e.button || !opened || (e.target as Element).closest('button, .words')) return; const p = polar(e), ring = ringAt(p.d); if (ring < 0) return; e.preventDefault(); hold = { ring, a: p.a, far: 0, id: e.pointerId, speed: 0, at: e.timeStamp }; });
  addEventListener('pointermove', (e) => {
    if (!hold || e.pointerId !== hold.id) return; const a = polar(e).a; let d = a - hold.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; hold.a = a; hold.far += Math.abs(d); hold.speed = hold.speed * .6 + d / Math.max(8, e.timeStamp - hold.at) * .4; hold.at = e.timeStamp;
    if (hold.far > .03) { pin.classList.add('is-turning'); gsap.killTweensOf(turn); turn[hold.ring] += d; dirty = true; }
  });
  const release = (e: PointerEvent) => {
    if (!hold || e.pointerId !== hold.id) return; const was = hold; hold = null; pin.classList.remove('is-turning');
    if (was.far <= .03) { if (e.type === 'pointerup') { box.blur(); goTo(shown + was.ring + 1); } return; }
    if (!still && e.timeStamp - was.at < 80) gsap.to(turn, { [was.ring]: turn[was.ring] + clamp(was.speed * 700, -4, 4), duration: 1.8, ease: 'power3.out', onUpdate: () => { dirty = true; } });
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('keydown', (e) => { if (!seen || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || (e.target as Element).closest?.('input, [data-track]') || section.getBoundingClientRect().bottom < innerHeight * .5) return; if (e.key === 'ArrowRight') next.click(); if (e.key === 'ArrowLeft') back.click(); });

  /* ---------- writing ---------- */
  box.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') e.preventDefault(); });
  box.addEventListener('click', (e) => { const r = pin.getBoundingClientRect(); box.focus({ preventScroll: true }); if (text.trim() && box.value === text) { const i = indexAt(lines, id(shown), e.clientX - r.left, e.clientY - r.top); box.setSelectionRange(i, i); } });
  addEventListener('typed', (e) => { const d = (e as CustomEvent<{ text: string; at: number }>).detail; mark = d.at; if (d.text !== text) { text = d.text; old = true; prepareNext(); } spot(); });
  document.addEventListener('selectionchange', () => { if (document.activeElement !== box) return; if (box.value === text) mark = box.selectionStart ?? text.length; spot(); });
  for (const t of ['focus', 'blur']) box.addEventListener(t, () => { pin.classList.toggle('is-writing', document.activeElement === box); if (!text.trim()) old = true; spot(); });

  /* ---------- life ---------- */
  const settle = () => { if (opened) return; opened = true; carpet?.swap(); v.go = 0; v.loose = false; dirty = true; spot(); prepareNext(); };
  const start = () => {
    canvas.classList.add('is-ready'); say(); if (still || !carpet) { root.classList.add('is-open'); if (carpet) carpet.swap(); opened = true; readBar(); dirty = true; return; }
    v.go = -.42; v.loose = true; const t = gsap.timeline({ onUpdate: () => { dirty = true; } });
    t.to(v, { go: 1, duration: 3.1, ease: 'none', onComplete: settle }, 0).to(cam, { tilt: 0, zoom: 1, slide: 1, duration: 2.7, ease: 'power2.inOut' }, .15).fromTo(roll, { by: -1.1 }, { by: 0, duration: 4.4, ease: 'power3.out' }, 0).add(() => { root.classList.add('is-open'); readBar(); }, 2);
    const hurry = () => { t.timeScale(4); for (const k of ['pointerdown', 'keydown', 'wheel', 'touchstart']) removeEventListener(k, hurry); }; for (const k of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(k, hurry, { passive: true });
  };
  size(); let slow = 0, before = 0;
  fetchFor(0).then(again).then(start);
  new ResizeObserver(() => { size(); spot(); }).observe(pin);
  new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; if (seen) { dirty = true; prepareNext(); } }).observe(section);
  gsap.ticker.add((time) => {
    if (!seen || !canvas.classList.contains('is-ready')) return; if (old && !busy) again();
    if (Math.abs(push.x) + Math.abs(push.y) > .0004) { push.x *= .9; push.y *= .9; dirty = true; } else push.x = push.y = 0; v.hand[2] = push.x; v.hand[3] = push.y;
    if (!dirty) { before = 0; return; } dirty = false; place(); carpet?.draw(v);
    const ms = before ? (time - before) * 1000 : 16; before = time; slow = ms > 26 && ms < 200 ? slow + 1 : Math.max(0, slow - 1); if (slow > 14 && carpet && carpet.dpr > .8) { slow = 0; carpet.size(w, h, Math.max(.75, carpet.dpr * .8)); }      // a weak graphics card gets fewer dots
  });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { carpet?.build(); gsap.killTweensOf(v); opened = true; busy = false; v.go = 0; v.loose = false; old = true; });
  if (!still && carpet) ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom bottom', onUpdate: (t) => { roll.by = t.progress * 2.4; dirty = true; const n = Math.min(TURNS, Math.round(t.progress * (TURNS + .5) - .1)); if (n !== scrolled) { const by = n - scrolled; scrolled = n; goTo(goal + by); } } });
}
