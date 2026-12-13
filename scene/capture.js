// Run in the page (dev server), it paints a picture once and gives it as a WebP data URL: what is shown still, the end
// of the page (-fin) and, cut out, the plants. `dir` holds the .bin, .webp and -mask.webp made by render.sh.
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
    painting.draw(9, 0, { cursor: [0.3, 0.2], ascii: 0, seed: [0, 0], nameY: 0, nameOn: 0, ink: [0, 0, 0] }); // prettier-ignore
    const out = document.createElement('canvas');
    [out.width, out.height] = [canvas.width, canvas.height];
    const ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(canvas, 0, 0);
    canvas.remove();
    return [out, ctx];
  };
  const [black, ctx] = await paint(0);
  if (!cut) return black.toDataURL('image/webp', 0.84);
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
