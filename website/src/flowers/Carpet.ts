import type { Sheet } from './screen';

/* A carpet of flower petals on a red floor, drawn on the graphics card.
   Each pattern is a picture; every petal takes the colour the picture has at its place, and no petal lies where the picture is empty.
   The carpet goes from picture `a` to picture `b` petal by petal, while loose petals fall on it or are blown away. */
const COMMON = `precision highp float;
uniform vec2 uC; uniform float uR, uD, uTilt, uCell, uGo, uWind; uniform vec4 uMapA, uMapB;
const float BAND = .1, SPREAD = .3;
float front(vec2 c) { return uWind > .5 ? clamp((c.x * .8 - c.y * .25 + 1.5) / 3., 0., 1.) : min(length(c), 1.); }
float late(vec2 c, float r) { return uGo * (1. + BAND + SPREAD) - front(c) - r * SPREAD; }`;
const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `${COMMON}
uniform vec2 uSize; uniform float uDpr, uTop; uniform vec2 uFine; uniform vec3 uSpin; uniform sampler2D uA, uB; uniform vec4 uHand;
vec4 h4(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h4(i).x, h4(i + vec2(1, 0)).x, f.x), mix(h4(i + vec2(0, 1)).x, h4(i + 1.).x, f.x), f.y); }
vec4 pic(sampler2D t, vec4 m, vec2 p) { vec2 u = p * m.xy + m.zw; return u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. ? vec4(0) : texture2D(t, u); }
void main() {
  vec2 s = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uDpr - uC; float cf = cos(uTilt), sf = sin(uTilt), y = -s.y, q = uD * cf - y * sf;
  if (q < uD * .02) { gl_FragColor = vec4(.16, .035, .025, 1); return; }
  float t = uD * cf / q; vec2 w = vec2(s.x * t, -(y * t * cf + uD * (t - 1.) * sf)) / uR;
  /* the floor: red oxide, polished by feet */
  vec2 f = w * uR / 260.; float n = noise(f * 1.3) * .55 + noise(f * 4.1) * .3 + noise(f * 23.) * .15, fine = noise(w * uR * .9);
  vec3 floorC = mix(vec3(.37, .072, .05), vec3(.5, .125, .078), n) * (.95 + .1 * fine); vec2 tile = abs(fract(w * uR / 520. + vec2(.18, .32)) - .5) * 520.;
  floorC *= 1. - .38 * smoothstep(2.2, .6, min(tile.x, tile.y)); floorC += vec3(.09, .045, .03) * smoothstep(.55, .9, noise(f * .8 + 3.));
  /* a hand over the petals pushes them aside */
  vec2 d = w - uHand.xy; vec2 v = w - uHand.zw * exp(-dot(d, d) * 26.);
  float r = length(v), a = r > .8365 ? uSpin.z : r > .694 ? uSpin.y : r > .5375 ? uSpin.x : 0.; float ca = cos(a), sa = sin(a); vec2 g = vec2(ca * v.x + sa * v.y, -sa * v.x + ca * v.y);
  vec2 k = g / uCell, base = floor(k); float top = -1., edge = 1., rnd = 0., go = 0.; vec2 at = g, loc = vec2(0); float px = 1. / (uCell * uR * uDpr);
  for (int l = 0; l < 2; l++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = floor(k + float(l) * .5) + vec2(float(i), float(j)); vec4 h = h4(c + float(l) * 71.7); vec2 m = c + .5 - float(l) * .5 + (h.xy - .5) * .85;
    float x = clamp(late(m * uCell, h.w) / BAND, 0., 1.), big = abs(2. * x - 1.) * (.82 + .4 * h.z); if (big < .05) continue;
    float an = h.w * 6.283; vec2 e = k - m; e = vec2(cos(an) * e.x + sin(an) * e.y, -sin(an) * e.x + cos(an) * e.y) / big; float o = length(vec2(e.x * 1.02, e.y * (1.75 + .5 * e.x)));
    float z = fract(h.z * 7.3) + float(l) * .35 - o * .35 + 1.; if (o < 1. && z > top) { top = z; edge = o; rnd = h.x; at = m * uCell; loc = e; go = x; }
  }
  vec2 see = mix(at, g, uWind < .5 && r > .5375 ? .8 : go > .5 ? uFine.y : uFine.x); vec4 col = go > .5 ? pic(uB, uMapB, see) : pic(uA, uMapA, see); vec3 C = col.rgb / max(col.a, .01);
  vec4 under = uGo > .999 ? pic(uB, uMapB, g) : uGo < .001 ? pic(uA, uMapA, g) : go > .5 ? pic(uB, uMapB, at) : pic(uA, uMapA, at);
  float shade = go > .5 ? pic(uB, uMapB, g - vec2(.008, .012)).a : pic(uA, uMapA, g - vec2(.008, .012)).a; floorC *= 1. - .5 * shade;
  vec3 c = mix(floorC, under.rgb / max(under.a, .01) * .42, step(.5, under.a) * step(top, 0.));
  if (top > 0. && col.a > .5) {
    float lit = mix(.8, 1.16, rnd) * (.8 + .16 * (top - .65)) * (1. - .32 * smoothstep(.45, 1., edge)) * (1. - .16 * smoothstep(.16, .0, abs(loc.y))) * (1.06 + .2 * loc.x);
    c = C * lit + vec3(.05, .035, .01) * smoothstep(.5, 0., length(loc - vec2(.4, .1)));
  }
  c *= 1. + .1 * smoothstep(1.4, 0., length(w - vec2(.3, -.7))); vec2 sc = gl_FragCoord.xy / uSize;
  c *= mix(1., .2 + .8 * smoothstep(1., 0., (sc.y - 1.) * uSize.y / uDpr / 150. + 1.), uTop);
  gl_FragColor = vec4(c, 1);
}`;
/* loose petals */
const LOOSE_V = `${COMMON}
attribute vec2 aAt, aCorner; attribute vec4 aRnd; uniform vec2 uView; uniform float uShadow, uPetal; uniform sampler2D uA, uB; varying vec2 vE; varying vec4 vCol; varying float vLit;
void main() {
  float x = late(aAt, aRnd.x), t = uWind > .5 ? (x - BAND * .3) / (.55 + .35 * aRnd.y) : (x + .55) / (.55 + BAND * .6); vec2 u = aAt * (uWind > .5 ? uMapA.xy : uMapB.xy) + (uWind > .5 ? uMapA.zw : uMapB.zw);
  vCol = uWind > .5 ? texture2D(uA, u) : texture2D(uB, u); vCol.rgb /= max(vCol.a, .01); vE = aCorner; vLit = 1.;
  if (t <= 0. || t >= 1. || vCol.a < .5) { gl_Position = vec4(9); return; }
  vec2 p = aAt; float z, turn = aRnd.z * 6.283, tip = 6.283 * aRnd.w;
  if (uWind > .5) { float g = t * t; p += vec2(3.1 * g + .25 * t, -.7 * g * (aRnd.y - .25)) + .13 * t * vec2(sin(t * 9. + tip), cos(t * 7. + tip)); z = (.12 + .75 * aRnd.w) * sin(min(t * 1.8, 1.571)); turn += t * 9. * (aRnd.y - .5); tip += t * 14.; }
  else { float g = 1. - t; z = 1.5 * g * (.6 + .4 * aRnd.w); p += .22 * g * vec2(sin(t * 6. + tip), cos(t * 5. + tip)) + vec2(-.5, -.15) * g * g; turn += g * 5.; tip = g * (6. + 8. * aRnd.y); }
  float flip = cos(tip); vLit = .78 + .34 * abs(flip); vec2 c = aCorner * uPetal * (1. + .8 * aRnd.y) * vec2(1., .55 * max(abs(flip), .22)); c = vec2(cos(turn) * c.x - sin(turn) * c.y, sin(turn) * c.x + cos(turn) * c.y) * (1. + uShadow * z * .8);
  if (uShadow > .5) { p += z * vec2(.16, .22); vCol = vec4(0, 0, 0, .3 / (1. + 5. * z)); z = 0.; } else vCol.a = 1.;
  vec2 q = p * uR + c; float cf = cos(uTilt), sf = sin(uTilt), Z = z * uR, Y = -q.y; vec3 e = vec3(q.x, Y * cf + Z * sf, -Y * sf + Z * cf); float k = uD / max(uD - e.z, 1.); vec2 s = uC + vec2(e.x, -e.y) * k;
  gl_Position = vec4(s.x / uView.x * 2. - 1., 1. - s.y / uView.y * 2., 0., 1.);
}`;
const LOOSE_F = `precision highp float; varying vec2 vE; varying vec4 vCol; varying float vLit; uniform float uShadow;
void main() { float o = length(vec2(vE.x, vE.y * (1. + .28 * vE.x))); float a = uShadow > .5 ? smoothstep(1., .2, o) : smoothstep(1., .86, o); if (a <= 0.) discard; float l = vLit * (1. - .25 * smoothstep(.5, 1., o)) * (1. - .14 * smoothstep(.14, 0., abs(vE.y))) * (1. + .14 * vE.x); gl_FragColor = vec4(vCol.rgb * l, 1.) * a * vCol.a; }`;

/** The picture as it is now, ready for the graphics card. */
export const freeze = async (pic: Sheet) => ('transferToImageBitmap' in pic ? pic.transferToImageBitmap() : createImageBitmap(pic));

export type Map4 = [number, number, number, number];
export interface View { cx: number; cy: number; r: number; tilt: number; spin: [number, number, number]; go: number; wind: boolean; loose: boolean; hand: [number, number, number, number]; top: number; petal: number }
const COUNT = 2600;

/** A carpet on this canvas, or a fresh plain canvas where the graphics card cannot draw one. */
export function spread(canvas: HTMLCanvasElement): [Carpet | null, HTMLCanvasElement] {
  try { return [new Carpet(canvas), canvas]; } catch (e) { if (import.meta.env.DEV) console.warn(e); const plain = canvas.cloneNode() as HTMLCanvasElement; canvas.replaceWith(plain); return [null, plain]; }
}

export class Carpet {
  private gl: WebGLRenderingContext; private main!: WebGLProgram; private loose: WebGLProgram | null = null; private quad!: WebGLBuffer; private bits!: WebGLBuffer; private at = new Map<string, WebGLUniformLocation | null>();
  private pics: { tex: WebGLTexture; map: Map4; fine: number; asked: number }[] = []; private a = 0; dpr = 1;
  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl'); this.gl = gl; this.build();
  }
  private program(v: string, f: string) {
    const gl = this.gl, p = gl.createProgram()!; for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader'); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'program'); return p;
  }
  /** Also after the graphics card was lost: every picture has to be put again. */
  build() {
    const gl = this.gl; this.at.clear(); this.pics = []; this.main = this.program(VERT, FRAG);
    this.loose = gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) > 1 ? this.program(LOOSE_V, LOOSE_F) : null;
    this.quad = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, d = new Float32Array(COUNT * 6 * 8); let o = 0;
    for (let i = 0; i < COUNT; i++) { const r = Math.sqrt(rnd()), t = rnd() * 6.2832, one = [r * Math.cos(t), r * Math.sin(t)], four = [rnd(), rnd(), rnd(), rnd()]; for (const c of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { d.set([...one, ...c, ...four], o); o += 8; } }
    this.bits = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.bits); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (let i = 0; i < 2; i++) { const tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); this.pics.push({ tex, map: [.5, .5, .5, .5], fine: .46, asked: 0 }); }
  }
  size(w: number, h: number, dpr: number) { this.dpr = dpr; this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); }
  /** The picture now lying (0) or the one that comes (1). `fine` says how closely the petals follow the edges of the letters, 0 to 1. */
  async put(which: 0 | 1, pic: Sheet | ImageBitmap, map: Map4, fine = .46) {
    const gl = this.gl, p = this.pics[(this.a + which) % 2], n = ++p.asked, ready = pic instanceof ImageBitmap ? pic : await freeze(pic); if (n !== p.asked) return ready.close();      // the page keeps moving while the picture is made ready
    p.map = map; p.fine = fine; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ready); ready.close();
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  /** What came is now what lies. */
  swap() { this.a = 1 - this.a; }
  draw(v: View) {
    const gl = this.gl; if (gl.isContextLost()) return; const w = this.canvas.width / this.dpr, h = this.canvas.height / this.dpr;
    const use = (p: WebGLProgram, id: string) => {
      gl.useProgram(p); const u = (n: string) => { const k = id + n; if (!this.at.has(k)) this.at.set(k, gl.getUniformLocation(p, n)); return this.at.get(k)!; };
      const [a, b] = [this.pics[this.a], this.pics[1 - this.a]]; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.uniform1i(u('uA'), 0); gl.uniform1i(u('uB'), 1); gl.activeTexture(gl.TEXTURE0);
      gl.uniform4fv(u('uMapA'), a.map); gl.uniform4fv(u('uMapB'), b.map); gl.uniform2f(u('uC'), v.cx, v.cy); gl.uniform1f(u('uR'), v.r); gl.uniform1f(u('uD'), Math.max(w, h) * 1.9); gl.uniform1f(u('uTilt'), v.tilt); gl.uniform1f(u('uCell'), v.petal / v.r); gl.uniform1f(u('uGo'), v.go); gl.uniform1f(u('uWind'), +v.wind); return u;
    };
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.BLEND); let u = use(this.main, 'm');
    gl.uniform2f(u('uSize'), this.canvas.width, this.canvas.height); gl.uniform1f(u('uDpr'), this.dpr); gl.uniform3fv(u('uSpin'), v.spin); gl.uniform4fv(u('uHand'), v.hand); gl.uniform1f(u('uTop'), v.top); gl.uniform2f(u('uFine'), this.pics[this.a].fine, this.pics[1 - this.a].fine);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); const p = gl.getAttribLocation(this.main, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(p);
    if (!v.loose || !this.loose || v.go >= (v.wind ? 1.65 : 1)) return;
    u = use(this.loose, 'l'); gl.uniform2f(u('uView'), w, h); gl.uniform1f(u('uPetal'), v.petal * 1.15); gl.bindBuffer(gl.ARRAY_BUFFER, this.bits); const L = [['aAt', 2, 0], ['aCorner', 2, 8], ['aRnd', 4, 16]] as const, ids = L.map(([n, k, o]) => { const i = gl.getAttribLocation(this.loose!, n); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 32, o); return i; });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const s of [1, 0]) { gl.uniform1f(u('uShadow'), s); gl.drawArrays(gl.TRIANGLES, 0, COUNT * 6); } ids.forEach((i) => gl.disableVertexAttribArray(i));
  }
}
