import { FONTS } from './fonts';
import { EMAIL, PRICE_ALL, PRICE_ONE } from './prices';
export { PRICE_ALL, PRICE_ONE };

let picked: Set<string>;
try { picked = new Set((JSON.parse(localStorage.getItem('chuvar-order') || '[]') as string[]).filter((x) => x === 'all' || FONTS.some((f) => f.id === x))); } catch { picked = new Set(); }
const watchers: (() => void)[] = [];
export const watch = (fn: () => void) => { watchers.push(fn); fn(); };
export const all = () => picked.has('all');
export const has = (id: string) => all() || picked.has(id);
export const list = () => FONTS.filter((f) => picked.has(f.id));
export const total = () => (all() ? PRICE_ALL : list().length * PRICE_ONE);

/** Returns false when a single font is already part of the full pack. */
export function toggle(id: string) {
  if (id !== 'all' && all()) return false;
  if (id === 'all') picked = new Set(all() ? [] : ['all']); else if (!picked.delete(id)) picked.add(id);
  try { localStorage.setItem('chuvar-order', JSON.stringify([...picked])); } catch { /* private window */ }
  watchers.forEach((fn) => fn()); return true;
}

export function letter() {
  const names = list(), lines = all() ? `- Full pack, all ${FONTS.length} fonts` : names.map((f) => `- Chuvar ${f.name}`).join('\r\n');
  const subject = encodeURIComponent(all() ? 'Order: Chuvar full pack' : `Order: ${names.length} Chuvar font${names.length > 1 ? 's' : ''}`);
  const body = encodeURIComponent(`Hi Rahul,\r\n\r\nI want to buy:\r\n${lines}\r\n\r\nTotal: ₹${total()}\r\n\r\nPlease tell me how to pay.\r\n\r\nMy name: \r\n`);
  // phones open the mail app; computers often have none set up, so they open Gmail in a new tab
  return matchMedia('(hover: hover) and (pointer: fine)').matches ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}&su=${subject}&body=${body}` : `mailto:${EMAIL}?subject=${subject}&body=${body}`;
}
