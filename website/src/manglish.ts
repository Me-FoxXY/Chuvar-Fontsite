// Malayalam from English keys, close to the common Mozhi scheme: ONam -> ഓണം, kalyaaNam -> കല്യാണം
const C: Record<string, string> = { kh: 'ഖ', k: 'ക', gh: 'ഘ', g: 'ഗ', ng: 'ങ്ങ', nk: 'ങ്ക', chchh: 'ച്ഛ', cchh: 'ച്ഛ', chch: 'ച്ച', chh: 'ഛ', ch: 'ച', cch: 'ച്ച', jh: 'ഝ', j: 'ജ', nj: 'ഞ', nch: 'ഞ്ച', Th: 'ഠ', T: 'ട', t: 'റ്റ', tt: 'ട്ട', Dh: 'ഢ', D: 'ഡ', N: 'ണ', NT: 'ണ്ട', nt: 'ന്റ', nth: 'ന്ത', mb: 'മ്പ', mp: 'മ്പ',
  thth: 'ത്ത', tth: 'ത്ത', thh: 'ഥ', th: 'ത', ddh: 'ദ്ധ', dh: 'ധ', d: 'ദ', n: 'ന', p: 'പ', ph: 'ഫ', f: 'ഫ', bh: 'ഭ', b: 'ബ', m: 'മ', y: 'യ', r: 'ര', R: 'റ', l: 'ല', L: 'ള', zh: 'ഴ', v: 'വ', w: 'വ', shsh: 'ശ്ശ', sh: 'ശ', S: 'ശ', Sh: 'ഷ', s: 'സ', h: 'ഹ', x: 'ക്ഷ' };
const V: Record<string, [string, string]> = { aa: ['ആ', 'ാ'], A: ['ആ', 'ാ'], a: ['അ', ''], ai: ['ഐ', 'ൈ'], au: ['ഔ', 'ൗ'], ii: ['ഈ', 'ീ'], ee: ['ഈ', 'ീ'], I: ['ഈ', 'ീ'], i: ['ഇ', 'ി'], uu: ['ഊ', 'ൂ'], oo: ['ഊ', 'ൂ'], U: ['ഊ', 'ൂ'], u: ['ഉ', 'ു'], RR: ['ഋ', 'ൃ'], E: ['ഏ', 'േ'], e: ['എ', 'െ'], O: ['ഓ', 'ോ'], o: ['ഒ', 'ൊ'] };
const END: Record<string, string> = { 'ന': 'ൻ', 'ര': 'ർ', 'റ': 'ർ', 'ല': 'ൽ', 'ള': 'ൾ', 'ണ': 'ൺ', 'മ': 'ം' };
const keys = [...Object.keys(C), ...Object.keys(V)].sort((a, b) => b.length - a.length);

export function manglish(text: string): string {
  return text.replace(/[A-Za-z~]+/g, (word) => {
    let out = '', open = '', i = 0;                       // open: the last consonant, still waiting for its vowel
    const close = (next: string) => {                             // no vowel came: chillu at the end or before most consonants, otherwise a join
      if (!open) return;
      const last = open[open.length - 1];
      if (last === 'മ' && (!next || !'മപബനയരല'.includes(next[0]))) out = out.slice(0, -1) + 'ം';
      else if (!next && END[last]) out = out.slice(0, -1) + END[last];
      else if (next && 'രറ'.includes(last) && !'യവരറ'.includes(next[0])) out = out.slice(0, -1) + 'ർ';
      else if (next && 'ലള'.includes(last) && !'യവലളപമ'.includes(next[0])) out = out.slice(0, -1) + END[last];
      else out += '്';
      open = '';
    };
    while (i < word.length) {
      if (word[i] === '~') { if (open) { out += '്'; open = ''; } i++; continue; }
      const k = keys.find((x) => word.startsWith(x, i));
      if (!k) { out += word[i++]; continue; }
      i += k.length;
      if (V[k]) { out += open ? V[k][1] : V[k][0]; open = ''; } else { close(C[k]); out += C[k]; open = C[k]; }
    }
    close('');
    return out;
  });
}
