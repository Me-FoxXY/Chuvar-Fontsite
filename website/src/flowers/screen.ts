/** Something to paint a picture on that is never shown itself. The first kind reaches the graphics card about three times faster. */
export type Sheet = OffscreenCanvas | HTMLCanvasElement;
export const newSheet = (): Sheet => (typeof OffscreenCanvas === 'function' && new OffscreenCanvas(1, 1).getContext('2d') ? new OffscreenCanvas(1, 1) : document.createElement('canvas'));
/** Where the pookkalam lies on a screen of this size: beside the words, or above them on a standing screen. */
export const lie = (w: number, h: number, low = 0) => { const tall = h > w, r = tall ? Math.min(w * .74, h * .42) : Math.min(h * .72, w * .435); return { r, cx: tall ? w * .5 : Math.max(w * .7, w - r * 1.02), cy: h * (tall ? .315 - low : .52) }; };
/** Fine enough to look sharp, coarse enough to stay smooth. */
export const sharp = (w: number, h: number) => Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (w * h)));
/** The picture is as large as the pookkalam on the screen: a larger one only takes longer to send to the graphics card. */
export const side = (r: number, dpr: number) => Math.min(2048, Math.max(700, Math.round(r * dpr * 2.06)));
/** Petals are a little larger on large screens. */
export const petal = (r: number) => Math.min(9, Math.max(4.2, r / 104));
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
