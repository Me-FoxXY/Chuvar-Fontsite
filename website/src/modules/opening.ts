import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { $, $$ } from '../lettering';
import type { Wall } from '../wall/Wall';

const ramp = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a))), ease = (t: number) => t * t * (3 - 2 * t);

/** The opening: one scroll value holds the brush, the hour of the day and the camera. */
export async function initWall(still: boolean, readBar: () => void) {
  const section = $('.wall'), canvas = $<HTMLCanvasElement>('[data-wall]'), words = $('[data-words]'), year = $$('[data-year] li'), root = document.documentElement, shade = $('.wall__shade');
  const open = () => root.classList.add('is-open');
  let wall: Wall;
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('no WebGL');
    const { Wall: Make } = await import('../wall/Wall'); wall = new Make(canvas, getComputedStyle(root).getPropertyValue('--page').trim()); await wall.ready; performance.mark('pictures'); await wall.compile(); performance.mark('compiled');
  } catch { root.classList.add('no-wall'); section.dataset.dark = '0'; open(); ScrollTrigger.refresh(); return; }      // a picture of the wall stands in
  const s = wall.state, first = { v: still ? 1 : 0 }; let p = 0;

  const set = () => {
    s.draw = [first.v, ramp(p, .19, .33), ramp(p, .46, .60), ramp(p, .73, .87)];
    s.roll = [1, ease(ramp(p, .07, .20)), ease(ramp(p, .35, .47)), ease(ramp(p, .62, .74))];
    s.hour = ease(ramp(p, .05, .2)) + ease(ramp(p, .35, .5)) + ease(ramp(p, .6, .78)); s.end = ramp(p, .925, .99); shade.style.opacity = String(.75 * (1 - ramp(p, .9, .94)));
    const along = [ramp(p, .19, .33), ramp(p, .46, .60), ramp(p, .73, .87)].map(ease), back = [ramp(p, .07, .2), ramp(p, .35, .47), ramp(p, .62, .74)].map(ease);
    s.pan = .42 * (along[0] + along[1] + along[2] - back[0] - back[1] - back[2]) + .06;          // the camera walks with the brush, then steps back
    s.near = (1 - ease(first.v)) * .55 + .22 * back.reduce((n, b, i) => n + b * (1 - along[i]), 0);
    words.style.opacity = String(1 - ramp(p, .03, .08)); words.style.visibility = p > .08 ? 'hidden' : '';
    const now = p < .12 ? -1 : p < .41 ? 0 : p < .68 ? 1 : 2; year.forEach((li, i) => li.classList.toggle('is-on', i === now)); $('[data-year]').classList.toggle('is-shown', p > .12 && p < .93);
    const d = p > .38 && p < .985 ? '1' : '0'; if (section.dataset.dark !== d) { section.dataset.dark = d; readBar(); }
  };
  set(); wall.warm(); canvas.classList.add('is-ready');
  if (still) { open(); return; }                    // one finished picture, no movement
  wall.play();
  ScrollTrigger.create({ trigger: section, start: 'top top', end: 'bottom bottom', onUpdate: (t) => { p = t.progress; set(); } });
  ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onToggle: (t) => (t.isActive ? wall.play() : wall.pause()) });
  document.addEventListener('visibilitychange', () => { if (document.hidden) wall.pause(); else if (ScrollTrigger.isInViewport(section)) wall.play(); });
  gsap.to(first, { v: 1, duration: 3.4, delay: .5, ease: 'power1.inOut', onUpdate: set });
  setTimeout(open, 1500);
}
