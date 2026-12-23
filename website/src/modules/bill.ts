import { ART, FONTS } from '../fonts';
import { $, el } from '../lettering';
import * as order from '../order';

export function initOrder(go: (to: HTMLElement) => void) {
  const { PRICE_ALL, PRICE_ONE } = order; $('[data-price="all"]').textContent = String(PRICE_ALL); $('[data-price="one"]').textContent = String(PRICE_ONE);
  $('[data-save]').textContent = `Bought one by one, the ${FONTS.length} fonts cost ₹${(FONTS.length * PRICE_ONE).toLocaleString('en-IN')}.`;
  $('[data-all]').onclick = () => order.toggle('all');
  $('[data-gallery]').append(...ART.map(([name, alt]) => el('img', { src: `${import.meta.env.BASE_URL}art/${name}.webp`, alt, width: 480, height: 420, loading: 'lazy' })));
  const row = (name: string, price: number, id: string) => el('li', {}, el('span', { textContent: name }), el('span', { textContent: `₹${price}` }), el('button', { type: 'button', textContent: 'Remove', ariaLabel: `Remove ${name}`, onclick: () => order.toggle(id) }));
  let before = -1;
  order.watch(() => {
    const everything = order.all(), names = order.list(), sum = order.total(), send = $<HTMLAnchorElement>('[data-send]'), nudge = $('[data-nudge]');
    $('[data-count]').textContent = everything ? 'all' : String(names.length); $('[data-sum]').textContent = String(sum);
    if (before >= 0 && before !== sum && !matchMedia('(prefers-reduced-motion: reduce)').matches) $('[data-count]').animate([{ transform: 'scale(1.7)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
    before = sum; $('[data-empty]').hidden = !!sum; $('[data-total]').hidden = !sum;
    $('[data-all]').textContent = everything ? 'Remove the full pack' : 'Add the full pack';
    $('[data-lines]').replaceChildren(...(everything ? [row(`Full pack, ${FONTS.length} fonts`, PRICE_ALL, 'all')] : names.map((f) => row(f.name, PRICE_ONE, f.id))));
    const near = !everything && sum > PRICE_ALL - 2 * PRICE_ONE; nudge.hidden = !near;
    if (near) nudge.replaceChildren(sum >= PRICE_ALL ? `The full pack costs less, ₹${PRICE_ALL}. ` : `All ${FONTS.length} fonts cost only ₹${PRICE_ALL - sum} more. `, el('button', { type: 'button', className: 'inline', textContent: 'Take the full pack', onclick: () => order.toggle('all') }));
    send.textContent = sum ? 'Send order by email' : 'Choose fonts'; send.href = sum ? order.letter() : '#fonts';
    $<HTMLAnchorElement>('.nav__order').href = sum ? '#bill' : '#order';
    if (sum && send.href.startsWith('http')) { send.target = '_blank'; send.rel = 'noopener'; } else send.removeAttribute('target');
  });
  void go;
}
