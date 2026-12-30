/* Runs in the background, so that measuring the letters never holds up scrolling. */
import { edges } from './edges';

export interface Job { font: string; url: string; text: string; W: number; H: number }
const here = self as unknown as { fonts: FontFaceSet; postMessage(m: unknown, move?: Transferable[]): void; onmessage: (e: MessageEvent<Job>) => void };
here.onmessage = async ({ data: j }) => {
  try { const face = new FontFace(`cv-${j.font}`, `url(${j.url})`); here.fonts.add(face); await face.load(); const out = edges(j.text, j.font, j.W, j.H); here.postMessage(out, [out.buffer]); } catch { here.postMessage(null); }
};
