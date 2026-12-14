// Run in the page (dev server): the strokes that climb over the picture of the home page on a phone (src/components/Strokes.tsx),
// each a run of the brush as wide as the screen, as WebP images. Same brush and colours as src/lib/cover.ts.

const [W, H] = [1200, 230];
const COATS = {
  'trait-1': ['#48b592', '#34408f', '#1d4580'],
  'trait-2': ['#593f97', '#2f7488', '#1d4580'],
  'trait-3': ['#34408f', '#48b592', '#2f7488'],
  'trait-4': ['#16265c', '#1b1c4c', '#14384f'],
  'trait-5': ['#14384f', '#16265c', '#1b1c4c'],
  'trait-6': ['#0c0b0a'],
  'trait-7': ['#0c0b0a'],
};

export async function traits() {
  const { compile, pointStrokes, STROKE_FRAG, STROKE_VERT } = await import('/src/lib/painting.ts');
  const canvas = new OffscreenCanvas(W, H);
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true });
  const { p, u } = compile(gl, STROKE_VERT, STROKE_FRAG);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.useProgram(p);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform4f(u('view'), 0, 0, 1, 1);
  gl.uniform2f(u('size'), W, H);
  gl.uniform2f(u('picture'), W, H);
  gl.uniform1f(u('time'), 9);
  gl.uniform1f(u('flight'), 1);
  gl.uniform1f(u('sweep'), 1);
  let s = 11;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out = {};
  for (const [name, hexes] of Object.entries(COATS)) {
    const colours = hexes.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
    const flat = colours.length === 1;
    const data = [];
    const lay = (from, to, y, wid, c) => {
      const light = flat ? 1 : 1 + (random() - 0.5) * 0.16;
      data.push((from + to) / 2 / W, y / H, (to - from) / 2, wid, (random() - 0.5) * 0.03, 0, random(), flat ? 0 : 1); // prettier-ignore
      data.push(c[0] * light, c[1] * light, c[2] * light, (random() - 0.5) * 0.2);
    };
    const lanes = flat ? 5 : 7;
    // The hairs of the same brush, one above the other, none ending at the same place; then a few touches over them
    for (let i = 0; i < lanes; i++) {
      const y = 46 + ((H - 92) * ((i * 3) % lanes)) / (lanes - 1);
      lay(8 + random() * 60, W - 10 - random() * 190, y, 36 + random() * 8, colours[i % colours.length]); // prettier-ignore
    }
    for (let i = 0; !flat && i < 9; i++) {
      const from = random() * W * 0.75;
      lay(from, from + 200 + random() * 190, 42 + random() * (H - 84), 12 + random() * 20, colours[Math.floor(random() * colours.length)]); // prettier-ignore
    }
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    pointStrokes(gl, 0);
    gl.uniform1f(u('grain'), 0.34);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 12);
    if (!flat) {
      out[name] = await canvas.convertToBlob({ type: 'image/webp', quality: 0.82 });
      continue;
    }
    // The very black of the page, without loss (quality 1): their edges showed in it
    const black = new OffscreenCanvas(W, H);
    const ctx = black.getContext('2d');
    ctx.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = hexes[0];
    ctx.fillRect(0, 0, W, H);
    out[name] = await black.convertToBlob({ type: 'image/webp', quality: 1 });
  }
  return out;
}
