// Run in the page (dev server), it paints a picture once and gives it as a WebP data URL: the auroras the sections open on
// (aurora.py), the nights behind the projects (cut: 'whole', as they are) and, cut out, the plants. `dir` holds the .bin, .webp and -mask.webp made by render.sh.

// How much of an aurora shows, from its top down: it comes out of the page's black and goes back to it. In the file, not
// in CSS: a mask over the whole width costs the browser as the page scrolls
const FADE = [[0, 0], [0.08, 0.06], [0.17, 0.3], [0.27, 0.75], [0.36, 1], [0.5, 1], [0.92, 0]]; // prettier-ignore
const SHOWN = 0.66;

export async function capture(dir, name, width, height, cut = false) {
  const { createPainting } = await import('/src/lib/painting.ts');
  const paint = async (ground) => {
    // The same hand for both grounds; every pixel asked for, over the cap of the live picture
    let s = 7;
    const [random, sqrt] = [Math.random, Math.sqrt];
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:${height}px`;
    document.body.append(canvas);
    const file = `${dir}/${name}`;
    const scene = { strokes: `${file}.bin`, picture: `${file}.webp`, mask: `${file}-mask.webp`, ground: [ground, ground, ground], focus: [0.5, 0.5], time: 0.1, flight: 0.1, order: (u, v, b) => b }; // prettier-ignore
    const painting = await createPainting(canvas, scene);
    painting.load();
    Math.sqrt = () => 1;
    painting.resize();
    Math.sqrt = sqrt;
    Math.random = random;
    painting.draw(9, 0, { cursor: [0.3, 0.2], ascii: 0, seed: [0, 0] }); // prettier-ignore
    const out = document.createElement('canvas');
    [out.width, out.height] = [canvas.width, canvas.height];
    const ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(canvas, 0, 0);
    canvas.remove();
    return [out, ctx];
  };
  const [black, ctx] = await paint(0);
  if (cut === 'whole') return black.toDataURL('image/webp', 0.78);
  if (!cut) {
    const fade = ctx.createLinearGradient(0, 0, 0, black.height);
    for (const [at, a] of FADE) fade.addColorStop(at, `rgb(0 0 0 / ${a * SHOWN})`);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, black.width, black.height);
    return black.toDataURL('image/webp', 0.84);
  }
  // What changes with the ground is see-through
  const [, other] = await paint(1);
  const a = ctx.getImageData(0, 0, black.width, black.height);
  const b = other.getImageData(0, 0, black.width, black.height).data;
  for (let i = 0; i < b.length; i += 4) {
    const alpha = 1 - (b[i + 1] - a.data[i + 1]) / 255;
    for (let c = 0; c < 3; c++)
      a.data[i + c] = Math.min(255, a.data[i + c] / Math.max(alpha, 0.02));
    a.data[i + 3] = 255 * alpha;
  }
  ctx.putImageData(a, 0, 0);
  return black.toDataURL('image/webp', 0.88);
}
