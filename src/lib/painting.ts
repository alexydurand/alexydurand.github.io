import { createShooting } from './shooting';
import { createStars } from './stars';
import { readStrokes, STRIDE, type Plan } from './strokes';

// Strokes laid once into a texture (colour, then relief), never redrawn: once the
// picture is painted, a frame costs a single pass over the screen.

export const STROKE_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 place; layout(location=1) in vec4 how; layout(location=2) in vec4 tint; 
uniform vec4 view; uniform vec2 size, picture; uniform float time, flight, sweep;
out vec2 q; out vec3 colour; out vec2 extra; out float ratio;
void main(){
  vec2 c = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1) * 2. - 1.;
  float k = clamp((time - how.y) / flight, 0., 1.);
  float e = 1. - pow(1. - k, 3.);
  float px = view.z * size.x / picture.x, turn = how.x;
  // drawn out from its middle, or (sweep) pulled along by the brush from where it starts
  e = mix(e, k, sweep);
  float len = place.z * e, wid = mix(place.w * (.6 + .4 * e), min(place.w, len * .9), sweep);
  vec2 at = (place.xy * view.zw + view.xy) * size - vec2(cos(turn), sin(turn)) * (place.z - len) * px * sweep;
  vec2 dir = vec2(cos(turn), sin(turn)), nor = vec2(-dir.y, dir.x);
  // a thin brush still covers the gaps between its neighbours
  vec2 p = at + dir * c.x * len * px + nor * (c.y * wid * 1.15 + c.x * c.x * tint.w * wid) * px;
  q = c; ratio = len / max(wid, .01); colour = tint.rgb; extra = how.zw;
  gl_Position = vec4(p / size * 2. - 1., 0, 1); gl_Position.y *= -1.;
}`;
export const STROKE_FRAG = `#version 300 es
precision highp float;
uniform float grain;
in vec2 q; in vec3 colour; in vec2 extra; in float ratio;
layout(location=0) out vec4 paint; layout(location=1) out vec4 relief;
float h(float n){ return fract(sin(n * 127.1 + extra.x * 311.7) * 43758.5453); }
float bristle(float y){ float i = floor(y), f = fract(y); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
void main(){
  // hairs run along the stroke, its two ends are ragged
  float hair = bristle(q.y * 7. + sin(q.x * 2. + extra.x * 6.) * .4) * .65 + bristle(q.y * 17. + 40.) * .35;
  // a round brush: both ends taper off
  float end = 1. - abs(q.x) - .26 * hair / max(1., ratio * .45);
  float side = sqrt(max(0., 1. - pow(abs(q.x), 3.5))) - abs(q.y) - .10 * bristle(q.x * 5. + 80.);
  float a = smoothstep(0., .10, end * ratio * .35) * smoothstep(0., .22, side);
  a *= mix(1., smoothstep(.12, .42, hair), smoothstep(.1, 1., q.x) * .8);
  if (a < .02) discard;
  float thick = (.35 + .65 * hair) * smoothstep(0., .5, side) + .35 * smoothstep(.45, .1, side);
  // flags: odd, land. The sky is laid thin, it stays calm behind the words
  float land = mod(extra.y, 2.);
  paint = vec4(colour * (1. + (hair - .5) * mix(.02, grain, land)), a);
  relief = vec4(mix(.5 + (thick - .5) * .3, thick, land), 0., 1., a);
}`;
const SCREEN_VERT = `#version 300 es
out vec2 p; void main(){ p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const SCREEN_FRAG = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform sampler2D paint, relief, mask, glyphs, picture_;
uniform vec4 view; uniform vec2 size, cursor, cell; uniform vec3 ground; uniform float clock, ascii, ratio; uniform vec2 seed;
// How much a point is in the zone whose blue is v in the mask. Not on the edge between two others, whose blue passes
// through v: the outline of the lake and of the mountains ran like the waterfall
float zone(vec2 uv, float b, float v, float far, float near){
  float w = smoothstep(far, near, abs(b - v));
  if (w > 0.) {
    vec2 e = 3. / vec2(textureSize(mask, 0));
    for (int i = 0; i < 4; i++) {
      vec2 to = i < 2 ? vec2(float(i) * 2. - 1., 0.) : vec2(0., float(i) * 2. - 5.);
      w = min(w, smoothstep(far, near, abs(texture(mask, uv + to * e).b - v)));
    }
  }
  return w;
}
void main(){
  vec2 s = vec2(p.x, 1. - p.y);
  vec2 uv = (s - view.xy) / view.zw;
  vec3 m = texture(mask, uv).rgb;
  // wind: gusts that cross the meadow
  float gust = sin(uv.x * 9. - clock * 1.1 + sin(uv.y * 14. + clock * .3) * 1.3) * .5 + .5;
  float near = m.g;
  vec2 sway = vec2(sin(clock * 1.9 + uv.x * 34. + uv.y * 21.) * .6 + gust, 0.) * near * .0026;
  // the trees (the mask's red, none at their foot): slower, each bending as one, its leaves stirring a little
  sway.x += (sin(clock * .8 + uv.x * 23.) * .45 + gust * .7 + sin(clock * 2.6 + uv.x * 190. + uv.y * 150.) * .16) * m.r * .0034;
  vec2 q = p + vec2(sway.x * view.z, 0.);
  // water (.65 in the mask's blue): its streaks slide level
  float lake = zone(uv, m.b, .65, .12, .04);
  q.x += sin(uv.y * 420. + clock * 1.6) * sin(uv.y * 90. - clock * .7) * lake * .0016 * view.z;
  vec4 c = texture(paint, q); vec4 r = texture(relief, q);
  // the waterfall (.50 in the mask): its paint runs down, twice over, one fading in as the other starts again
  float falls = zone(uv, m.b, .50, .08, .03);
  if (falls > 0.) {
    float f1 = fract(clock * .55), f2 = fract(f1 + .5), run = .085 * view.w;
    vec2 d1 = vec2(0., (f1 - .5) * run), d2 = vec2(0., (f2 - .5) * run);
    float w = abs(f1 - .5) * 2.;
    c = mix(c, mix(texture(paint, q + d1), texture(paint, q + d2), w), falls);
    r = mix(r, mix(texture(relief, q + d1), texture(relief, q + d2), w), falls);
  }
  vec2 d = 1. / vec2(textureSize(relief, 0));
  float gx = 2. * (texture(relief, q + vec2(d.x, 0)).r - r.r);
  float gy = 2. * (texture(relief, q + vec2(0, d.y)).r - r.r);
  // the lamp over the canvas follows the cursor
  vec2 to = (cursor - s) * vec2(size.x / size.y, 1.); float far = length(to);
  vec3 n = normalize(vec3(-gx, gy, .9)); vec3 l = normalize(vec3(mix(vec2(-.5, -.6), to * 1.4, .55), .75));
  float lit = dot(n, l) / l.z; float shine = pow(max(0., dot(n, normalize(l + vec3(0, 0, 1)))), 60.);
  vec3 col = c.rgb * (1. + (lit - 1.) * .42) + shine * .018 * exp(-far * 2.5);
  // bare canvas under the strokes, or the picture written in letters
  vec3 under = ground;
  if (ascii > 0. && c.a < 1.) {
    vec2 g = floor(s * size / cell), in_ = fract(s * size / cell); vec2 cu = ((g + .5) * cell / size - view.xy) / view.zw;
    vec3 pc = texture(picture_, cu).rgb; float L = dot(pc, vec3(.3, .59, .11));
    float from = length((cu - seed) * vec2(ratio, 1.)) + .10 * fract(sin(dot(g, vec2(12.9, 78.2))) * 43758.5);
    float on = smoothstep(0., .05, ascii * 1.9 - from), edge = on * (1. - smoothstep(.0, .22, ascii * 1.9 - from));
    float k = L > .30 ? 5. + mod(g.x + g.y * 3., 6.) : floor(clamp(L / .30, 0., .99) * 5.);
    float t = texture(glyphs, vec2((k + in_.x) / 11., in_.y)).r;
    under = mix(ground, pc * 1.7 + .10, t * on) + edge * t * vec3(1., .85, .55);
  }
  col = mix(under, col, c.a);
  o = vec4(col, 1.);
}`;

export interface Scene extends Plan {
  /** The strokes (scene/bake.ts), and the picture itself, small: what the letters are written from */
  strokes: string;
  picture: string;
  mask: string;
  ground: [number, number, number];
  /** How long the painting takes, and one stroke (s) */
  time: number;
  flight: number;
  /** What must stay on the screen when the picture is cropped (uv) */
  focus: [number, number];
  /** How much of its height is the picture as composed; the rest, at its foot, is only for the room `resize` is given. 1 */
  frame?: number;
  /** Where its painted stars are (uv) and their radius (of its height): they shine now and then */
  stars?: number[][];
  /** Where its sky ends (v), above the mountains: a star shoots across it now and then */
  sky?: number;
}

/** Petals, leaves, snow: dabs of paint going through the air over the picture */
export interface Drift {
  colours: string[];
  count: number;
  /** px */
  size: number;
  /** px a second: across, down */
  speed: [number, number];
}

export function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs],
  ] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? '');
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const names = new Map<string, WebGLUniformLocation | null>();
  return {
    p,
    u: (n: string) => names.get(n) ?? (names.set(n, gl.getUniformLocation(p, n)), names.get(n)!),
  };
}

/** The bound buffer holds strokes (strokes.ts): draw from this one on. */
export function pointStrokes(gl: WebGL2RenderingContext, from: number) {
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, (from * STRIDE + i * 4) * 4);
    gl.vertexAttribDivisor(i, 1);
  }
}

async function bytes(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.arrayBuffer();
}

async function pixels(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = new OffscreenCanvas(img.naturalWidth, img.naturalHeight);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, c.width, c.height);
}

export async function createPainting(canvas: HTMLCanvasElement, scene: Scene) {
  const [small, mask, first] = await Promise.all([
    pixels(scene.picture),
    pixels(scene.mask),
    bytes(scene.strokes),
  ]);
  let file = first;
  let asked = '';
  const [width, height] = new Uint32Array(file, 0, 2);
  const picture = { width, height };
  // See-through until it is first drawn: an opaque one would flash black
  const gl = canvas.getContext('webgl2', { antialias: false })!;
  const stroke = compile(gl, STROKE_VERT, STROKE_FRAG);
  const screen = compile(gl, SCREEN_VERT, SCREEN_FRAG);
  const texture = (source: TexImageSource | null, w = 0, h = 0) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  };
  const maskTex = texture(mask);
  const pictureTex = texture(small);
  const cell = [9, 15];
  const glyphs = new OffscreenCanvas(11 * 36, 60);
  {
    const c = glyphs.getContext('2d')!;
    c.font = '700 52px ui-monospace, Menlo, monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    [...' .:ioalexy '].forEach((g, i) => c.fillText(g, i * 36 + 18, 32));
  }
  const glyphTex = texture(glyphs as unknown as TexImageSource);
  const stars = createStars(gl);
  const shooting = scene.sky ? createShooting(gl) : null;

  const buffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  const empty = gl.createVertexArray();
  let births: ArrayLike<number> = [];
  let count = 0;
  const load = () => {
    const read = readStrokes(file.slice(8), scene, scene.time);
    ({ births, count } = read);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, read.strokes, gl.STATIC_DRAW);
  };
  const before = (t: number) => {
    let lo = 0;
    let hi = count;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (births[mid] <= t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  let fbo: WebGLFramebuffer | null = null;
  let layers: (WebGLTexture | null)[] = [];
  let view = [0, 0, 1, 1];
  let dpr = 1;
  let laid = 0;
  /** `foot`: how much of the canvas, at its bottom (px), is past the picture as composed */
  const resize = (foot = 0) => {
    // 2.2 M pixels are plenty for paint, and what a laptop on battery can draw 60 times a second
    dpr = Math.min(
      devicePixelRatio,
      2,
      Math.sqrt(2.2e6 / (canvas.clientWidth * canvas.clientHeight)),
    );
    const w = (canvas.width = Math.round(canvas.clientWidth * dpr));
    const h = (canvas.height = Math.round(canvas.clientHeight * dpr));
    // Cover, keeping the focus in sight
    const frame = 1 - (foot * dpr) / h;
    const part = scene.frame ?? 1;
    const k = Math.max(
      w / picture.width,
      (h * frame) / (picture.height * part),
      h / picture.height,
    );
    const [vw, vh] = [(picture.width * k) / w, (picture.height * k) / h];
    const place = (focus: number, room: number, s: number) =>
      Math.min(0, Math.max(room - s, room / 2 - focus * s));
    view = [
      place(scene.focus[0], 1, vw),
      Math.max(1 - vh, place(scene.focus[1], frame, vh * part)),
      vw,
      vh,
    ];
    stars.set(
      (scene.stars ?? []).map(([u, v, r], i, all) => [
        view[0] + u * vw,
        view[1] + v * vh,
        Math.max(r * picture.height * k, dpr),
        (i / all.length) * 0.9,
      ]),
    );
    layers.forEach((t) => gl.deleteTexture(t));
    layers = [texture(null, w, h), texture(null, w, h)];
    fbo ??= gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    layers.forEach((t, i) =>
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0),
    );
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    laid = 0;
  };
  const lay = (from: number, to: number, time: number) => {
    if (to <= from) return;
    gl.useProgram(stroke.p);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    pointStrokes(gl, from);
    gl.uniform4f(stroke.u('view'), view[0], view[1], view[2], view[3]);
    gl.uniform2f(stroke.u('size'), canvas.width, canvas.height);
    gl.uniform2f(stroke.u('picture'), picture.width, picture.height);
    gl.uniform1f(stroke.u('time'), time);
    gl.uniform1f(stroke.u('flight'), scene.flight);
    gl.uniform1f(stroke.u('grain'), 0.1);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
    gl.disable(gl.BLEND);
  };

  let drift: Drift | null = null;
  let dabs: number[][] = [];
  const dabBuffer = gl.createBuffer();
  const blow = (clock: number) => {
    if (!drift) return;
    const [w, h] = [canvas.width / dpr, canvas.height / dpr];
    const { speed, size } = drift;
    const data = dabs.flatMap(([x, y, s, ...c]) => {
      const wave = Math.sin(clock * (0.6 + s) + s * 40);
      const at = [x * w + (speed[0] * (clock - 0) * (0.6 + s * 0.8) + wave * 26), y * h + speed[1] * clock * (0.6 + s * 0.8)]; // prettier-ignore
      const wrap = (v: number, n: number) => (((v % (n + 40)) + n + 40) % (n + 40)) - 20;
      const r = size * (0.6 + s * 0.8);
      return [wrap(at[0], w) / w, wrap(at[1], h) / h, r * 1.3, r * (0.35 + 0.3 * Math.abs(wave)), clock * (0.5 + s) + s * 9, 0, s, 1, ...c, 0]; // prettier-ignore
    });
    gl.useProgram(stroke.p);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, dabBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    pointStrokes(gl, 0);
    gl.uniform4f(stroke.u('view'), 0, 0, 1, 1);
    gl.uniform2f(stroke.u('size'), canvas.width, canvas.height);
    gl.uniform2f(stroke.u('picture'), w, h);
    gl.uniform1f(stroke.u('time'), 9);
    gl.enable(gl.BLEND);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dabs.length);
    gl.disable(gl.BLEND);
  };

  return {
    /** Another picture of the same place, laid over this one by the next draws, from t = 0. */
    async over(url: string) {
      asked = url;
      const next = await bytes(url);
      // Another one was asked for meanwhile
      if (asked !== url) return;
      file = next;
      load();
      laid = 0;
    },
    drift(d: Drift | null) {
      drift = d;
      dabs = Array.from({ length: d?.count ?? 0 }, (_, i) => {
        const hex = d!.colours[i % d!.colours.length];
        return [Math.random(), Math.random(), Math.random(), ...[1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255)]; // prettier-ignore
      });
    },
    load,
    resize,
    get total() {
      return count;
    },
    /** A point of the page (px) as a uv of the picture. */
    toPicture: (x: number, y: number): [number, number] => [
      (x / canvas.clientWidth - view[0]) / view[2],
      (y / canvas.clientHeight - view[1]) / view[3],
    ],
    draw(
      t: number,
      clock: number,
      o: {
        cursor: number[];
        ascii: number;
        seed: [number, number];
        /** How many of the stars shine, 0 to 1 */
        shine?: number;
      },
    ) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      const done = before(t - scene.flight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      lay(laid, done, 1e6);
      laid = Math.max(laid, done);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(screen.p);
      gl.bindVertexArray(empty);
      [layers[0], layers[1], maskTex, glyphTex, pictureTex].forEach((x, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, x);
      });
      ['paint', 'relief', 'mask', 'glyphs', 'picture_'].forEach((n, i) =>
        gl.uniform1i(screen.u(n), i),
      );
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform4f(screen.u('view'), view[0], view[1], view[2], view[3]);
      gl.uniform2f(screen.u('size'), canvas.width, canvas.height);
      gl.uniform2f(screen.u('cursor'), o.cursor[0], o.cursor[1]);
      gl.uniform2f(screen.u('cell'), cell[0] * dpr, cell[1] * dpr);
      gl.uniform3f(screen.u('ground'), ...scene.ground);
      gl.uniform1f(screen.u('clock'), clock);
      gl.uniform1f(screen.u('ascii'), o.ascii);
      gl.uniform2f(screen.u('seed'), ...o.seed);
      gl.uniform1f(screen.u('ratio'), picture.width / picture.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // Those still on their way, over the picture
      lay(laid, before(t), t);
      stars.draw(clock, o.shine ?? 0, 0);
      if (o.shine === 1) shooting?.draw(clock, view[1] + scene.sky! * view[3]);
      blow(clock);
    },
  };
}
