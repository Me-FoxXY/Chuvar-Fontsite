import gsap from 'gsap';
import { $ } from '../lettering';
import * as order from '../order';
import type { Rooftop } from '../roof/Rooftop';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The end of the page: the name on a roof. Scrolling takes the sun down, then the letters light one after another. */
export function initClosing(still: boolean) {
  const section = $('.roof'), pin = $('.roof__pin'), take = $<HTMLButtonElement>('[data-last]');
  let roof: Rooftop | null = null, ready = false, asked = false, seen = false, w = 0, h = 0, goal = still ? 1 : 0, now = goal, slow = 0, before = 0; const hand = { x: 0, y: 0, tx: 0, ty: 0 };

  order.watch(() => { const sum = order.total(); take.textContent = sum ? `Finish my order, ₹${sum}` : `Take all 27 fonts, ₹${order.PRICE_ALL}`; });
  take.onclick = () => { if (!order.total()) order.toggle('all'); const a = document.createElement('a'); a.href = '#bill'; document.body.append(a); a.click(); a.remove(); };

  /* the words wait until the letters are lit */
  const show = () => { section.classList.toggle('is-early', !!roof?.moving && ready && now < .84); };
  const read = () => { const r = section.getBoundingClientRect(); goal = still ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const size = () => { const W = pin.clientWidth, H = pin.clientHeight; if (!roof || (W === w && H === h)) return; w = W; h = H; roof.size(w, h); roof.low = $('.roof__end').offsetHeight / h; };
  const wake = async () => {
    if (asked) return; asked = true;
    try {
      const { Rooftop: Make } = await import('../roof/Rooftop'); roof = new Make($<HTMLCanvasElement>('[data-roof]'), 'ചുവർ', 'utsavam'); await roof.prepare(); size(); read(); now = goal; ready = true;
      if (!roof.moving) section.classList.add('is-still'); else { roof.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault()); roof.canvas.addEventListener('webglcontextrestored', () => roof!.rebuild()); }
      roof.draw(0, goal); roof.canvas.classList.add('is-ready'); show();
    } catch { asked = false; }                      // the words stand on a plain dark ground until it works
  };

  read(); if (!still) { addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); }
  new ResizeObserver(() => { size(); if (still && ready) roof!.draw(0, 1); }).observe(pin);
  new IntersectionObserver((l) => { if (l[l.length - 1].isIntersecting) wake(); }, { rootMargin: '200%' }).observe(section);
  new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; before = 0; }).observe(section);
  section.addEventListener('focusin', () => { if (goal < .9 && roof?.moving) scrollTo(0, document.documentElement.scrollHeight); });      // somebody comes here with the Tab key
  if (still) return;

  pin.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; hand.tx = e.clientX / w * 2 - 1; hand.ty = e.clientY / h * 2 - 1; });
  gsap.ticker.add((time) => {
    if (!seen || !ready || !roof!.moving) return; hand.x += (hand.tx - hand.x) * .05; hand.y += (hand.ty - hand.y) * .05; now = roof!.draw(time, goal, hand.x, hand.y); show();
    const ms = before ? (time - before) * 1000 : 16; before = time; slow = ms > 26 && ms < 200 ? slow + 1 : Math.max(0, slow - 1); if (slow > 14) { slow = 0; roof!.coarser(); }      // a weak graphics card gets fewer dots
  });
}
