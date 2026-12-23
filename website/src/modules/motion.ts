import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { $, $$ } from '../lettering';

const part = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** Everything that moves with the scroll after the opening. */
export function initMotion() {
  /* headings are wiped on, left to right, the way a line is lettered */
  $$('[data-split]').forEach((h) => { const s = SplitText.create(h, { type: 'lines' }); gsap.fromTo(s.lines, { clipPath: 'inset(-20% 100% -20% 0%)' }, { clipPath: 'inset(-20% -5% -20% 0%)', duration: 1.3, ease: 'power3.inOut', stagger: .18, scrollTrigger: { trigger: h, start: 'top 86%' } }); });
  $$('[data-rise]').forEach((n) => gsap.from(n, { y: 26, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 90%' } }));

  /* the sentence is painted word by word */
  const words = $$('[data-saying] span'); words.forEach((w) => w.style.setProperty('--p', '0'));
  ScrollTrigger.create({ trigger: '[data-saying]', start: 'top 78%', end: 'bottom 55%', scrub: true, onUpdate: (t) => words.forEach((w, i) => w.style.setProperty('--p', part(t.progress, i / words.length, (i + 1.15) / words.length).toFixed(3))) });

  /* posters slide past sideways while the page is held; narrow screens swipe them instead */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 56rem)', () => {
    const sec = $('.work'), track = $('[data-track]'), far = () => Math.max(0, track.scrollWidth - innerWidth); sec.classList.add('is-held');
    const slide = gsap.to(track, { x: () => -far(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: () => `+=${far() * 1.05}`, pin: true, scrub: .6, invalidateOnRefresh: true, anticipatePin: 1 } });
    $$('.sheet', track).forEach((n, i) => gsap.fromTo($('.art', n), { rotate: i % 2 ? 3.2 : -2.6, y: i % 2 ? 34 : -20 }, { rotate: 0, y: 0, ease: 'none', scrollTrigger: { trigger: n, containerAnimation: slide, start: 'left 102%', end: 'left 45%', scrub: true } }));
    return () => sec.classList.remove('is-held');
  });

  /* one letter, from its pen line to six fonts */
  let set = (_: number) => {};
  $('.making').classList.add('is-held'); const scroll = ScrollTrigger.create({ trigger: '.making', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (t) => set(t.progress) });
  const board = () => {                             // the drawing itself arrives when the page comes near
    const svg = $<SVGSVGElement>('[data-making]'), lines = $$<SVGPathElement>('.line', svg), brush = $$<SVGPathElement>('.brush', svg), forms = $$<SVGPathElement>('.form', svg), steps = $$('[data-steps] li'), name = $('[data-making-name]');
    set = (p: number) => {
      const a = part(p, .02, .34), b = part(p, .34, .56), c = part(p, .58, .98), n = lines.length;
      lines.forEach((l, i) => { const q = part(a, i / n, (i + 1) / n); l.style.strokeDashoffset = String(1 - q); l.style.opacity = q ? String(1 - part(c, 0, .06)) : '0'; });
      brush.forEach((l, i) => { const q = part(b, i / n, (i + 1) / n); l.style.strokeDashoffset = String(1 - q); l.style.opacity = q && c < .02 ? '1' : '0'; });
      const k = c < .02 ? -1 : Math.min(forms.length - 1, Math.floor(c * forms.length * .999)); forms.forEach((f, i) => f.classList.toggle('is-on', i === k)); name.textContent = k < 0 ? '' : forms[k].dataset.name!;
      steps.forEach((s, i) => s.classList.toggle('is-on', i === (p < .34 ? 0 : p < .57 ? 1 : 2)));
    };
    set(scroll.progress);
  };
  if ($('[data-making]').dataset.ready) board(); else addEventListener('making', board, { once: true });

  gsap.fromTo('[data-foot]', { yPercent: 38 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  addEventListener('page-height', () => ScrollTrigger.refresh());
  let h = document.body.scrollHeight; new ResizeObserver(() => { if (Math.abs(document.body.scrollHeight - h) > 4) { h = document.body.scrollHeight; ScrollTrigger.refresh(); } }).observe($('main'));
}
