import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { $, $$ } from './lettering';
import { initSections } from './modules/sections';
import { initOrder } from './modules/bill';
import { initOpening } from './modules/opening';
import { initClosing } from './modules/closing';
import { initMotion } from './modules/motion';

gsap.registerPlugin(ScrollTrigger, SplitText);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
if (!still) root.classList.add('moves');

/* ---------- smooth scroll ---------- */
let lenis: Lenis | null = null;
if (!still) {
  lenis = new Lenis({ lerp: .09, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
export const go = (to: HTMLElement | number, quick = false) => {
  if (lenis) lenis.scrollTo(to, { duration: quick ? .01 : 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), force: true, onComplete: () => {
    if (typeof to !== 'number' && Math.abs(to.getBoundingClientRect().top - parseFloat(getComputedStyle(to).scrollMarginTop)) > 6) lenis!.scrollTo(to, { duration: .5, force: true });      // something above changed height on the way
  } });
  else if (typeof to === 'number') scrollTo(0, to); else to.scrollIntoView();
};
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'); if (!a || a.classList.contains('skip')) return;
  const target = $(a.getAttribute('href')!); if (target) { e.preventDefault(); go(a.hash === '#top' ? 0 : target); }
});

/* ---------- the menu on phones ---------- */
const menu = $<HTMLDialogElement>('[data-menu]');
$('[data-menu-open]').onclick = () => { menu.showModal(); lenis?.stop(); };
$('[data-menu-close]').onclick = () => menu.close();
menu.addEventListener('close', () => lenis?.start());
menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) { lenis?.start(); menu.close(); } });      // started first: starting would cancel the scroll to the chapter

/* ---------- which chapter, and whether the bar sits on something dark ---------- */
const nav = $('[data-nav]'), links = $$<HTMLAnchorElement>('[data-chapter]'), chapters = $$('[data-section]'), floors = $$('.bloom, .wind'), dark = [...$$('.street, .work, .making'), ...floors], say = $('.say'), opening = $('.bloom'), board = $('.try');
const covers = (n: Element, y: number) => { const r = n.getBoundingClientRect(); return r.top <= y && r.bottom > y; };
export const readBar = () => {
  const now = chapters.find((c) => covers(c, innerHeight / 2))?.dataset.section;
  links.forEach((a) => { a.classList.toggle('is-on', a.dataset.chapter === now); if (a.dataset.chapter === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  nav.classList.toggle('on-dark', dark.some((d) => covers(d, 34)) || (covers(board, 34) && board.dataset.dark === '1'));
  const under = [say, board, ...dark].find((d) => covers(d, 34));
  nav.style.setProperty('--bar', under ? getComputedStyle(under).getPropertyValue('--ground') : ''); nav.classList.toggle('is-solid', !floors.some((f) => covers(f, 34))); const end = opening.getBoundingClientRect().bottom; nav.classList.toggle('is-leaving', end < innerHeight * .93 && end > 34);
};
addEventListener('scroll', readBar, { passive: true }); addEventListener('resize', readBar);

initOpening(still, readBar); initClosing(still);
initOrder(go);
const built = initSections(go).then(() => document.fonts.ready).then(() => { if (!still) { initMotion(); ScrollTrigger.refresh(); } });
readBar();
// a link such as /#font-idi opens that font in the tester
built.then(() => { const id = location.hash; if (id.length > 1 && !id.startsWith('#font-')) { const t = document.querySelector<HTMLElement>(id); if (t) go(t, true); } });
