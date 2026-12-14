// The brush strokes of a picture, read from the file scene/bake-strokes.ts made, in the order they are laid.

/** Floats per stroke: x y len wid · angle birth seed flags · r g b bend */
export const STRIDE = 12;

export interface Plan {
  /** When a stroke is laid, 0 to 1, from its place (uv) and its brush (0 to 1, biggest first) */
  order: (u: number, v: number, brush: number) => number;
}

// They are laid by the sixteen-thousandth of the time the painting takes: sorting them by it, in one go, spares a
// hundred thousand comparisons, a stall as the page scrolled
const SLOTS = 1 << 14;

export function readStrokes(buffer: ArrayBuffer, { order }: Plan, time: number) {
  const file = new DataView(buffer);
  const brushes = file.getUint32(0, true);
  const head = 4 + brushes * 8;
  const count = (buffer.byteLength - head) / 10;
  const slots = new Uint16Array(count);
  // Where each slot's strokes start, once summed
  const starts = new Uint32Array(SLOTS + 1);
  const each = (visit: (i: number, at: number, brush: number, radius: number) => void) => {
    for (let b = 0, i = 0, at = head; b < brushes; b++) {
      const radius = file.getFloat32(4 + b * 8, true);
      for (let k = file.getUint32(8 + b * 8, true); k > 0; k--, i++, at += 10)
        visit(i, at, b, radius);
    }
  };
  each((i, at, b) => {
    const u = file.getUint16(at, true) / 65535;
    const v = file.getUint16(at + 2, true) / 65535;
    const birth = Math.min(1, Math.max(0, order(u, v, b / (brushes - 1))));
    slots[i] = birth * (SLOTS - 1);
    starts[slots[i] + 1]++;
  });
  for (let s = 0; s < SLOTS; s++) starts[s + 1] += starts[s];
  const strokes = new Float32Array(count * STRIDE);
  const births = new Float32Array(count);
  each((i, at, _, radius) => {
    const to = starts[slots[i]]++;
    const birth = (births[to] = (slots[i] / (SLOTS - 1)) * time);
    let o = to * STRIDE;
    strokes[o++] = file.getUint16(at, true) / 65535;
    strokes[o++] = file.getUint16(at + 2, true) / 65535;
    strokes[o++] = (file.getUint8(at + 5) / 24) * radius;
    strokes[o++] = radius * (0.85 + 0.3 * Math.random());
    strokes[o++] = (file.getUint8(at + 4) / 256) * Math.PI;
    strokes[o++] = birth;
    strokes[o++] = Math.random();
    strokes[o++] = file.getUint8(at + 9);
    strokes[o++] = file.getUint8(at + 6) / 255;
    strokes[o++] = file.getUint8(at + 7) / 255;
    strokes[o++] = file.getUint8(at + 8) / 255;
    strokes[o] = (Math.random() - 0.5) * 0.5;
  });
  return { strokes, births, count };
}
