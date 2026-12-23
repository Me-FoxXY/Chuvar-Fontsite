import {
  AdditiveBlending, CatmullRomCurve3, ClampToEdgeWrapping, Color, DataTexture, BackSide, Group, LatheGeometry, LinearFilter, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, ImageBitmapLoader,
  PlaneGeometry, RedFormat, MirroredRepeatWrapping, RepeatWrapping, Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderer, FrontSide, Matrix4,
} from 'three';
import { brassFragment, brassVertex, flameFragment, flameVertex, roomFragment, roomVertex } from './shaders';

/** What the page drives from scroll: coats of paint, brush strokes, the hour of the day and the camera. */
export interface WallState {
  roll: number[]; draw: number[];
  hour: number;          // 0 golden evening, 1 morning, 2 afternoon, 3 night
  end: number; near: number; pan: number;
}

// width / height of each caption picture, as printed by font/scene.py
const WORDS: [string, number, number][] = [['chuvar', 2.2378, 3.5], ['vishu', 2.1585, 3.35], ['onam', 3.0476, 4.1], ['deepavali', 2.9907, 4.45]];
const COATS = ['#efeadb', '#e58704', '#064a33', '#1a2f86'], INKS = ['#15348f', '#a3150f', '#f6f0dc', '#ffb521'];
const HOURS = [
  { sun: [-.62, .42, .52], col: [3.5, 2.35, 1.35], sky: [.34, .40, .52], palm: 1, flame: 0 },
  { sun: [-.38, .62, .66], col: [2.9, 2.55, 2.0], sky: [.46, .54, .64], palm: .9, flame: 0 },
  { sun: [.60, .40, .55], col: [3.6, 2.5, 1.5], sky: [.36, .42, .52], palm: 1, flame: .1 },
  { sun: [.45, .62, .6], col: [.10, .15, .30], sky: [.085, .11, .22], palm: .8, flame: 3.6 },
];
// half the outline of a nilavilakku, radius and height in metres
const LAMP: [number, number][] = [[0, .0], [.2, .0], [.215, .012], [.205, .03], [.15, .05], [.085, .075], [.05, .11], [.038, .15], [.056, .168], [.058, .19], [.036, .21], [.027, .26], [.026, .36], [.046, .39], [.064, .43], [.05, .475], [.028, .505], [.025, .64],
  [.044, .665], [.048, .685], [.03, .71], [.034, .745], [.09, .785], [.17, .822], [.205, .85], [.21, .866], [.2, .87], [.165, .85], [.06, .842], [.042, .87], [.028, .905], [.024, .95], [.05, .985], [.055, 1.01], [.034, 1.04], [.018, 1.07], [.032, 1.1], [.02, 1.14], [.007, 1.2], [0, 1.24]];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export class Wall {
  readonly state: WallState = { roll: [1, 0, 0, 0], draw: [0, 0, 0, 0], hour: 0, end: 0, near: 1, pan: 0 };
  readonly ready: Promise<unknown>;
  private later: (() => Promise<Texture>)[] = [];
  private renderer: WebGLRenderer; private scene = new Scene(); private front = new Scene(); private camera = new PerspectiveCamera(34, 1, .1, 60);
  private u: Record<string, { value: any }>; private lamp = new Group(); private tall = false;
  private pointer = new Vector2(); private eased = new Vector2(); private raf = 0; private running = false; private began = performance.now();
  private ratio: number; private slow = 0; private count = 0; private quiet = false; private last = 0;

  constructor(canvas: HTMLCanvasElement, page: string) {
    const phone = Math.min(innerWidth, innerHeight) < 700;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); this.renderer.autoClear = false;
    this.ratio = Math.min(devicePixelRatio, phone ? 1.6 : 1.6);
    // decoded away from the main thread, already upside down as WebGL wants it
    const loader = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), waits: Promise<unknown>[] = [];
    const tex = (name: string, repeat = false, later = false) => {
      const t = new Texture(), get = async () => { t.image = await loader.loadAsync(`${import.meta.env.BASE_URL}scene/${name}`); t.needsUpdate = true; return t; };
      t.flipY = false; if (later) this.later.push(get); else waits.push(get());
      t.wrapS = repeat ? RepeatWrapping : ClampToEdgeWrapping; t.wrapT = repeat ? MirroredRepeatWrapping : ClampToEdgeWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; return { value: t };
    };
    const curve = new CatmullRomCurve3(LAMP.map(([r, y]) => new Vector3(r, y, 0)), false, 'centripetal'), outline = curve.getPoints(300).map((p) => new Vector2(Math.max(0, p.x), p.y));
    const prof = new Uint8Array(256); outline.forEach((p) => { const i = Math.min(255, Math.max(0, Math.round(p.y / 1.3 * 255))); prof[i] = Math.max(prof[i], p.x / .3 * 255); });
    for (let i = 1; i < 240; i++) if (!prof[i]) prof[i] = prof[i - 1];
    const profile = new DataTexture(prof, 256, 1, RedFormat); profile.minFilter = profile.magFilter = LinearFilter; profile.needsUpdate = true;
    const rgb = (hex: string) => { const c = new Color(hex); return new Vector3(c.r, c.g, c.b); };
    const flat = new Color().setStyle(page, ''); // as shown on screen, because the last coat skips the light
    this.u = {
      uTime: { value: 0 }, uNight: { value: 0 }, uFlame: { value: 0 }, uSunDir: { value: new Vector3() }, uSunCol: { value: new Vector3() }, uSky: { value: new Vector3() }, uPalm: { value: 1 }, uLamp: { value: new Vector3(2.35, .95, 1.12) },
      tPlaster: tex('plaster.webp', true), tPalm: tex('palm.webp'), tProfile: { value: profile }, tWord0: tex('word-chuvar.webp'), tWord1: tex('word-vishu.webp', false, true), tWord2: tex('word-onam.webp', false, true), tWord3: tex('word-deepavali.webp', false, true),
      uCoat: { value: COATS.map(rgb) }, uInk: { value: INKS.map(rgb) }, uPlace: { value: WORDS.map(([, a, w]) => new Vector4(-.15, 1.74, w, w / a)) }, uRoll: { value: [1, 0, 0, 0] }, uDraw: { value: [0, 0, 0, 0] },
      uEnd: { value: 0 }, uPage: { value: new Vector3(flat.r, flat.g, flat.b) }, uEye: { value: new Vector3() }, uRes: { value: new Vector2() }, uUnproject: { value: new Matrix4() },
    };
    this.ready = Promise.all(waits);
    const room = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: roomVertex, fragmentShader: roomFragment, uniforms: this.u, depthTest: false, depthWrite: false })); room.frustumCulled = false; this.scene.add(room);
    const shape = new LatheGeometry(outline, 72), brass = (mirror: number) => new ShaderMaterial({ vertexShader: brassVertex, fragmentShader: brassFragment, uniforms: { ...this.u, uMirror: { value: mirror } }, transparent: true, side: mirror ? BackSide : FrontSide }); // half covered by the last coat, the lamp needs its edge blended
    const real = new Mesh(shape, brass(0)), image = new Mesh(shape, brass(1)); image.scale.y = -1; real.frustumCulled = image.frustumCulled = false; this.lamp.add(image, real); image.renderOrder = 1; real.renderOrder = 2;
    const card = new PlaneGeometry(1, 1), flame = (x: number, y: number, z: number, w: number, h: number, glow: number, seed: number) => {
      const m = new Mesh(card, new ShaderMaterial({ vertexShader: flameVertex, fragmentShader: flameFragment, transparent: true, depthWrite: false, depthTest: !glow, blending: AdditiveBlending, uniforms: { ...this.u, uSeed: { value: seed }, uGlow: { value: glow }, uSize: { value: w }, uTall: { value: h } } }));
      m.position.set(x, y, z); m.frustumCulled = false; m.renderOrder = glow ? 4 : 3; this.lamp.add(m);
    };
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .32; flame(Math.sin(a) * .2, .955, Math.cos(a) * .195, .105, .2, 0, i * 1.7); }
    flame(0, 1.0, 0, 2.5, 2.5, 1, 0); this.front.add(this.lamp);
    addEventListener('resize', this.resize); addEventListener('pointermove', (e) => this.pointer.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true });
    this.quiet = true; this.resize(); this.quiet = false;
  }

  /** The graphics driver compiles in the background, so the page stays responsive meanwhile. */
  compile() { return Promise.all([this.renderer.compileAsync(this.scene, this.camera), this.renderer.compileAsync(this.front, this.camera)]); }
  /** The three captions painted while scrolling: fetched after the first picture, and sent to the graphics card one at a time. */
  async rest() { for (const get of this.later.splice(0)) try { this.renderer.initTexture(await get()); } catch { /* that caption stays unpainted */ } }
  warm() { this.frame(performance.now()); performance.mark('drawn'); }
  play() { if (this.running) return; this.running = true; this.last = 0; const loop = (t: number) => { this.frame(t); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop); }
  pause() { this.running = false; cancelAnimationFrame(this.raf); }

  private resize = () => {
    const w = this.renderer.domElement.clientWidth || innerWidth, h = this.renderer.domElement.clientHeight || innerHeight;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.u.uRes.value.set(Math.floor(w * this.ratio), Math.floor(h * this.ratio));
    const a = w / h; this.camera.aspect = a; this.tall = a < .9;
    // the lamp keeps its place on the screen, so the waiting picture (scene/blank) lines up with it
    this.u.uLamp.value.set(this.tall ? .98 : a < 1.6 ? .34 * (8 - 1.12 * a) : Math.min(2.35, 1.32 * a), this.tall ? .8 : .95, this.tall ? 1 : 1.12);
    this.lamp.position.set(this.u.uLamp.value.x, 0, this.u.uLamp.value.y); this.lamp.scale.setScalar(this.u.uLamp.value.z);
    if (!this.running && !this.quiet) this.frame(performance.now());
  };

  /* Slow graphics card: draw fewer pixels rather than fewer frames. */
  private adapt(now: number) {
    const dt = this.last ? now - this.last : 16; this.last = now; if (dt > 120) return;
    this.count++; if (dt > 22) this.slow++;
    if (this.count >= 40) { if (this.slow > 22 && this.ratio > .7) { this.ratio = Math.max(.7, this.ratio - .25); this.resize(); } this.count = this.slow = 0; }
  }

  private frame(now: number) {
    if (this.running) this.adapt(now);
    const s = this.state, u = this.u, i = Math.min(2, Math.floor(s.hour)), k = s.hour - i, a = HOURS[i], b = HOURS[i + 1]; this.eased.lerp(this.pointer, .05);
    const v = (p: number[], q: number[], out: Vector3) => out.set(mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k));
    u.uTime.value = (now - this.began) / 1000; v(a.sun, b.sun, u.uSunDir.value).normalize(); v(a.col, b.col, u.uSunCol.value); v(a.sky, b.sky, u.uSky.value);
    u.uPalm.value = mix(a.palm, b.palm, k); u.uFlame.value = mix(a.flame, b.flame, k * k); u.uNight.value = Math.max(0, s.hour - 2); u.uEnd.value = s.end; u.uRoll.value = s.roll; u.uDraw.value = s.draw;
    const c = this.camera, x = this.eased.x, y = this.eased.y;
    if (this.tall) {                                  // fit the widest caption to a narrow screen
      c.fov = 44; const half = Math.tan(c.fov * Math.PI / 360) * c.aspect, z = Math.min(12.5, 2.3 / half) * mix(1, .86, s.near); c.position.set(s.pan * .5 + x * .3, 1.5, z); c.lookAt(s.pan * .3 - .12, .55, 0);
    } else {
      const wide = Math.min(1, c.aspect / 1.6); c.fov = 42; c.position.set(s.pan + x * .7, mix(.92, 1.3, s.near) - y * .25, 5 / wide * mix(1, .72, s.near)); c.lookAt(s.pan * .55 + x * .15, mix(1.06, 1.45, s.near), 0);
    }
    c.updateProjectionMatrix(); c.updateMatrixWorld(); u.uEye.value.copy(c.position); u.uUnproject.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse);
    this.renderer.clear(); this.renderer.render(this.scene, c); this.renderer.render(this.front, c);
  }
}
