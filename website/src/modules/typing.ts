import { $, $$, el } from '../lettering';

/* The caption boxes. In Manglish mode an English-letter word turns into Malayalam when the next key is not a letter;
   until then the choices wait under the box and the walls already show the first one. */
type Engine = typeof import('../manglish');
let engine: Engine | null = null, coming: Promise<unknown> | null = null, on = true;
const wake = () => (coming ??= import('../manglish').then((m) => { engine = m; }).catch(() => { coming = null; }));

const kept = new Set<string>();                                   // words the visitor wants in English
const typed = new Map<string, string>();                          // Malayalam -> what was typed, to choose again later
const first = (w: string) => { if (!engine || kept.has(w)) return w; const m = engine.suggest(w)[0] ?? w; if (m !== w) typed.set(m, w); return m; };
const LETTERS = /[A-Za-z]/, PART = /[A-Za-z\u0d00-\u0d7f\u200c\u200d]/;

export function initTyping(said: (text: string) => void) {
  const boxes = $$<HTMLInputElement>('[data-caption]');
  const share = (from: HTMLInputElement | null, shown: string, caret = from?.selectionStart ?? shown.length) => { boxes.forEach((b) => { if (b !== from && b.value !== shown) b.value = shown; }); said(shown); dispatchEvent(new CustomEvent('typed', { detail: { text: shown, at: caret } })); };

  boxes.forEach((box, n) => {
    const list = el('ul', { className: 'words', id: `words-${n}`, hidden: true }); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', 'Malayalam words'); (box.closest('[data-typing]')?.querySelector('[data-words]') ?? box.parentElement!).prepend(list);
    for (const [k, v] of Object.entries({ role: 'combobox', 'aria-expanded': 'false', 'aria-controls': list.id, 'aria-autocomplete': 'list' })) box.setAttribute(k, v);
    let at: [number, number] = [0, 0], choices: string[] = [], pick = 0, moved = false;

    const shut = () => { list.hidden = true; choices = []; moved = false; box.setAttribute('aria-expanded', 'false'); box.removeAttribute('aria-activedescendant'); };
    const mark = () => { $$('li', list).forEach((li, i) => li.setAttribute('aria-selected', String(i === pick))); box.setAttribute('aria-activedescendant', `${list.id}-${pick}`); const li = list.children[pick] as HTMLElement; list.scrollLeft = li.offsetLeft - (list.clientWidth - li.offsetWidth) / 2; };
    const show = () => { const v = box.value; if (choices.length) share(box, v.slice(0, at[0]) + choices[pick] + v.slice(at[1]), at[0] + choices[pick].length); else share(box, v); };
    const write = (v: string, caret: number) => { box.value = v; box.setSelectionRange(caret, caret); };

    const take = (i: number, more: boolean) => {
      const w = choices[i], src = list.dataset.src!, v = box.value, rest = v.slice(at[1]), gap = more && !rest ? ' ' : ''; if (w === undefined) return;
      if (LETTERS.test(w)) kept.add(w); else { kept.delete(src); typed.set(w, src); }
      write(v.slice(0, at[0]) + w + gap + rest, at[0] + w.length + gap.length); shut(); share(box, box.value);
    };

    const read = () => {
      if (!on || !engine) { shut(); return share(box, box.value); }
      let v = box.value, caret = box.selectionStart ?? v.length;
      let a = caret, b = caret; while (a && PART.test(v[a - 1])) a--; while (b < v.length && PART.test(v[b])) b++;
      const word = v.slice(a, b), open = document.activeElement === box && caret > a;
      /* every other English word is finished, so it becomes Malayalam */
      let out = '', to = caret;
      for (const m of v.matchAll(/[A-Za-z]+|[^A-Za-z]+/g)) { const mine = open && m.index < b && m.index + m[0].length > a, w = mine || !LETTERS.test(m[0]) ? m[0] : first(m[0]); if (m.index + m[0].length <= caret) to += w.length - m[0].length; out += w; }
      if (out !== v) { const d = to - caret; write(out, to); v = out; a += d; b += d; }
      const src = !open ? '' : /^[A-Za-z]+$/.test(word) ? word : caret === b ? typed.get(word) ?? '' : '';
      if (!src) { shut(); return share(box, v); }
      at = [a, b]; const fresh = src === word && !kept.has(src), found = engine.suggest(src); choices = [...new Set([...(fresh ? [] : [word]), ...found])].filter((w) => w !== src).slice(0, 5); choices.push(src); if (!fresh && src === word) choices = [src, ...choices.slice(0, -1)];
      pick = 0; moved = false; list.dataset.src = src;
      list.replaceChildren(...choices.map((w, i) => { const li = el('li', { id: `${list.id}-${i}`, textContent: w }); li.setAttribute('role', 'option'); if (w === src) { li.className = 'is-en'; li.ariaLabel = `Keep ${w} in English`; } else li.lang = 'ml'; li.onpointerdown = (e) => e.preventDefault(); li.onclick = () => take(i, true); return li; }));
      list.hidden = false; list.scrollLeft = 0; box.setAttribute('aria-expanded', 'true'); mark(); show();
    };

    box.addEventListener('focus', () => { wake().then(() => { if (box.value) read(); }); });
    box.addEventListener('pointerenter', wake);
    box.addEventListener('input', () => { if (on && !engine) wake().then(read); else read(); });
    box.addEventListener('click', () => { if (box.value) read(); });
    box.addEventListener('blur', () => { if (choices.length) take(pick, false); });
    box.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (!list.hidden) {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (step) { e.preventDefault(); pick = (pick + step + choices.length) % choices.length; moved = true; mark(); return show(); }
        if (e.key === 'Escape') { e.preventDefault(); return take(choices.indexOf(list.dataset.src!), false); }
        if (e.key === 'Enter' && moved) { e.preventDefault(); return take(pick, true); }
        if (moved && e.key === ' ') { e.preventDefault(); return take(pick, true); }      // a space takes the marked word, not the first
      }
      if (e.key === 'Enter') box.blur();
    });
  });

  /* Manglish or English, the same in both places */
  const set = (mode: boolean) => { on = mode; $$('[data-mode] button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.to === 'ml') === on))); };
  $$('[data-mode]').forEach((group) => $$('button', group).forEach((b) => {
    b.onpointerdown = (e) => e.preventDefault();
    b.onclick = () => { set(b.dataset.to === 'ml'); $('input', group.closest('[data-typing]')!).focus(); };
  }));
  set(true);
  const near = new IntersectionObserver((l) => { if (l.some((i) => i.isIntersecting)) { near.disconnect(); wake(); } }, { rootMargin: '100%' }); boxes.forEach((b) => near.observe(b));
}
