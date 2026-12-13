// The brush strokes of a picture, read from the file scene/bake-strokes.ts made, in the order they are laid.

/** Floats per stroke: x y len wid · angle birth seed flags · r g b bend */
export const STRIDE = 12;

export interface Plan {
  /** When a stroke is laid, 0 to 1, from its place (uv) and its brush (0 to 1, biggest first) */
  order: (u: number, v: number, brush: number) => number;
}

export function readStrokes(buffer: ArrayBuffer, { order }: Plan, time: number) {
  const file = new DataView(buffer);
  const brushes = file.getUint32(0, true);
  let at = 4 + brushes * 8;
  const n = (buffer.byteLength - at) / 10;
  const all = new Float32Array(n * STRIDE);
  const births = new Float32Array(n);
  let i = 0;
  for (let b = 0; b < brushes; b++) {
    const R = file.getFloat32(4 + b * 8, true);
    for (let k = file.getUint32(8 + b * 8, true); k > 0; k--, i++, at += 10) {
      const u = file.getUint16(at, true) / 65535;
      const v = file.getUint16(at + 2, true) / 65535;
      const byte = (j: number) => file.getUint8(at + 4 + j);
      births[i] = Math.min(1, Math.max(0, order(u, v, b / (brushes - 1)))) * time;
      const o = i * STRIDE;
      all.set([u, v, (byte(1) / 24) * R, R * (0.85 + 0.3 * Math.random())], o);
      all.set([(byte(0) / 256) * Math.PI, births[i], Math.random(), byte(5)], o + 4);
      all.set([byte(2) / 255, byte(3) / 255, byte(4) / 255, (Math.random() - 0.5) * 0.5], o + 8);
    }
  }
  const index = new Uint32Array(n).map((_, j) => j).sort((p, q) => births[p] - births[q] || p - q);
  const strokes = new Float32Array(all.length);
  index.forEach((j, to) => strokes.set(all.subarray(j * STRIDE, (j + 1) * STRIDE), to * STRIDE));
  return { strokes, births: births.sort(), count: n };
}
