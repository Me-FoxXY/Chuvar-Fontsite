import { WORDS } from './words';

/* Malayalam from the way people text it in English letters. Everything happens in the browser.
   1. Known words are found by sound, so onam, Onam and oonam all give ഓണം.
   2. Any other word is spelled out; where one spelling can mean several letters, the likeliest come first.
   3. Exact spellers can use capitals, close to the Mozhi scheme: kaLLan -> കള്ളൻ, maTi -> മടി. */

/* ---------- exact spelling ---------- */
const C: Record<string, string> = { kh: 'ഖ', k: 'ക', gh: 'ഘ', g: 'ഗ', ng: 'ങ്ങ', nk: 'ങ്ക', chchh: 'ച്ഛ', cchh: 'ച്ഛ', chch: 'ച്ച', chh: 'ഛ', ch: 'ച', cch: 'ച്ച', jh: 'ഝ', j: 'ജ', nj: 'ഞ', nch: 'ഞ്ച', Th: 'ഠ', T: 'ട', t: 'റ്റ', tt: 'ട്ട', Dh: 'ഢ', D: 'ഡ', N: 'ണ', NT: 'ണ്ട', nt: 'ന്റ', nth: 'ന്ത', mb: 'മ്പ', mp: 'മ്പ',
  thth: 'ത്ത', tth: 'ത്ത', thh: 'ഥ', th: 'ത', ddh: 'ദ്ധ', dh: 'ധ', d: 'ദ', n: 'ന', p: 'പ', ph: 'ഫ', f: 'ഫ', bh: 'ഭ', b: 'ബ', m: 'മ', y: 'യ', r: 'ര', R: 'റ', l: 'ല', L: 'ള', zh: 'ഴ', v: 'വ', w: 'വ', shsh: 'ശ്ശ', sh: 'ശ', S: 'ശ', Sh: 'ഷ', s: 'സ', h: 'ഹ', x: 'ക്ഷ' };
const V: Record<string, [string, string]> = { aa: ['ആ', 'ാ'], A: ['ആ', 'ാ'], a: ['അ', ''], ai: ['ഐ', 'ൈ'], au: ['ഔ', 'ൗ'], ii: ['ഈ', 'ീ'], ee: ['ഈ', 'ീ'], I: ['ഈ', 'ീ'], i: ['ഇ', 'ി'], uu: ['ഊ', 'ൂ'], oo: ['ഊ', 'ൂ'], U: ['ഊ', 'ൂ'], u: ['ഉ', 'ു'], RR: ['ഋ', 'ൃ'], E: ['ഏ', 'േ'], e: ['എ', 'െ'], O: ['ഓ', 'ോ'], o: ['ഒ', 'ൊ'] };
const END: Record<string, string> = { 'ന': 'ൻ', 'ര': 'ർ', 'റ': 'ർ', 'ല': 'ൽ', 'ള': 'ൾ', 'ണ': 'ൺ', 'മ': 'ം' };
const keys = [...Object.keys(C), ...Object.keys(V)].sort((a, b) => b.length - a.length);

/** The consonant that ends `out` has no vowel: a chillu at the end or before most consonants, otherwise a join. */
function shut(out: string, next: string): string {
  const last = out[out.length - 1], cut = out.slice(0, -1), alone = out[out.length - 2] !== '്';
  if (last === 'മ' && alone && (!next || !'മപബനയരല'.includes(next[0]))) return cut + 'ം';
  if (!next && END[last] && alone) return cut + END[last];
  if (next && 'രറ'.includes(last) && alone && !'യവരറ'.includes(next[0])) return cut + 'ർ';
  if (next && 'ലള'.includes(last) && alone && !'യവലളപമ'.includes(next[0])) return cut + END[last];
  return out + '്';
}

export function exact(word: string): string {
  let out = '', open = false, i = 0;
  while (i < word.length) {
    const k = keys.find((x) => word.startsWith(x, i));
    if (!k) { out += word[i++]; continue; }
    i += k.length;
    if (V[k]) { out += V[k][open ? 1 : 0]; open = false; } else { if (open) out = shut(out, C[k]); out += C[k]; open = true; }
  }
  return open ? shut(out, '') : out;
}

/* ---------- known words, found by sound ---------- */
const ROMAN: Record<string, string> = { ക: 'k', ഖ: 'kh', ഗ: 'g', ഘ: 'gh', ങ: 'ng', ച: 'ch', ഛ: 'chh', ജ: 'j', ഝ: 'jh', ഞ: 'nj', ട: 't', ഠ: 'th', ഡ: 'd', ഢ: 'dh', ണ: 'n', ത: 'th', ഥ: 'th', ദ: 'd', ധ: 'dh', ന: 'n', പ: 'p', ഫ: 'f', ബ: 'b', ഭ: 'bh', മ: 'm', യ: 'y', ര: 'r', ല: 'l', വ: 'v', ശ: 'sh', ഷ: 'sh', സ: 's', ഹ: 'h', ള: 'l', ഴ: 'zh', റ: 'r', ൻ: 'n', ർ: 'r', ൽ: 'l', ൾ: 'l', ൺ: 'n', 'ം': 'm',
  'ാ': 'a', 'ി': 'i', 'ീ': 'ee', 'ു': 'u', 'ൂ': 'oo', 'ൃ': 'ri', 'െ': 'e', 'േ': 'e', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'o', 'ൗ': 'au', അ: 'a', ആ: 'a', ഇ: 'i', ഈ: 'ee', ഉ: 'u', ഊ: 'oo', ഋ: 'ri', എ: 'e', ഏ: 'e', ഐ: 'ai', ഒ: 'o', ഓ: 'o', ഔ: 'au' };
const PAIRS: [RegExp, string][] = [[/ങ്ങ/g, '1'], [/ഞ്ഞ/g, '2'], [/ഞ്ച/g, '3'], [/ങ്ക/g, '4'], [/റ്റ/g, '5'], [/ന്റ/g, '6'], [/ണ്ട/g, '7'], [/മ്പ/g, '8'], [/ത്ത/g, '9'], [/ച്ച|ച്ഛ/g, '0'], [/ം(?=[കഗ])/g, 'ന്']];
const PAIR = ['ch', 'ng', 'nj', 'nch', 'nk', 'tt', 'nt', 'nd', 'mb', 'th'], isC = (c: string) => /[ക-ഹ0-9]/.test(c ?? '');

/** How most people would text a Malayalam word: കല്യാണം -> kalyanam */
export function roman(ml: string, long = false): string {
  let s = ml, out = ''; for (const [a, b] of PAIRS) s = s.replace(a, b);
  for (let i = 0; i < s.length; i++) {
    const c = s[i], next = s[i + 1];
    if (c === '്') { if (!next) out += 'u'; continue; }
    out += /\d/.test(c) ? PAIR[+c] : c === 'ട' && i && next !== '്' && s[i - 1] !== '്' ? 'd' : (long && 'ാആ'.includes(c) ? 'aa' : ROMAN[c]) ?? c;
    if (isC(c) && (!next || isC(next) || /[ൺ-ൾം]/.test(next))) out += 'a';
  }
  return out;
}
/** The bare sound of a spelling, so that all the ways to write one word meet. */
const sound = (s: string) => s.toLowerCase().replace(/ksh|x/g, 'ks').replace(/ng/g, 'G').replace(/nj|ny|gn/g, 'J').replace(/ph/g, 'f').replace(/chh?|cch/g, 'C').replace(/[kgcq]h?/g, 'k').replace(/zh|z/g, 'Z').replace(/sh/g, 's').replace(/[td]h?/g, 't').replace(/bh?/g, 'p').replace(/ls/g, 'ts').replace(/w/g, 'v').replace(/jh/g, 'j')
  .replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/ou/g, 'au').replace(/ei/g, 'ai').replace(/i(?=a)/g, 'iy').replace(/ey$/, 'e').replace(/([a-zA-Z])\1+/g, '$1').replace(/(?<=[^aeiou])u$/, '');

interface Known { ml: string; say: string; long: string; key: string; at: number }
const known: Known[] = [], byKey = new Map<string, Known[]>(), have = new Set<string>();
const learn = (ml: string, say: string, long: string, at: number, base: boolean) => { const k = { ml, say, long, key: sound(say), at }, l = byKey.get(k.key); if (l) l.push(k); else byKey.set(k.key, [k]); if (base) known.push(k); };
const list = WORDS.trim().split(/\s+/).map((w) => w.split('='));
list.forEach(([ml, more], at) => { have.add(ml); learn(ml, roman(ml), roman(ml, true), at, true); more?.split(',').forEach((say) => learn(ml, say, say, at, true)); });

/* the same words with their usual endings: മലയാളം, മലയാളത്തിൽ, മലയാളത്തിന്റെ */
const ENDS: [RegExp, string[]][] = [
  [/ം$/, ['', 'ത്തിൽ', 'ത്തിന്റെ', 'ത്തോടെ', 'ത്തിന്', 'ത്തിലേക്ക്', 'ങ്ങൾ', 'ങ്ങളുടെ', 'വും', 'മായി', 'മാണ്']], [/ൾ$/, ['ളുടെ', 'ൾക്ക്', 'ളിൽ', 'ളും', 'ളെ', 'ളാണ്']], [/ൻ$/, ['ന്റെ', 'നും', 'നെ', 'ന്']], [/ർ$/, ['രുടെ', 'ർക്ക്', 'രും', 'രിൽ']],
  [/(?=(?<=[ക-ഹിീെേ])$)/, ['യുടെ', 'യിൽ', 'യും', 'യ്ക്ക്', 'ക്ക്', 'യാണ്', 'യിലേക്ക്']], [/്$/, ['ിൽ', 'ിന്റെ', 'ും', 'ിന്', 'ാണ്', 'ിലേക്ക്']],
];
list.forEach(([ml], at) => { for (const [end, more] of ENDS) if (end.test(ml)) { for (const m of more) { const w = ml.replace(end, m); if (!have.has(w) && w.length > 1) { have.add(w); learn(w, roman(w), roman(w, true), at + 2000, false); } } break; } });

function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(r[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = r; }
  return row[b.length];
}

/* ---------- any other word, spelled out ---------- */
type Ways = [string, number][];
const both = (a: Ways, b: Ways) => ({ first: a, later: b }), same = (a: Ways) => ({ first: a, later: a });
const SOUND: Record<string, { first: Ways; later: Ways }> = {
  k: same([['ക', 0]]), kk: same([['ക്ക', 0]]), c: same([['ക', 0]]), ck: same([['ക്ക', 0]]), q: same([['ക', 0]]), kh: same([['ഖ', 0]]), g: same([['ഗ', 0]]), gg: same([['ഗ്ഗ', 0]]), gh: same([['ഘ', 0]]), ng: same([['ങ്ങ', 0], ['ങ്', 1.4]]), nk: same([['ങ്ക', 0]]), ngk: same([['ങ്ക', 0]]),
  ch: both([['ച', 0]], [['ച', .2], ['ച്ച', .3]]), cch: same([['ച്ച', 0]]), chch: same([['ച്ച', 0]]), chh: same([['ച്ഛ', .1], ['ഛ', .5]]), j: same([['ജ', 0]]), jj: same([['ജ്ജ', 0]]), nj: both([['ഞ', 0]], [['ഞ്ഞ', 0], ['ഞ', .5], ['ഞ്ജ', .6], ['ഞ്ച', 1]]), nch: same([['ഞ്ച', 0]]), njj: same([['ഞ്ഞ', 0]]), njnj: same([['ഞ്ഞ', 0]]),
  t: both([['ട', 0], ['ത', .4]], [['ട', .2], ['ട്ട', .7], ['റ്റ', .6], ['ത', .8]]), tt: same([['ട്ട', 0], ['റ്റ', .3], ['ത്ത', 1]]), th: both([['ത', 0]], [['ത', .05], ['ത്ത', .35], ['ഥ', 1.2]]), tth: same([['ത്ത', 0]]), thth: same([['ത്ത', 0]]),
  d: both([['ദ', 0], ['ഡ', .4]], [['ട', .1], ['ദ', .25], ['ഡ', .8]]), dd: same([['ദ്ദ', .2], ['ഡ്ഡ', .4], ['ട്ട', .6]]), dh: same([['ധ', 0], ['ദ', .5]]), ddh: same([['ദ്ധ', 0]]),
  n: both([['ന', 0]], [['ന', 0], ['ണ', .4]]), nn: same([['ന്ന', 0], ['ണ്ണ', .4]]), nd: same([['ണ്ട', 0], ['ന്ദ', .35]]), nt: same([['ന്റ', 0], ['ണ്ട', .5]]), nth: same([['ന്ത', 0]]), ndh: same([['ന്ധ', 0], ['ന്ത', .5]]),
  p: same([['പ', 0]]), pp: same([['പ്പ', 0]]), ph: same([['ഫ', 0]]), f: same([['ഫ', 0]]), ff: same([['ഫ്ഫ', 0]]), b: same([['ബ', 0]]), bb: same([['ബ്ബ', 0]]), bh: same([['ഭ', 0]]), m: same([['മ', 0]]), mm: same([['മ്മ', 0]]), mp: same([['മ്പ', 0]]), mb: same([['മ്പ', 0], ['മ്ബ', 1.2]]),
  ts: same([['ത്സ', 0]]), y: same([['യ', 0]]), yy: same([['യ്യ', 0]]), r: both([['ര', 0], ['റ', .5]], [['ര', 0], ['റ', .3]]), rr: same([['റ്റ', .2], ['റ', .4]]), l: both([['ല', 0]], [['ല', 0], ['ള', .3]]), ll: same([['ല്ല', 0], ['ള്ള', .1]]), v: same([['വ', 0]]), w: same([['വ', 0]]), vv: same([['വ്വ', 0]]), zh: same([['ഴ', 0]]), z: same([['സ', 0], ['ഴ', .4]]),
  sh: same([['ഷ', .1], ['ശ', .1]]), ssh: same([['ശ്ശ', 0]]), s: same([['സ', 0], ['ശ', 1]]), ss: same([['സ്സ', 0]]), h: same([['ഹ', 0]]), x: same([['ക്ഷ', 0], ['ക്സ', .3]]), ksh: same([['ക്ഷ', 0]]),
};
const VOWEL: Record<string, { first: Ways; later: Ways; last: Ways }> = {
  a: { first: [['a', 0], ['aa', .4]], later: [['a', 0], ['aa', .3]], last: [['a', 0], ['aa', .8]] }, aa: { first: [['aa', 0]], later: [['aa', 0]], last: [['aa', 0]] },
  i: { first: [['i', 0], ['ii', .9]], later: [['i', 0], ['ii', .7]], last: [['i', 0], ['ii', 1]] }, ii: { first: [['ii', 0]], later: [['ii', 0]], last: [['ii', 0]] }, ee: { first: [['ii', 0], ['E', .6]], later: [['ii', 0], ['E', .9]], last: [['ii', 0], ['E', .5]] },
  u: { first: [['u', 0], ['uu', .9]], later: [['u', 0], ['uu', .6]], last: [['', 0], ['u', .3]] }, uu: { first: [['uu', 0]], later: [['uu', 0]], last: [['uu', 0]] }, oo: { first: [['uu', 0], ['O', .4]], later: [['uu', 0], ['O', .6]], last: [['uu', 0], ['O', .8]] },
  e: { first: [['e', 0], ['E', .4]], later: [['e', .1], ['E', .15]], last: [['E', .1], ['e', .2]] }, ae: { first: [['E', 0]], later: [['E', 0]], last: [['E', 0]] }, o: { first: [['O', .1], ['o', .2]], later: [['O', .15], ['o', .15]], last: [['O', 0], ['o', 1]] },
  ai: { first: [['ai', 0]], later: [['ai', 0]], last: [['ai', 0]] }, ei: { first: [['ai', 0]], later: [['ai', 0]], last: [['ai', 0]] }, au: { first: [['au', 0]], later: [['au', 0]], last: [['au', 0]] }, ou: { first: [['au', 0]], later: [['au', 0]], last: [['au', 0]] },
};
const parts = [...Object.keys(SOUND), ...Object.keys(VOWEL)].sort((a, b) => b.length - a.length);

/* which letters usually follow each other, learned from the word list */
const after = new Map<string, number>(), seen = new Map<string, number>(), plus = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
new Set(known.map((k) => k.ml)).forEach((w) => { const t = `^^${w}$`; for (let i = 2; i < t.length; i++) { plus(after, t.slice(i - 2, i + 1)); plus(seen, t.slice(i - 2, i)); plus(after, t.slice(i - 1, i + 1)); plus(seen, t[i - 1]); } });
const odd = (w: string) => { const t = `^^${w}$`; let sum = 0; for (let i = 2; i < t.length; i++) { const two = ((after.get(t.slice(i - 1, i + 1)) ?? 0) + .3) / ((seen.get(t[i - 1]) ?? 0) + 20), three = (after.get(t.slice(i - 2, i + 1)) ?? 0) / ((seen.get(t.slice(i - 2, i)) ?? 0) + 2); sum -= Math.log(.5 * two + .5 * three); } return sum; };

export function spell(word: string, many = 4): string[] {
  const w = word.toLowerCase(); let ways: { out: string; open: boolean; cost: number }[] = [{ out: '', open: false, cost: 0 }], i = 0;
  while (i < w.length) {
    const k = parts.find((x) => w.startsWith(x, i)); if (!k) { ways.forEach((s) => { s.out += w[i]; s.open = false; }); i++; continue; }
    const start = i === 0; i += k.length; const end = i >= w.length, next: typeof ways = [];
    for (const s of ways) {
      if (VOWEL[k]) {
        const v = VOWEL[k][start || !s.open ? 'first' : end ? 'last' : 'later'];
        for (const [q, c] of v) {
          if (!q) { if (s.open) next.push({ out: s.out + '്', open: false, cost: s.cost + c }); continue; }      // veedu -> വീട്
          const glide = !s.open && s.out ? (/[ൈിീെേ]$/.test(s.out) || /[ക-ഹാ]$/.test(s.out) ? 'യ' : 'വ') : '';       // two vowels in a row
          next.push({ out: s.out + (glide ? glide + V[q][1] : V[q][s.open ? 1 : 0]), open: false, cost: s.cost + c });
        }
      } else for (const [q, c] of SOUND[k][start ? 'first' : 'later']) next.push({ out: (s.open ? shut(s.out, q) : s.out) + q, open: !q.endsWith('്'), cost: s.cost + c });
    }
    ways = next.length > 160 ? next.sort((a, b) => a.cost - b.cost).slice(0, 160) : next;
  }
  const done = ways.map((s) => { const out = s.open ? shut(s.out, '') : s.out; return { out, cost: s.cost + .3 * odd(out) }; }).sort((a, b) => a.cost - b.cost);
  return [...new Set(done.map((d) => d.out))].slice(0, many);
}

/** Malayalam words for one word in English letters, the best first. */
export function suggest(word: string, many = 5): string[] {
  const say = word.toLowerCase(), key = sound(say), hits: [string, number][] = [], n = key.length;
  for (const k of byKey.get(key) ?? []) { const far = Math.min(apart(say, k.say), apart(say, k.long)); hits.push([k.ml, far * .25 + k.at * 1e-4 - (far ? 0 : 1)]); }
  for (const k of known) {
    if (k.key === key) continue;
    if (n > 2 && k.key.startsWith(key)) hits.push([k.ml, 10 + (k.key.length - n) * .3 + k.at * 1e-3]);
    else if (n > 4 && Math.abs(k.key.length - n) < 2 && k.key[0] === key[0] && apart(key, k.key) === 1) hits.push([k.ml, 5 + apart(say, k.say) * .25]);
  }
  hits.sort((a, b) => a[1] - b[1]);
  const sure = hits.filter((h) => h[1] < 5).map((h) => h[0]), close = hits.filter((h) => h[1] >= 5 && h[1] < 10).map((h) => h[0]), longer = hits.filter((h) => h[1] >= 10).map((h) => h[0]), free = spell(word, many);
  const careful = /[A-Z]/.test(word.slice(1)) && /[a-z]/.test(word) ? [exact(word)] : [];
  return [...new Set([...careful, ...sure, ...(sure.length ? longer.slice(0, 3) : [free[0], ...close.slice(0, 2), ...longer.slice(0, 2)]), ...free.slice(0, sure.length ? 2 : many)])].slice(0, many);
}
