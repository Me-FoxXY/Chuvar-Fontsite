import { ART, FONTS } from '../fonts';
import { $, el } from '../lettering';
import * as order from '../order';

export function initOrder(go: (to: HTMLElement) => void) {
  const { PRICE_ALL, PRICE_ONE } = order; $('[data-price="all"]').textContent = String(PRICE_ALL); $('[data-price="one"]').textContent = String(PRICE_ONE);
  $('[data-all]').onclick = () => order.toggle('all');
  $('[data-gallery]').append(...ART.map(([name, alt]) => el('img', { src: `${import.meta.env.BASE_URL}art/${name}.webp`, alt, width: 480, height: 420, loading: 'lazy' })));
  const row = (name: string, price: number, id: string) => el('li', {}, el('span', { textContent: name }), el('span', { textContent: `₹${price}` }), el('button', { type: 'button', textContent: 'Remove', ariaLabel: `Remove ${name}`, onclick: () => order.toggle(id) }));
  order.watch(() => {
    const everything = order.all(), names = order.list(), sum = order.total(), send = $<HTMLAnchorElement>('[data-send]'), nudge = $('[data-nudge]');
    $('[data-count]').textContent = everything ? 'all' : String(names.length); $('[data-sum]').textContent = String(sum);
    $('[data-all]').textContent = everything ? 'Remove the full pack' : 'Add the full pack';
    $('[data-lines]').replaceChildren(...(everything ? [row(`Full pack, ${FONTS.length} fonts`, PRICE_ALL, 'all')] : names.map((f) => row(f.name, PRICE_ONE, f.id))));
    const near = !everything && sum > PRICE_ALL - 2 * PRICE_ONE; nudge.hidden = !near;
    if (near) nudge.replaceChildren(sum >= PRICE_ALL ? `The full pack costs less, ₹${PRICE_ALL}. ` : `All ${FONTS.length} fonts cost only ₹${PRICE_ALL - sum} more. `, el('button', { type: 'button', className: 'inline', textContent: 'Take the full pack', onclick: () => order.toggle('all') }));
    send.textContent = sum ? 'Send order by email' : 'Choose a font first'; send.href = sum ? order.letter() : '#fonts';
    if (sum && send.href.startsWith('http')) { send.target = '_blank'; send.rel = 'noopener'; } else send.removeAttribute('target');
  });
  void go;
}
