import { createAsciiRose, type RoseView } from './asciiRose';

// Draws the roses of the home page away from the page's own thread (Rose.tsx): ~6 ms an image, too much there for 60
// a second. Answers each message once done, with the image when one was asked for.
const canvas = new OffscreenCanvas(1, 1);
const rose = createAsciiRose(canvas as unknown as HTMLCanvasElement);

self.onmessage = ({ data }: MessageEvent<RoseView | { grow: number; angle: number }>) => {
  if (!rose) return;
  if ('grow' in data) {
    rose.draw(data.grow, data.angle);
    const image = canvas.transferToImageBitmap();
    self.postMessage(image, { transfer: [image] });
  } else {
    rose.resize(data);
    self.postMessage(null);
  }
};
