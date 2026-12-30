import { clamp, ease, kit, mix, plain, sharp, smooth, type Kit } from './gl';
import { fill, fontOf } from './edges';
import { outline } from './trace';
import { font, load } from '../lettering';

const part = (v: number, a: number, b: number) => clamp((v - a) / (b - a)), W = 1024, H = 512, FLOOR = -.17;
/** Red: far hills. Green: nearer hills. Blue: a few lamps. */
function land() {
  const w = 4096, h = 512, o = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = o.getContext('2d')!; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  const put = (blur: number, col: string, draw: (q: CanvasRenderingContext2D) => void) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), q = c.getContext('2d')!; q.fillStyle = q.strokeStyle = col; q.lineCap = 'round'; draw(q); g.filter = `blur(${blur}px)`; g.drawImage(c, 0, 0); g.filter = 'none'; };
  const ridge = (base: number, big: number, a: number, b: number) => (q: CanvasRenderingContext2D) => { q.beginPath(); q.moveTo(0, h); for (let x = 0; x <= w; x += 4) q.lineTo(x, h - base - big * (.5 + .3 * Math.sin(x * .0017 + a) + .2 * Math.sin(x * .0043 + b)) - 3 * Math.sin(x * .019 + a) - 2 * Math.sin(x * .047 + b) - 1.2 * Math.sin(x * .13)); q.lineTo(w, h); q.fill(); };
  put(2.4, '#f00', ridge(40, 88, 2.6, .4)); put(1.4, '#0f0', ridge(26, 34, .3, 2.2));
  put(1.6, '#00f', (q) => { for (let i = 0; i < 60; i++) { q.globalAlpha = .35 + .65 * r(); q.beginPath(); q.arc(r() * w, h - 19 - r() * r() * 22, 1.6 + r() * 1.6, 0, 7); q.fill(); } }); return o;
}
/* The word stands on a wet terrace. Rays are followed from the eye: sky, hills, floor and its reflection, frame, letters. */
const SHADER = `precision highp float; uniform sampler2D tWord, tLand; uniform vec2 uRes, uShift; uniform vec3 uEye; uniform float uLow, uYaw, uZoom, uDusk, uNight, uLit, uT, uDim, uSun; const float D = .06, B = -.17, PX = 0.002539; const vec2 BOX = vec2(1.30, 0.650); const vec3 WARM = vec3(1., .82, .56);
float h1(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); } float fbm(vec2 p) { return ns(p) * .5 + ns(p * 2.03 + 7.) * .27 + ns(p * 4.1 + 3.) * .15 + ns(p * 8.3) * .08; }
float sd(vec2 p) { vec2 q = p - vec2(0., BOX.y - .152), c = clamp(q, -BOX + .004, BOX - .004); return texture2D(tWord, c / BOX * .5 + .5).r * PX + length(q - c); }
float on(float x) { return smoothstep(0., 1., uLit * 2.1 - (x + 1.) * .55); }
float DISC = 1.;
vec3 sky(vec3 d) { float y = max(d.y, 0.), h = pow(clamp(y * 1.75, 0., 1.), .62); vec3 a = mix(vec3(1., .72, .45), mix(vec3(.72, .62, .6), vec3(.3, .45, .56), h), smoothstep(0., .55, h)), b = mix(vec3(.93, .38, .2), mix(vec3(.4, .24, .33), vec3(.07, .13, .24), h), smoothstep(0., .5, h)), c = mix(vec3(.15, .185, .225), vec3(.014, .032, .062), smoothstep(0., .85, h)); vec3 s = mix(mix(a, b, uDusk), c, uNight);
  vec2 q = d.xy / max(-d.z, .15); float cl = fbm(vec2(q.x * 1.5 + uT * .004, q.y * 9.)) ; cl = smoothstep(.48, .82, cl) * smoothstep(.02, .16, q.y) * smoothstep(.95, .3, q.y); s = mix(s, mix(mix(vec3(1., .8, .6), vec3(.95, .42, .28), uDusk), vec3(.05, .06, .09), uNight), cl * .42);
  vec2 e = q - vec2(.3, uSun); float r = length(e); s += (vec3(1., .62, .3) * exp(-r * 3.4) * .55 + vec3(1., .8, .5) * exp(-r * 13.) * .5) * (1. - uNight); s = mix(s, vec3(1.25, 1.02, .74), DISC * smoothstep(.062, .0595, r) * (1. - smoothstep(.0, .9, uNight)));
  vec2 g = q * 46.; float k = h1(floor(g)); s += step(.988, k) * smoothstep(.09, .0, length(fract(g) - .5)) * uNight * smoothstep(.1, .5, q.y) * (.35 + .3 * sin(uT * .8 + k * 900.)); return s; }
vec3 world(vec3 d) { vec3 c = sky(d); DISC = 0.; vec2 q = d.xy / max(-d.z, .15); vec2 u = vec2(q.x / 4.4 + .5, (q.y + .012) / .4); if (u.y > 0. && u.y < 1.) { vec3 t = texture2D(tLand, u).rgb; vec3 hz = sky(vec3(d.x, .02, d.z)); c = mix(c, mix(hz * vec3(.74, .7, .76), vec3(.038, .055, .08), uNight * .8), t.r); c = mix(c, mix(hz * vec3(.5, .43, .5), vec3(.022, .031, .047), uNight), t.g); c += WARM * t.b * smoothstep(.35, 1., uNight) * .8; } if (q.y < 0.) c = mix(sky(vec3(d.x, .02, d.z)) * vec3(.5, .43, .5), vec3(.022, .031, .047), uNight); return c; }
vec3 face(vec2 p, float s) { float l = on(p.x); vec3 amb = mix(mix(vec3(.2, .145, .125), vec3(.115, .075, .085), uDusk), vec3(.03, .034, .05), uNight); float in_ = smoothstep(-.002, -.0085, s); vec3 lit = mix(vec3(.86, .6, .34), vec3(1.14, 1.04, .86), in_); return mix(amb * (.85 + .3 * smoothstep(0., .8, p.y)), lit, l); }
float halo(vec2 p, float s) { s = max(s, 0.); return (exp(-s * 34.) * .1 + exp(-s * 7.) * .115 + exp(-s * 2.1) * .06) * on(p.x); }
void main() { vec2 s = (gl_FragCoord.xy * 2. - uRes) / min(uRes.x, uRes.y) + uShift; float pix = 2.2 / (min(uRes.x, uRes.y) * uZoom); vec3 f = vec3(sin(uYaw), 0., -cos(uYaw)), r = vec3(cos(uYaw), 0., sin(uYaw)), d = normalize(f * uZoom + r * s.x + vec3(0, s.y, 0)); vec3 c = world(d);
  if (d.y < 0.) { float t = (B - uEye.y) / d.y; vec3 p = uEye + d * t; float edge = smoothstep(-2.6, -2.6 + t * pix * 3., p.z); if (edge > 0.) {
    float rough = .35 + .65 * smoothstep(.35, .7, fbm(p.xz * vec2(1.1, 1.7) + 4.)); vec2 w = vec2(ns(p.xz * vec2(9., 5.) + uT * .14) - .5, ns(p.xz * vec2(5., 11.) - uT * .11) - .5) * .011 * rough; vec3 R = normalize(vec3(d.x + w.x, -d.y + abs(w.y) * .7, d.z)); float fr = mix(.42, .95, pow(1. - max(-d.y, 0.), 6.)); DISC = 0.; vec3 m = world(R); { float x = R.x / max(-R.z, .15) - .3; m += vec3(1., .58, .28) * exp(-x * x * 160.) * smoothstep(-.1, .1, uSun) * (1. - uNight) * (.25 + .5 * ns(p.xz * vec2(3., 16.) + uT * .2)) * .7; }
    if (p.z > 0.) { float k = -p.z / R.z; vec2 q = (p + R * k).xy; float b = .003 + k * .02 * rough, e = sd(q), post = 0.; vec2 g = (p + R * (-(p.z + D + .05) / R.z)).xy; if (abs(g.x) < 1.03 && g.y < .56) post = smoothstep(.0065 + b, .003, abs(fract(g.x / .46 + .5) - .5) * .46) * .55 / (1. + b * 60.); m = mix(m, vec3(.03, .03, .035), post); m = mix(m, face(q, e), smoothstep(b, -b, e)); m += WARM * halo(q, e) * 1.1; }
    vec3 st = mix(mix(vec3(.3, .21, .17), vec3(.12, .07, .075), uDusk), vec3(.012, .015, .022), uNight); float j = min(abs(fract(p.x * .62 + .5) - .5), abs(fract(p.z * .62) - .5)); st *= .8 + .2 * smoothstep(0., .01, j); float pool = exp(-abs(p.z) * 1.7) * smoothstep(1.7, .2, abs(p.x)); st += WARM * uLit * uLit * .1 * pool; c = mix(c, mix(st, m, fr * (1. - .32 * rough)), edge); } }
  /* slender frame */ { float t = (-D - .05 - uEye.z) / d.z; vec3 p = uEye + d * t; float a = t * pix; if (p.y > B && p.y < .5645 && abs(p.x) < 1.06) { float l = smoothstep(.0055 + a, .0055 - a, abs(fract(p.x / .46 + .5) - .5) * .46); l = max(l, smoothstep(.0045 + a, .0045 - a, min(abs(p.y - .2), abs(p.y - .56))) * smoothstep(.945, .94, abs(p.x))); c = mix(c, mix(mix(vec3(.17, .115, .1), vec3(.07, .045, .055), uDusk), vec3(.02, .022, .03), uNight) + WARM * .1 * on(p.x) * exp(-max(sd(p.xy), 0.) * 9.), l); } }
  /* letters: walk along the ray by the distance to the edge */
  float t0 = -uEye.z / d.z, t1 = (-D - uEye.z) / d.z, t = t0, near = 1e3, fl = length(d.xy), e = 0.; vec2 p0 = (uEye + d * t0).xy; float s0 = sd(p0); for (int i = 0; i < 28; i++) { e = sd((uEye + d * t).xy); near = min(near, e / (t * pix)); if (e < .0004 || t > t1) break; t += max(e, .0006) / max(fl, .02); if (t > t1) { t = t1; near = min(near, sd((uEye + d * t1).xy) / (t1 * pix)); break; } }
  vec3 q = uEye + d * t; vec2 N = vec2(sd(q.xy + vec2(.013, 0)) - sd(q.xy - vec2(.013, 0)), sd(q.xy + vec2(0, .013)) - sd(q.xy - vec2(0, .013))); N = normalize(N + 1e-5); vec3 rim = mix(vec3(1.05, .66, .36), vec3(.9, .34, .18), uDusk) * (1. - uNight); vec3 side = vec3(.1, .078, .072) * mix(1., .28, uNight) + rim * pow(max(dot(N, normalize(vec2(-.5, .55))), 0.), 1.3) * .42 + WARM * on(q.x) * .3 * (.5 + .5 * smoothstep(-D, 0., q.z)); c = mix(c, side, smoothstep(1., 0., near));
  c = mix(c, face(p0, s0), smoothstep(.6, -.6, s0 / (t0 * pix))); c += WARM * halo(p0, s0) * smoothstep(-.002, .004, s0);
  vec2 v = gl_FragCoord.xy / uRes; c *= 1. - uDim * smoothstep(uLow, .08, v.y) * .86; c *= mix(.8, 1., smoothstep(1., .8, v.y)); c = c / (1. + max(max(c.r, max(c.g, c.b)) - .8, 0.) * .55); c += (h1(gl_FragCoord.xy + fract(uT) * 61.) - .5) * .014; gl_FragColor = vec4(c, 1); }`;

/** The name on a roof: dark against the sunset, then lit from within. `p` goes from 0 to 1 while the page scrolls. */
export class Rooftop {
  private k: Kit | null; private field: Uint16Array<ArrayBuffer> | null = null; private hills: HTMLCanvasElement | null = null; private word!: WebGLTexture; private land!: WebGLTexture; private w = 0; private h = 0; private now = -1; private dpr = 1;
  /** How much of the screen the words at the bottom take; the floor is darker there. */
  low = 0;
  constructor(public canvas: HTMLCanvasElement, private text: string, private id: string) { this.k = kit(canvas, SHADER); }
  get moving() { return !!this.k; }
  async prepare() { if (!this.k) { await load(font(this.id)); return; } this.hills = land(); this.field = await outline(this.text, this.id, W, H); this.send(); }
  /** Also after the graphics card has lost everything. */
  rebuild() { this.k = kit(this.canvas, SHADER); this.send(); }
  private send() {
    const k = this.k; if (!k || !this.field || !this.hills) return; const g = k.g; this.word = k.tex(0); g.pixelStorei(g.UNPACK_ALIGNMENT, 2); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, W, H, 0, g.LUMINANCE, k.half, this.field);
    this.land = k.tex(1); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, this.hills); smooth(g); k.pick('tWord', 0); k.pick('tLand', 1);
  }
  size(w: number, h: number, dpr = sharp(w, h)) { this.w = w; this.h = h; this.dpr = dpr; this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); if (!this.k) this.still(); }
  coarser() { if (this.dpr > .75) this.size(this.w, this.h, Math.max(.7, this.dpr * .8)); }
  /** Returns how far the picture has come; it follows the scroll softly. */
  draw(t: number, p: number, side = 0, up = 0) {
    const q = this.now = this.now < 0 || Math.abs(p - this.now) > .5 ? p : this.now + (p - this.now) * .1, k = this.k; if (!k || !this.field) return q;
    const g = k.g, tall = this.h > this.w, a = ease(clamp(q / .92)), turn = mix(-.52, .13, a) - side * .035, far = mix(2.45, 3.2, a);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.word); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.land);
    k.u('uRes', this.canvas.width, this.canvas.height); k.u('uZoom', tall ? 2.62 : 3.05); k.u('uShift', 0, tall ? mix(-.05, mix(-.26, -.55, part(this.h / this.w, 1.2, 1.7)), a) : mix(.27, .12, a)); k.u('uEye', mix(-.22, 0, a) + Math.sin(turn) * far, FLOOR + .2 - up * .02, Math.cos(turn) * far); k.u('uYaw', -turn);
    k.u('uDusk', ease(part(q, .06, .42))); k.u('uNight', ease(part(q, .3, .72))); k.u('uSun', mix(.17, -.09, part(q, 0, .5))); k.u('uLit', part(q, .5, .84)); k.u('uLow', tall ? Math.max(.5, this.low + .2) : .34); k.u('uDim', part(q, .78, .92)); k.u('uT', t % 3600); k.fill(); return q;
  }
  /** One still picture of the night, for browsers that cannot draw the scene. */
  private still() {
    const { canvas, pen: g } = plain(this.canvas); this.canvas = canvas; const w = canvas.width, h = canvas.height, tall = h > w, sky = g.createLinearGradient(0, 0, 0, h), line = h * (tall ? .4 : .6); sky.addColorStop(0, '#070b14'); sky.addColorStop(.45, '#1b2430'); sky.addColorStop(.6, '#10161f'); sky.addColorStop(1, '#030406'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const box = { x: w * (tall ? .08 : .25), y: line - h * (tall ? .22 : .45), w: w * (tall ? .84 : .5), h: h * (tall ? .22 : .42) }, l = fill(this.text, this.id, box); g.font = fontOf(this.id, l.size); g.fillStyle = '#ffe9c4'; g.shadowColor = '#ffc47a'; g.shadowBlur = w * .02; g.fillText(this.text, l.x, l.y); g.shadowBlur = 0; g.save(); g.translate(0, line * 2 + h * .03); g.scale(1, -1); g.globalAlpha = .14; g.fillText(this.text, l.x, l.y); g.restore();
  }
}
