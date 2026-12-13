import { compile, pointStrokes, STROKE_FRAG, STROKE_VERT } from './painting';

type Colour = [number, number, number];
export interface Coat {
  colours: Colour[];
  /** This many small dabs scattered over the coats instead of one more; after them in the list */
  dabs?: number;
}

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as Colour;
export const coat = (...hex: string[]): Coat => ({ colours: hex.map(rgb) });

const FLIGHT = 0.09;

/**
 * Broad strokes that paint the picture over from its foot up as the page scrolls, coat after coat, and come off as it
 * scrolls back: each frame is drawn from the progress alone.
 */
export function createCover(canvas: HTMLCanvasElement, coats: Coat[]) {
  const gl = canvas.getContext('webgl2', { antialias: false })!;
  const { p, u } = compile(gl, STROKE_VERT, STROKE_FRAG);
  const buffer = gl.createBuffer();
  const solid = coats.filter((c) => !c.dabs).length - 1;
  const last = coats[solid].colours[0];
  let count = 0;

  const resize = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2.2e6 / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const wid = Math.max(30, h * 0.055);
    const len = Math.min(wid * 5, w * 0.4);
    const out: number[] = [];
    const lay = (
      x: number,
      y: number,
      l: number,
      b: number,
      angle: number,
      at: number,
      c: Colour,
      flat = false,
    ) => {
      const light = 1 + (Math.random() - 0.5) * 0.06;
      out.push(x / w, y / h, l, b, angle, at, Math.random(), flat ? 0 : 1);
      out.push(c[0] * light, c[1] * light, c[2] * light, (Math.random() - 0.5) * 0.4);
    };
    coats.forEach(({ colours, dabs }, i) => {
      const from = i * 0.1;
      if (dabs) {
        for (let k = 0; k < dabs; k++) {
          const size = 1.2 + Math.random() ** 3 * 2.6;
          // Once the black has passed there
          const up = Math.random() * 0.7;
          lay(Math.random() * w, (1 - up) * h, size * 1.3, size, k, 0.4 + up * 0.5 + Math.random() * 0.06, colours[0]); // prettier-ignore
        }
        return;
      }
      // The last coat is laid closer: nothing must show through
      const gap = wid * (i === solid ? 0.8 : 1.1);
      const rows = Math.ceil(h / gap) + 2;
      const columns = Math.ceil(w / len) + 2;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) {
          // The brush runs across each row, back and forth, several rows on their way at once
          const back = r % 2;
          const row = (rows - 1 - r) / rows;
          const across = (back ? columns - 1 - c : c) / columns;
          // The same paint lasts a few strokes
          const run = Math.floor((c + r * 3.4) / 2) + i;
          lay(
            (c - 0.5 + (Math.random() - 0.5) * 0.4) * len,
            (r - 0.5 + (Math.random() - 0.5) * 0.4) * gap,
            len * (0.9 + Math.random() * 0.4),
            wid * (0.85 + Math.random() * 0.35),
            (back ? Math.PI : 0) - 0.12 + (Math.random() - 0.5) * 0.14,
            from + row * 0.5 + across * 0.1 + Math.random() * 0.02,
            colours[run % colours.length],
            // No hairs in the last coat: words come on it
            i === solid,
          );
        }
    });
    count = out.length / 12;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(p);
    pointStrokes(gl, 0);
    gl.uniform4f(u('view'), 0, 0, 1, 1);
    gl.uniform2f(u('size'), canvas.width, canvas.height);
    gl.uniform2f(u('picture'), w, h);
    gl.uniform1f(u('flight'), FLIGHT);
    gl.uniform1f(u('sweep'), 1);
    gl.uniform1f(u('grain'), 0.34);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  resize();

  return {
    resize,
    draw(progress: number) {
      // No hole left between the hairs at the end: the last coat's colour fills in underneath
      const full = Math.min(1, Math.max(0, (progress - 0.88) / 0.1));
      gl.clearColor(last[0] * full, last[1] * full, last[2] * full, full);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u('time'), progress);
      if (progress > 0) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
  };
}
