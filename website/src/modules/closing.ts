import gsap from 'gsap';
import { $, font, load } from '../lettering';
import * as order from '../order';
import { spread, type Carpet, type Map4, type View } from '../flowers/Carpet';
import { CARPET_MAP, fetchFor, paintCarpet, paintName } from '../flowers/design';
import { GREETING } from '../flowers/lines';
import { clamp, lie, newSheet, petal, sharp, side } from '../flowers/screen';

/** The end of the page: the same pookkalam in the evening. Scrolling is the wind; it leaves the name on the floor. */
export function initClosing(still: boolean) {
  const section = $('.wind'), pin = $('.wind__pin'), last = $<HTMLButtonElement>('[data-last]');
  const sheet = newSheet(), v: View = { cx: 0, cy: 0, r: 1, tilt: 0, spin: [0, 0, 0], go: 0, wind: true, loose: true, hand: [9, 9, 0, 0], top: 1, petal: 6 }, push = { x: 0, y: 0 };
  let canvas = $<HTMLCanvasElement>('[data-wind]'), carpet: Carpet | null = null, w = 0, h = 0, seen = false, dirty = true, old = true, words = GREETING, asked = false, progress = still ? 1 : 0, was = { x: 9, y: 9 };

  order.watch(() => { const sum = order.total(); last.textContent = sum ? `Finish my order, ₹${sum}` : `Take all 27 fonts, ₹${order.PRICE_ALL}`; });
  last.onclick = () => { if (!order.total()) order.toggle('all'); const a = document.createElement('a'); a.href = '#bill'; document.body.append(a); a.click(); a.remove(); };
  addEventListener('typed', (e) => { words = (e as CustomEvent<{ text: string }>).detail.text.trim() || GREETING; old = true; });

  /* the name covers about the width of the flowers */
  const nameMap = (): Map4 => { const wide = h > w ? Math.min(w * .9, h * .62) : Math.min(w * .58, h * 1.12), x = (h > w ? w * .5 : w - wide * .5 - w * .035) - v.cx, y = (h > w ? h * .245 : h * .47) - v.cy, a = v.r / wide, b = v.r / (wide / 2); return [a, b, .5 - x / wide, .5 - y / (wide / 2)]; };
  const size = () => { const W = pin.clientWidth, H = pin.clientHeight; if (W === w && H === h) return; w = W; h = H; const l = lie(w, h, .05); v.cx = l.cx; v.cy = l.cy; v.r = l.r; v.petal = petal(l.r); carpet?.size(w, h, sharp(w, h)); old = true; };
  const again = async () => {
    old = false; const s = side(v.r, sharp(w, h)), n = Math.min(2048, Math.round(v.r / nameMap()[0] * sharp(w, h)));
    if (!carpet) { const dpr = sharp(w, h), g = canvas.getContext('2d'), m = nameMap(), wide = v.r / m[0]; canvas.width = w * dpr; canvas.height = h * dpr; sheet.width = 2048; sheet.height = 1024; paintName(sheet); if (!g) return; g.fillStyle = '#6f1b12'; g.fillRect(0, 0, canvas.width, canvas.height); g.drawImage(sheet, (v.cx - m[2] * wide) * dpr, (v.cy - m[3] * wide / 2) * dpr, wide * dpr, wide / 2 * dpr); return; }
    sheet.width = sheet.height = s; paintCarpet(sheet, 0, words); const one = carpet.put(0, sheet, CARPET_MAP); sheet.width = n; sheet.height = Math.round(n / 2); paintName(sheet); await Promise.all([one, carpet.put(1, sheet, nameMap())]); dirty = true;
  };
  const wake = () => { if (asked) return; asked = true; Promise.all([fetchFor(0), load(font('utsavam'))]).then(async () => { [carpet, canvas] = spread(canvas); if (!carpet) progress = 1; w = 0; size(); await again(); if (!still) read(); blow(); canvas.classList.add('is-ready');
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { carpet?.build(); old = true; });
  }); };
  const blow = () => { section.classList.toggle('is-blowing', !!carpet && progress < .66); };

  if (!still) section.classList.add('is-blowing');
  size(); new ResizeObserver(size).observe(pin);
  new IntersectionObserver((l) => { if (l[l.length - 1].isIntersecting) wake(); }, { rootMargin: '150%' }).observe(section);
  new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; if (seen) dirty = true; }).observe(section);
  const read = () => { if (!carpet) return; const r = section.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight)); if (p !== progress) { progress = p; dirty = true; blow(); } };
  if (!still) { addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); }
  section.addEventListener('focusin', () => { if (progress < .66) scrollTo(0, document.documentElement.scrollHeight); });

  if (!still) pin.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = pin.getBoundingClientRect(), x = (e.clientX - r.left - v.cx) / v.r, y = (e.clientY - r.top - v.cy) / v.r; if (was.x < 9) { push.x = clamp(push.x * .7 + (x - was.x) * 1.3, -.07, .07); push.y = clamp(push.y * .7 + (y - was.y) * 1.3, -.07, .07); } was = { x, y }; v.hand[0] = x; v.hand[1] = y; dirty = true; });
  gsap.ticker.add(() => {
    if (!seen || !carpet) return; if (old) again();
    if (Math.abs(push.x) + Math.abs(push.y) > .0004) { push.x *= .92; push.y *= .92; dirty = true; } else push.x = push.y = 0; v.hand[2] = push.x; v.hand[3] = push.y;
    if (!dirty) return; dirty = false; v.go = clamp((progress - .05) / .85) * 1.7; carpet.draw(v);
  });
}
