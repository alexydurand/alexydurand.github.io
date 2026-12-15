// From a picture to the brush strokes that paint it: big ones first, then smaller ones only where the bigger ones
// missed something (after Hertzmann, "Painterly rendering with curved brush strokes", 1998).

// Run once for each picture (bake.ts), never in the browser: it takes seconds.
//
// File: width and height of the picture (u32), how many brushes (u32), then for each its half width (f32, pixels of the picture) and its strokes (u32); then ten
// bytes a stroke: x y (u16, of the picture), angle (u8, of half a turn), length (u8, 1/24 of the brush), r g b, and
// flags (1 land, 2 stands in front of the name).
/** Deterministic, so that a resize paints the same picture. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box blur, twice, of `n` interleaved channels. */
function blur(src: Float32Array, w: number, h: number, n: number, r: number) {
  let a = src;
  r = Math.max(1, Math.round(r));
  for (let pass = 0; pass < 4; pass++) {
    const across = pass % 2 === 0;
    const out = new Float32Array(a.length);
    const [lines, len, step, jump] = across ? [h, w, n, w * n] : [w, h, w * n, n];
    for (let c = 0; c < n; c++)
      for (let l = 0; l < lines; l++) {
        const o = l * jump + c;
        let sum = a[o] * (r + 1);
        for (let i = 1; i <= r; i++) sum += a[o + Math.min(i, len - 1) * step];
        for (let i = 0; i < len; i++) {
          out[o + i * step] = sum / (2 * r + 1);
          sum += a[o + Math.min(i + r + 1, len - 1) * step] - a[o + Math.max(i - r, 0) * step];
        }
      }
    a = out;
  }
  return a;
}

/** `data` and `mask`: three bytes a pixel. */
export function bakeStrokes(
  data: Uint8Array,
  mask: Uint8Array,
  w: number,
  h: number,
  brushes: number[],
  /** Only what is land: cut out (the plants) */
  cut = false,
  /** How much a stroke may miss before a finer one is laid over it */
  slack = 1,
) {
  const rnd = random(11);
  const rgb = new Float32Array(w * h * 3);
  for (let i = 0; i < w * h; i++)
    for (let c = 0; c < 3; c++) rgb[i * 3 + c] = data[i * 3 + c] / 255;
  const out: number[] = [];
  const counts: number[] = [];
  let before: Float32Array | null = null;

  brushes.forEach((R, layer) => {
    const ref = blur(rgb, w, h, 3, R * 0.45);
    // The way the picture runs at each point: across its gradient (structure tensor)
    const tensor = new Float32Array(w * h * 3);
    const lum = (i: number) => 0.3 * ref[i * 3] + 0.59 * ref[i * 3 + 1] + 0.11 * ref[i * 3 + 2];
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        const gx = lum(i + 1) - lum(i - 1);
        const gy = lum(i + w) - lum(i - w);
        tensor[i * 3] = gx * gx;
        tensor[i * 3 + 1] = gy * gy;
        tensor[i * 3 + 2] = gx * gy;
      }
    const T = blur(tensor, w, h, 3, Math.max(3, R * 0.8));
    // How much of what is around is land, stands in front
    const around = blur(Float32Array.from({ length: w * h * 2 }, (_, i) =>
      i % 2 ? +(mask[(i >> 1) * 3] > 127) : +(mask[(i >> 1) * 3 + 2] < 250)), w, h, 2, R * 0.7); // prettier-ignore
    const gap = R * 0.95;
    const start = out.length;
    const depth = layer / (brushes.length - 1);
    for (let gy = gap / 2; gy < h + gap; gy += gap)
      for (let gx = gap / 2; gx < w + gap; gx += gap) {
        const x = Math.min(w - 1, Math.max(0, gx + (rnd() - 0.5) * gap * 1.1));
        const y = Math.min(h - 1, Math.max(0, gy + (rnd() - 0.5) * gap * 1.1));
        const i = (y | 0) * w + (x | 0);
        if (cut && mask[i * 3 + 2] >= 250) continue;
        const r = ref[i * 3];
        const g = ref[i * 3 + 1];
        const b = ref[i * 3 + 2];
        if (before) {
          // What is missed shows more in the dark
          const miss =
            (Math.abs(r - before[i * 3]) +
              Math.abs(g - before[i * 3 + 1]) +
              Math.abs(b - before[i * 3 + 2])) /
            (0.16 + 1.2 * (0.3 * r + 0.59 * g + 0.11 * b));
          // The finest brush only for what really asks for it: hairs everywhere would look like a photograph
          // Looser past the first 1:2 of an upright picture: a phone's bar covers it, and its blades of grass doubled the file
          const foot = gy > 2 * w ? 2.4 : 1;
          if (miss < slack * foot * (0.05 + 0.05 * rnd()) * (depth === 1 ? 1.7 : 1 - 0.35 * depth))
            continue;
        }
        // A big brush would spill a tree or a flower over the sky: the finer ones do their edges
        if (
          R > 6 &&
          ((mask[i * 3 + 2] < 250 && around[i * 2] < 0.62) ||
            (mask[i * 3] > 127 && around[i * 2 + 1] < 0.62))
        )
          continue;
        const [a, c, d] = [T[i * 3], T[i * 3 + 1], T[i * 3 + 2]];
        const strength = Math.hypot(a - c, 2 * d) / (a + c + 1e-6);
        const land = mask[i * 3 + 2] < 250 ? 1 : 0;
        // Flat places (sky): a loose, nearly level hand
        const flat = (rnd() - 0.5) * 0.45 + 0.12 * Math.sin(x * 0.006 + y * 0.01);
        const along = 0.5 * Math.atan2(2 * d, a - c) + Math.PI / 2;
        const angle =
          strength > (land ? 0.22 : 0.6) && a + c > 2e-7 ? along + (rnd() - 0.5) * 0.35 : flat;
        // As long as the colour holds
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const reach = (sign: number) => {
          let k = 1;
          for (; k < 5; k++) {
            const px = Math.round(x + sign * dx * R * k);
            const py = Math.round(y + sign * dy * R * k);
            if (px < 0 || py < 0 || px >= w || py >= h) break;
            const j = (py * w + px) * 3;
            if (Math.abs(ref[j] - r) + Math.abs(ref[j + 1] - g) + Math.abs(ref[j + 2] - b) > 0.15)
              break;
          }
          return k;
        };
        const fore = reach(1);
        const back = reach(-1);
        const len = ((fore + back) / 2) * R * (0.85 + 0.4 * rnd());
        const off = ((fore - back) / 2) * R * 0.6;
        // Broken colour: each stroke a little lighter or darker, warmer or cooler than what it paints
        const loose = (land ? 0.1 : 0.014) * (1 - 0.45 * depth);
        const light = 1 + (rnd() - 0.5) * 2 * loose;
        const warm = (rnd() - 0.5) * loose;
        const u = (x + dx * off) / w;
        const v = (y + dy * off) / h;
        const byte = (k: number) => Math.min(255, Math.max(0, Math.round(k * 255)));
        const turn = (((angle / Math.PI) % 1) + 1) % 1;
        out.push(
          Math.min(65535, Math.max(0, Math.round(u * 65535))), Math.min(65535, Math.max(0, Math.round(v * 65535))),
          Math.floor(turn * 256), Math.min(255, Math.round((len / R) * 24)),
          byte(r * light + warm), byte(g * light), byte(b * light - warm),
          land | (mask[i * 3] > 127 ? 2 : 0),
        ); // prettier-ignore
      }
    counts.push((out.length - start) / 8);
    before = ref;
  });

  const n = out.length / 8;
  const file = new DataView(new ArrayBuffer(12 + brushes.length * 8 + n * 10));
  file.setUint32(0, w, true);
  file.setUint32(4, h, true);
  file.setUint32(8, brushes.length, true);
  brushes.forEach((R, i) => {
    file.setFloat32(12 + i * 8, R, true);
    file.setUint32(16 + i * 8, counts[i], true);
  });
  for (let i = 0, at = 12 + brushes.length * 8; i < n; i++, at += 10) {
    file.setUint16(at, out[i * 8], true);
    file.setUint16(at + 2, out[i * 8 + 1], true);
    for (let k = 2; k < 8; k++) file.setUint8(at + 2 + k, out[i * 8 + k]);
  }
  return { file, n };
}
