/* Torn paper in one shader. Three posters lie on each other:
   the top one keeps its left part, which curls away; then the strip of the one below is ripped off, and the third looks out under it. */
const VERT = 'attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x * .5 + .5, .5 - a.y * .5); gl_Position = vec4(a, 0., 1.); }';
const FRAG = `precision highp float; varying vec2 v;
uniform sampler2D t0, t1, t2; uniform vec2 size; uniform float pull, rip, tall; uniform vec2 seed;
#define PI 3.14159265
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
/* x runs across the tear and y along it, whichever way the poster stands */
float A; float px;
float edge(float y, float s) { return A * .7 + sin(y * 4.6 + s) * .024 + sin(y * 10.7 + s * 2.3) * .015 + (noise(y * 13. + s * 7.) - .5) * .05 + (noise(y * 47. + s * 3.) - .5) * .017 + (noise(y * 170. + s) - .5) * .006 + (noise(y * 480.) - .5) * .0025; }
float core(float y, float s) { return .0035 + .013 * noise(y * 21. + s * 5.) * noise(y * 6. + s) + .004 * noise(y * 130. + s); }
vec2 uv(vec2 p) { return tall > .5 ? vec2(p.y, p.x / A) : vec2(p.x / A, p.y); }
float fibre(vec2 p) { return .93 + .07 * fract(sin(dot(floor(p * 420.), vec2(12.9, 78.2))) * 43758.5); }
float inside(vec2 p) { return step(-.002, p.x) * step(p.x, A + .002) * step(-.002, p.y) * step(p.y, 1.002); }
/* printed side of a sheet, with the white core of the paper along the tear; side is 1 for the left part and -1 for the strip */
vec3 print(sampler2D t, vec2 p, float s, float open) { vec3 c = texture2D(t, uv(p)).rgb; if (open <= 0.) return c; float d = edge(p.y, s) - p.x, w = core(p.y, s) * open; return mix(vec3(.985, .965, .91) * fibre(p), c, smoothstep(w - px, w + px, d)); }
vec3 back(sampler2D t, vec2 p) { vec3 c = texture2D(t, uv(p)).rgb; return mix(vec3(.93, .9, .83) * fibre(p * .7), c, .07); }
/* lays a sheet that rolls up along the line dot(p, d) = c over what is there */
void sheet(inout vec3 col, sampler2D t, vec2 p, vec2 d, float c, float R, float sd, float side, float open) {
  float s = dot(p, d) - c; vec2 q; float on, lift = smoothstep(.0, .06, R);
  /* shadow on what lies below */
  if (s > 0.) { q = p + d * (R * PI * .5 - R); float near = exp(-max(s - R, 0.) * 9.) * inside(clamp(p, vec2(0.), vec2(A, 1.))); float reach = smoothstep(-.12, .05, side * (edge(p.y, sd) + (R * 1.2) - p.x) + .04); col *= 1. - .5 * near * lift * reach; }
  else { float e = side * (p.x - edge(p.y, sd)); if (side > 0.) col *= 1. - .5 * exp(-max(e, 0.) * 20.) * open * step(0., e) - .22 * exp(-max(side * (p.x - .008 - edge(p.y - .012, sd)), 0.) * 70.) * open * step(0., e); }
  /* the side that faces us */
  if (s < R) {
    float a = s > 0. ? asin(s / R) : 0.; q = p + d * (s > 0. ? R * a - s : 0.);
    on = smoothstep(-px, px, side * (edge(q.y, sd) - q.x)) * inside(q);
    if (on > 0.) { vec3 f = side > 0. ? print(t, q, sd, open) : texture2D(t, uv(q)).rgb; f *= 1. - .55 * smoothstep(.25, 1.5, a) + .10 * sin(a * 2.) * lift;
      if (s <= 0.) { vec2 b = p + d * (PI * R - 2. * s); float over = side * (b.x - edge(b.y, sd)); f *= 1. - .42 * exp(-max(over, 0.) * 11.) * lift * smoothstep(R * 5. + .5, 0., -s); }
      col = mix(col, f, on); }
    /* its back, rolled over */
    float phi = s > 0. ? PI - asin(s / R) : PI; q = p + d * (s > 0. ? R * phi - s : PI * R - 2. * s);
    on = smoothstep(-px, px, side * (edge(q.y, sd) - q.x)) * inside(q);
    if (on > 0.) { vec3 b = back(t, q); float n = -cos(phi); b *= mix(.62, 1.04, smoothstep(0., .8, n)) - .13 * exp(-max(-s, 0.) * 7.) * step(s, 0.); b *= .94 + .06 * smoothstep(0., .03, side * (edge(q.y, sd) - q.x)); col = mix(col, b, on); }
  }
}
void main() {
  A = tall > .5 ? size.y / size.x : size.x / size.y; px = 1. / min(size.x, size.y); vec2 p = tall > .5 ? vec2(v.y * A, v.x) : vec2(v.x * A, v.y);
  vec3 col = texture2D(t2, uv(p)).rgb;
  vec2 d1 = -vec2(cos(.62), sin(.62)); float R1 = .11 * smoothstep(0., .12, rip), top = -d1.x * (A * .64) * -1., low = -(A * -d1.x - d1.y * 1.) - R1 - .12, c1 = mix(top, low, rip), s1 = dot(p, d1) - c1, open1 = rip >= 1. ? 1. : smoothstep(0., .02, s1) * step(.001, rip);
  { float e = p.x - edge(p.y, seed.y); if (e > 0. && open1 > 0.) col *= 1. - open1 * (.5 * exp(-e * 20.) + .22 * exp(-max(p.x - .008 - edge(p.y - .012, seed.y), 0.) * 70.)); else col = print(t1, p, seed.y, open1); }
  if (rip < 1.) sheet(col, t1, p, d1, c1, max(R1, .0005), seed.y, -1., 1.);
  if (pull < 1.) { float th = mix(.1, .2, pull); vec2 d0 = vec2(cos(th), -sin(th)); float R0 = .13 * smoothstep(0., .22, pull) + .0005; float c0 = mix(A * .7 + .07, -sin(th) - R0 - .06, pull); sheet(col, t0, p, d0, c0, R0, seed.x, 1., 1.); }
  gl_FragColor = vec4(col, 1.);
}`;

export class Tear {
  private g: WebGLRenderingContext; private at: Record<string, WebGLUniformLocation | null> = {}; private slots = new Map<number, WebGLTexture>(); private free: WebGLTexture[] = [];
  constructor(private canvas: HTMLCanvasElement) {
    const g = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('no webgl'); this.g = g; this.build();
  }
  private build() {
    const g = this.g, prog = g.createProgram()!; for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s) ?? 'shader'); g.attachShader(prog, s); }
    g.linkProgram(prog); g.useProgram(prog); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const a = g.getAttribLocation(prog, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    for (const u of ['t0', 't1', 't2', 'size', 'pull', 'rip', 'tall', 'seed']) this.at[u] = g.getUniformLocation(prog, u); this.slots.clear(); this.free = [];
  }
  /** After the graphics card was taken away and given back. */
  again() { this.build(); }
  has(n: number) { return this.slots.has(n); }
  /** Puts a painted poster on the graphics card. */
  put(n: number, from: HTMLCanvasElement) {
    const g = this.g; let t = this.slots.get(n); if (!t) { t = this.free.pop() ?? g.createTexture()!; this.slots.set(n, t); }
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, from);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  }
  keep(want: number[]) { for (const [n, t] of this.slots) if (!want.includes(n)) { this.slots.delete(n); this.free.push(t); } }
  forget() { for (const t of this.slots.values()) this.free.push(t); this.slots.clear(); }
  /** n: the poster on top. pull: how far it has been pulled away. rip: how far the strip of the next one is torn off. */
  draw(n: number, pull: number, rip: number) {
    const g = this.g, w = this.canvas.width, h = this.canvas.height, first = this.slots.values().next().value; if (!first) return; g.viewport(0, 0, w, h);
    [n, n + 1, n + 2].forEach((k, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, this.slots.get(k) ?? this.slots.get(n + 1) ?? first); g.uniform1i(this.at['t' + i], i); });
    const seed = (k: number) => { const s = Math.sin(k * 91.7) * 1000; return 1 + (s - Math.floor(s)) * 40; };
    g.uniform2f(this.at.size, w, h); g.uniform1f(this.at.tall, h > w ? 1 : 0); g.uniform1f(this.at.pull, pull); g.uniform1f(this.at.rip, rip); g.uniform2f(this.at.seed, seed(n), seed(n + 1)); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
