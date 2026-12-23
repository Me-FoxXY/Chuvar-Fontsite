/* The wall, the floor and the brass lamp. One set of light functions is shared by all of them,
   so shadows, reflections and lamplight always agree. Distances are in metres. */

const common = /* glsl */ `
precision highp float;
uniform float uTime, uNight, uFlame;
uniform vec3 uSunDir, uSunCol, uSky, uLamp;     // uLamp: x and z of the lamp on the floor, and its scale
uniform sampler2D tPlaster, tPalm, tProfile;
uniform float uPalm;                            // how much of the sun the coconut leaves stop

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float flicker(float s) { return .86 + .09 * sin(uTime * 7.3 + s) * sin(uTime * 3.1 + s * 2.) + .08 * vnoise(vec2(uTime * 6. + s * 9., s)); }

// beyond its edges the leaf picture would repeat its last pixels as long straight lines
float within(vec2 u) { vec2 e = smoothstep(vec2(0.), vec2(.07), u) * smoothstep(vec2(0.), vec2(.07), 1. - u); return e.x * e.y; }

// coconut leaves far outside the picture: two layers that sway by different amounts
float leaves(vec3 p) {
  vec2 q = p.xy + uSunDir.xy / max(uSunDir.z, .2) * -p.z * -1.;
  float a = .035 * sin(uTime * .55) + .018 * sin(uTime * 1.27 + 1.), c = cos(a), s = sin(a);
  vec2 u = mat2(c, s, -s, c) * (q - vec2(-3.2, 3.4)) / 5.6 + vec2(0., 1.);
  float near = texture2D(tPalm, u, 2.2).r * within(u);
  a = -.028 * sin(uTime * .43 + 2.); c = cos(a); s = sin(a);
  vec2 v = mat2(c, s, -s, c) * (vec2(-q.x, q.y) - vec2(-4.1, 3.9)) / 7.2 + vec2(0., 1.);
  float far = texture2D(tPalm, v, 3.6).r * within(v);
  return 1. - uPalm * clamp(near * .82 + far * .62, 0., .93);
}

// the lamp is turned on a lathe, so its shadow needs only its radius at each height
float lampShadow(vec3 p) {
  vec2 d = uLamp.xy - p.xz, l = uSunDir.xz; float t = dot(d, l) / dot(l, l);
  if (t < 0.) return 1.;
  float miss = length(d - l * t), h = (p.y + uSunDir.y * t) / uLamp.z;
  float r = texture2D(tProfile, vec2(clamp(h / 1.3, 0., 1.), .5)).r * .3 * uLamp.z * step(h, 1.3);
  float soft = .006 + .018 * t;
  return mix(1., smoothstep(r - soft, r + soft, miss), .92);
}

vec3 light(vec3 p, vec3 n, float shade) {                                  // shade: leaves(p), so a caller that also needs it works it out once
  float sun = max(dot(n, uSunDir), 0.) * shade * lampShadow(p);
  vec3 c = uSunCol * sun + uSky * (.62 + .38 * n.y + .15 * n.z);
  vec3 f = vec3(uLamp.x, 1.0 * uLamp.z, uLamp.y) - p; float d2 = dot(f, f); f /= sqrt(d2);
  float under = smoothstep(-1.5, -.45, -f.y / max(length(f.xz), .05));      // the bowl keeps light off the floor right below
  c += vec3(1., .47, .13) * uFlame * flicker(0.) * (max(dot(n, f), 0.) * .92 + .08) / (.3 + d2 * .8) * mix(.12, 1., under);
  return c;
}

// last coat: the colour of the page, brushed over the whole picture from the bottom up
float pageCoat(vec2 frag, vec2 res, float k) {
  if (k <= 0.) return 0.;
  vec2 s = frag / res; float row = s.x * 7.;
  float reach = mix(-.5, 1.5, k) + (hash(vec2(floor(row), 4.)) - .5) * .34 - .1 * pow(abs(fract(row) - .5) * 2., 5.) + (vnoise(vec2(s.x * 210., s.y * 3.)) - .5) * .13;
  return smoothstep(.012, -.012, s.y - reach);
}

vec3 grade(vec3 c, vec2 frag, vec2 res) {
  vec2 q = frag / res - .5; c *= 1. - dot(q, q) * .62;
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
  return c + (hash(frag + fract(uTime) * 61.) - .5) * .028;
}
`;

export const roomVertex = /* glsl */ `
varying vec3 vRay; uniform mat4 uUnproject; uniform vec3 uEye;
void main() { vec4 p = uUnproject * vec4(position.xy, 1., 1.); vRay = p.xyz / p.w - uEye; gl_Position = vec4(position.xy, 1., 1.); }
`;

export const roomFragment = /* glsl */ `
${common}
varying vec3 vRay;
uniform vec3 uEye, uPage; uniform vec2 uRes;
uniform sampler2D tWord0, tWord1, tWord2, tWord3;
uniform vec3 uCoat[4], uInk[4]; uniform vec4 uPlace[4];     // centre x, y and size of each caption
uniform float uRoll[4], uDraw[4]; uniform float uEnd;

// a wide flat brush covers the wall in level strokes, so its edge is a comb of uneven ends
float covered(vec2 p, float k, float seed) {
  if (k <= 0.) return 0.; if (k >= 1.) return 1.;
  float row = p.y * 5.2 + .25 * sin(p.x * .9 + seed), id = floor(row), y = fract(row);
  float reach = mix(-5.4, 6.2, k) + (hash(vec2(id, seed)) - .5) * 1.5 - .5 * pow(abs(y - .5) * 2., 5.);
  float hair = (vnoise(vec2(p.x * 2.4, p.y * 150.)) - .5) * .55 + (vnoise(vec2(p.x * .8, p.y * 46.)) - .5) * .5;
  return smoothstep(.05, -.05, p.x - reach - hair);
}

// x: paint on the wall, y: how freshly laid, z: streaks left by the bristles
vec3 lettered(sampler2D t, vec4 place, vec2 p, float k, float lod) {
  vec2 u = (p - place.xy) / place.zw + .5;
  if (k <= 0. || u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec3(0.);
  vec3 m = texture2D(t, u, lod).rgb;
  float side = (m.b - .5) * 2.8, w = fwidth(m.r) * .8 + .004 + .035 * lod;
  float ink = smoothstep(.502 - w, .502 + w, m.r + (vnoise(p * 95.) - .5) * .016);
  float streak = vnoise(vec2(side * 9., m.g * 26.)) * .6 + vnoise(vec2(side * 24., m.g * 60.)) * .4;
  float tip = k * 1.03 - m.g, on = smoothstep(0., .006, tip - (streak - .45) * .012 - .006 * side * side);
  vec2 rim = smoothstep(vec2(0.), vec2(.012 * lod + .0001), min(u, 1. - u)); ink *= rim.x * rim.y;
  return vec3(ink * on, exp(-max(tip, 0.) * 26.) * step(k, .999), streak);
}

vec3 paintOn(vec3 base, vec3 ink, vec3 l) { return mix(base, ink * (.84 + .3 * l.z), l.x * (.965 + .035 * l.z)); }

vec3 wall(vec2 p, float lod, vec3 eye) {
  vec2 u = vec2(p.x / 8. + .5, p.y / 4.), e = vec2(1.4 / 2048., 0.);
  vec3 t = texture2D(tPlaster, u, lod).rgb;
  float hx = texture2D(tPlaster, u + e, lod).r - texture2D(tPlaster, u - e, lod).r, hy = texture2D(tPlaster, u + e.yx * 2., lod).r - texture2D(tPlaster, u - e.yx * 2., lod).r;
  vec3 c = uCoat[0], l0 = lettered(tWord0, uPlace[0], p, uDraw[0], lod), l1 = vec3(0.), l2 = vec3(0.), l3 = vec3(0.);
  c = paintOn(c, uInk[0], l0); float wet = l0.y * l0.x, body = l0.x, r;
  if (uRoll[1] > 0.) { r = covered(p, uRoll[1], 3.); vec3 k = mix(uCoat[1], c, .05); l1 = lettered(tWord1, uPlace[1], p, uDraw[1], lod); c = mix(c, paintOn(k, uInk[1], l1), r); body = mix(body, l1.x, r); wet = mix(wet, max(l1.x * l1.y, 1. - uRoll[1]), r); }
  if (uRoll[2] > 0.) { r = covered(p, uRoll[2], 7.); vec3 k = mix(uCoat[2], c, .03); l2 = lettered(tWord2, uPlace[2], p, uDraw[2], lod); c = mix(c, paintOn(k, uInk[2], l2), r); body = mix(body, l2.x, r); wet = mix(wet, max(l2.x * l2.y, 1. - uRoll[2]), r); }
  if (uRoll[3] > 0.) { r = covered(p, uRoll[3], 5.); vec3 k = mix(uCoat[3], c, .012); l3 = lettered(tWord3, uPlace[3], p, uDraw[3], lod); c = mix(c, paintOn(k, uInk[3], l3), r); body = mix(body, l3.x, r); wet = mix(wet, max(l3.x * l3.y, 1. - uRoll[3]), r); }
  // the dark band every veranda wall has at the bottom
  float edge = .36 + .006 * (vnoise(vec2(p.x * 7., 1.)) - .5); float band = smoothstep(edge + .004 + .02 * lod, edge - .004 - .02 * lod, p.y);
  c = mix(c, vec3(.045, .022, .02), band); c = mix(c, vec3(.55, .5, .42), smoothstep(.006, .003, abs(p.y - edge - .035)) * .55 * step(lod, .5));
  float age = smoothstep(.05, .62, t.g); c *= mix(vec3(.60, .52, .43), vec3(1.05), mix(age, 1., .25 + .2 * body)); c *= .95 + .1 * t.b;
  vec3 n = normalize(vec3(-hx * 2.6, -hy * 1.3, .42 + .12 * body));
  vec3 P = vec3(p, 0.); float shade = leaves(P); vec3 col = c * light(P, n, shade);
  vec3 v = normalize(eye - P); float g = mix(18., 70., wet);
  float s = pow(max(dot(n, normalize(v + uSunDir)), 0.), g) * shade; col += uSunCol * s * (.018 + .10 * wet + .02 * body);
  col *= mix(.55, 1., smoothstep(0., .12, p.y)) ;                        // the corner where wall meets floor
  return col;
}

// The floor without what it mirrors. It says where the mirrored ray meets the wall and how strongly it shows, so that main()
// needs wall() only once: browsers copy the whole function for every call, and two copies doubled the wait before the first picture.
vec3 floorAt(vec3 p, vec3 rd, out vec2 at, out float lod, out float gain) {
  vec2 u = p.xz / 3.1; vec3 t = texture2D(tPlaster, u, 0.).rgb;
  vec2 seam = abs(fract(p.xz / vec2(2.6, 2.6) + vec2(.5, .02)) - .5); float line = smoothstep(.0035, .0012, .5 - max(seam.x, seam.y));
  vec3 c = vec3(.20, .030, .020) * (.72 + .5 * t.g) * (1. - .5 * line);
  float calm = 1. / (1. + 1.6 * p.z);                                     // far reflections would break up on an uneven floor
  vec3 n = normalize(vec3((t.r - .5) * .05 * calm, 1., (t.g - .5) * .03 * calm));
  float foot = length(p.xz - uLamp.xy) / uLamp.z; float ao = smoothstep(.14, .5, foot) * smoothstep(-.02, .5, p.z);
  vec3 col = c * light(p, n, leaves(p)) * mix(.35, 1., ao);
  vec3 r = reflect(rd, n); float k = -p.z / min(r.z, -.02); vec3 h = p + r * k;
  float fres = .13 + .87 * pow(1. - max(dot(-rd, n), 0.), 4.);
  at = h.xy; lod = 1.2 + 1.3 * clamp(k, 0., 2.); gain = fres * .9 * exp(-max(k - 2., 0.) * .13) * (1. - .4 * line) * (.75 + .5 * t.g);
  vec3 f = vec3(uLamp.x, 1. * uLamp.z, uLamp.y) - p; float a = max(dot(f, r), 0.); float d = length(f - r * a);
  col += vec3(1., .5, .16) * uFlame * flicker(0.) * exp(-d * 9.) * fres * 1.6;
  return col;
}

void main() {
  vec3 rd = normalize(vRay), col = vec3(0.), eye = uEye; float lod = 0., gain = 1.;
  vec3 p = uEye - rd * (uEye.z / rd.z); vec2 at = p.xy;
  if (rd.z >= 0. || p.y <= 0.) { eye = uEye - rd * (uEye.y / min(rd.y, -.001)); col = floorAt(eye, rd, at, lod, gain); }
  col += gain * (at.y < 5. || lod == 0. ? wall(at, lod, eye) : uSky);
  col = grade(col, gl_FragCoord.xy, uRes);
  col = mix(col, uPage, pageCoat(gl_FragCoord.xy, uRes, uEnd));
  gl_FragColor = vec4(col, 1.);
}
`;

export const brassVertex = /* glsl */ `
varying vec3 vN, vP;
void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }
`;

export const brassFragment = /* glsl */ `
${common}
varying vec3 vN, vP; uniform vec3 uEye; uniform vec2 uRes; uniform float uMirror, uEnd;
// what polished brass sees around it: a bright courtyard on one side, a dark room, the red floor
vec3 around(vec3 r) {
  float court = smoothstep(.55, .97, dot(r, normalize(vec3(uSunDir.x, .28, .75)))), door = smoothstep(.93, .985, dot(r, normalize(vec3(.75, .1, .65))));
  vec3 c = mix(uSky * .30, uSky * 1.5, smoothstep(-.1, .9, r.y));
  c += (uSunCol * .55 + uSky) * court * (.6 + .4 * vnoise(r.xy * 6.)) + uSky * 1.4 * door;
  c = mix(c, vec3(.10, .016, .01) * (uSunCol + uSky), smoothstep(.02, -.25, r.y) * .85);
  c = mix(c, uSky * .5 + uSunCol * .16, smoothstep(.2, .8, -r.z));
  return c;
}
void main() {
  float gone = pageCoat(gl_FragCoord.xy, uRes, uEnd); if (gone > .995) discard;
  vec3 p = vP; if (uMirror > 0.) p.y = -p.y;
  vec3 n = normalize(vN); if (uMirror > 0.) n.y = -n.y;
  vec3 eye = uEye; if (uMirror > 0.) eye.y = -eye.y;
  vec3 v = normalize(eye - p), r = reflect(-v, n); float tarnish = vnoise(p.xy * 38.) * .5 + vnoise(p.zy * 90.) * .5;
  vec3 brass = mix(vec3(.93, .61, .20), vec3(.62, .36, .12), tarnish * .55), c = brass * around(r) * (.75 + .5 * (1. - tarnish));
  c += brass * uSunCol * (max(dot(n, uSunDir), 0.) * .10 + pow(max(dot(r, uSunDir), 0.), 60.) * 1.6) * leaves(p);
  float top = smoothstep(.80, .98, p.y / uLamp.z); vec3 fl = vec3(0., .98 * uLamp.z, 0.) + vec3(uLamp.x, 0., uLamp.y) - p; float d2 = dot(fl, fl);
  c += brass * vec3(1., .55, .2) * uFlame * flicker(1.) * (.008 / (.02 + d2) * mix(.05, 1., top) + .03);
  c *= mix(.35, 1., smoothstep(0., .1, p.y));
  float a = 1. - gone; if (uMirror > 0.) { a *= .42 * exp(-p.y * 1.1); }
  gl_FragColor = vec4(grade(c, gl_FragCoord.xy, uRes), a);
}
`;

export const flameVertex = /* glsl */ `
varying vec2 vU; uniform float uSize, uTall;
void main() { vU = uv; vec4 c = viewMatrix * modelMatrix * vec4(0., 0., 0., 1.); c.xy += (position.xy) * vec2(uSize, uTall); gl_Position = projectionMatrix * c; }
`;
export const flameFragment = /* glsl */ `
${common}
varying vec2 vU; uniform float uSeed, uGlow, uEnd; uniform vec2 uRes;
void main() {
  vec2 q = vU * 2. - 1.; vec3 c; float f = clamp(uFlame, 0., 1.);
  if (uGlow > 0.) { float d = length(q); c = vec3(1., .46, .13) * pow(max(1. - d, 0.), 2.6) * .55 * (.9 + .1 * sin(uTime * 8. + uSeed)); }
  else {
    float y = vU.y; q.x += sin(uTime * 6. + uSeed * 5. + y * 3.) * .12 * y * y; float w = .62 * pow(y + .02, .42) * pow(1. - y, .85) * 1.5;
    float b = smoothstep(w, w * .35, abs(q.x)); c = mix(vec3(1., .36, .05), vec3(1., .86, .5), b * smoothstep(1., .25, y)) * b * 1.35; c += vec3(.1, .2, .6) * b * smoothstep(.22, 0., y);
  }
  gl_FragColor = vec4(c * f * (1. - pageCoat(gl_FragCoord.xy, uRes, uEnd)), 1.);
}
`;
