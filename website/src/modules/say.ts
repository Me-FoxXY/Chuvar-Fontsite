import { $, family, font, load } from '../lettering';

/* The big caption is written straight on a wall: a real text field, set in one of the fonts, with a painted cursor. */
const WORDS: [string, string][] = [['vivaha mangalam', 'വിവാഹ മംഗളം'], ['mega offer', 'മെഗാ ഓഫർ'], ['onashamsakal', 'ഓണാശംസകൾ']];

export async function initSay(still: boolean) {
  const field = $('.say__field'), box = $<HTMLInputElement>('[data-say]'), caret = $('[data-caret]'), f = font('utsavam'), pen = document.createElement('canvas').getContext('2d')!;
  let size = 0; const wide = (t: string) => { pen.font = `200px "${family(f)}"`; return pen.measureText(t).width / 200; };
  const place = () => {
    const at = document.activeElement === box ? box.selectionStart ?? box.value.length : box.value.length, before = box.value ? box.value.slice(0, at) : document.activeElement === box ? '' : box.placeholder;
    caret.style.transform = `translateX(${(wide(before) * size - box.scrollLeft).toFixed(1)}px)`; caret.getAnimations().forEach((a) => { a.currentTime = 0; });      // solid while typing, blinking at rest
  };
  const fit = () => {                               // one line, as large as the wall allows
    const most = field.clientHeight / 1.9, room = field.clientWidth * .97; size = Math.max(30, Math.min(most, room / Math.max(.1, wide(box.value || box.placeholder)))); field.style.setProperty('--size', `${size.toFixed(1)}px`); place();
  };
  await load(f); box.style.fontFamily = `"${family(f)}"`; field.classList.add('is-ready'); fit();
  addEventListener('typed', fit); addEventListener('resize', fit); document.addEventListener('selectionchange', () => { if (document.activeElement === box) place(); });
  for (const type of ['focus', 'blur', 'scroll']) box.addEventListener(type, place);
  field.addEventListener('pointerdown', (e) => { if (e.target !== box) { e.preventDefault(); box.focus(); } });
  if (still) return;

  /* shows once how it works: three captions are typed in English letters and turn into Malayalam */
  let stop = false; const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms)), put = (t: string) => { box.placeholder = t; fit(); };
  const end = () => { if (!stop) { stop = true; put(WORDS[2][1]); } }; box.addEventListener('focus', end, { once: true }); addEventListener('typed', () => { if (box.value) end(); });
  new IntersectionObserver(async (l, o) => {
    if (!l.some((i) => i.isIntersecting)) return; o.disconnect(); await wait(900);
    for (const [latin, ml] of WORDS) { for (let i = 1; i <= latin.length && !stop; i++) { put(latin.slice(0, i)); await wait(75); } if (stop) return; await wait(380); if (stop) return; put(ml); await wait(1500); if (stop) return; }
    stop = true;
  }, { threshold: .7 }).observe(field);
}
