/* The few lines of WebGL that the rooftop needs: one triangle over the whole screen, and a program that colours it. */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Fine enough to look sharp, coarse enough to stay smooth. */
export const sharp = (w: number, h: number) => Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.6e6 / (w * h)));

export interface Kit { g: WebGLRenderingContext; u(name: string, ...v: number[]): void; pick(name: string, unit: number): void; tex(unit: number): WebGLTexture; half: number; fill(): void }
/** Null when the browser cannot draw this; the page then shows a still picture. */
export function kit(canvas: HTMLCanvasElement, fragment: string): Kit | null {
  const g = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) return null;
  const hf = g.getExtension('OES_texture_half_float'), high = g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT); if (!hf || !g.getExtension('OES_texture_half_float_linear') || !high?.precision) return null;
  const p = g.createProgram()!; for (const [type, src] of [[g.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0, 1); }'], [g.FRAGMENT_SHADER, fragment]] as const) { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const at = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
  const seen = new Map<string, WebGLUniformLocation | null>(), where = (n: string) => { if (!seen.has(n)) seen.set(n, g.getUniformLocation(p, n)); return seen.get(n)!; };
  return {
    g, half: hf.HALF_FLOAT_OES, pick: (n, unit) => g.uniform1i(where(n), unit), fill: () => { g.viewport(0, 0, canvas.width, canvas.height); g.drawArrays(g.TRIANGLES, 0, 3); },
    u(n, ...v) { const l = where(n); if (v.length === 1) g.uniform1f(l, v[0]); else if (v.length === 2) g.uniform2f(l, v[0], v[1]); else g.uniform3f(l, v[0], v[1], v[2]); },
    tex(unit) { const t = g.createTexture()!; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); smooth(g); return t; },
  };
}
export function smooth(g: WebGLRenderingContext) { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); }
/** After a canvas has been asked for WebGL it cannot be drawn on in the plain way, so a fresh one takes its place. */
export function plain(old: HTMLCanvasElement) { const c = old.cloneNode() as HTMLCanvasElement; old.replaceWith(c); return { canvas: c, pen: c.getContext('2d')! }; }
/** A number in half precision, which every phone can smooth. */
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
export const half = (v: number) => { f32[0] = v; const b = u32[0], e = ((b >> 23) & 255) - 112; return e <= 0 ? (b >> 16) & 0x8000 : ((b >> 16) & 0x8000) | (e << 10) | ((b >> 13) & 1023); };
