import { compile, pointStrokes, STROKE_FRAG, STROKE_VERT } from './painting';

// The projects as oil paintings on a wall that curves away (ProjectStack.tsx): the strokes of one picture are drawn once
// into textures, each with the place it takes its colour from, then any screenshot is seen through them, as paint on the
// sides and as itself in the middle.

/** How far the strokes may stick out of the picture, as a part of its size */
const EDGE = 0.12;
const COLUMNS = 24;

const VERT = `#version 300 es
precision highp float;
uniform vec2 size, half_; uniform float off, gap;
out vec2 at;
void main(){
  at = vec2(float(gl_VertexID >> 1) / ${COLUMNS}. * 2. - 1., float(gl_VertexID & 1) * 2. - 1.) * ${(1 + 2 * EDGE).toFixed(2)};
  // a wall that curves away on both sides; flat in the middle, where the screenshot must stay sharp
  float far = abs(off), bend = smoothstep(0., .8, far), R = gap * 3.1;
  float a = off * gap / R + at.x * half_.x / R * bend;
  float x = R * sin(a) + at.x * half_.x * (1. - bend), z = R * (cos(a) - 1.);
  float w = 1. - z / (gap * 2.2);
  gl_Position = vec4(vec2(x, -at.y * half_.y) * 2. / size, 0., w);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 at; out vec4 o;
uniform sampler2D shot, broad, broadRelief, fine, fineRelief;
uniform vec2 size, crop, lamp, flip; uniform float off, shown;
// where a stroke takes its colour (in the picture), and when it is laid
vec3 origin(vec4 s){ vec3 c = s.rgb / max(s.a, .001); return vec3(mix(c.xy, 1. - c.xy, flip), c.z); }
vec3 look(vec2 uv, float blur){ return textureLod(shot, (uv - .5) * crop + .5, blur).rgb; }
void main(){
  vec2 uv = at * .5 + .5, m = at / ${(1 + 2 * EDGE).toFixed(2)} * .5 + .5;
  m = mix(m, 1. - m, flip);
  // the strokes were drawn into it, so it starts at its foot
  m.y = 1. - m.y;
  vec4 b = texture(broad, m), f = texture(fine, m);
  vec3 bo = origin(b), fo = origin(f);
  float far = abs(off);
  // the further, the fewer fine strokes over the broad ones
  float laid = smoothstep(-.06, .06, 1.25 - far * .5 - fo.z) * f.a;
  // along the edges, the colour of the place more than of the point: they frame the screenshot in the middle
  vec2 edge = min(fo.xy, 1. - fo.xy);
  vec3 paint = mix(look(bo.xy, 5.5), look(fo.xy, mix(7., 3.5, smoothstep(.04, .1, min(edge.x, edge.y)))), laid);
  float a = max(b.a, laid);
  vec2 d = 1.5 / vec2(textureSize(fine, 0));
  #define HIGH(q) mix(texture(broadRelief, q).r, texture(fineRelief, q).r, laid)
  float h = HIGH(m);
  vec2 slope = vec2(HIGH(m + vec2(d.x, 0.)) - h, HIGH(m + vec2(0., d.y)) - h) * (1. - 2. * flip) * vec2(2.4, -2.4);
  // the lamp over the paintings follows the pointer
  vec2 to = lamp - vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y;
  vec3 n = normalize(vec3(-slope, .8)), l = normalize(vec3(to * 1.2, .7));
  float lit = dot(n, l) / l.z, near = exp(-dot(to, to) * 2.2);
  // where the screenshot is dark, the colours of the night, one a stroke: a dark app was a black painting on a black page
  vec3 own = .5 + .5 * sin(mix(bo, fo, laid).zxy * vec3(17., 11., 7.) + mix(bo.y, fo.y, laid) * vec3(9., 5., 13.));
  vec3 night = mix(mix(vec3(.05, .10, .30), vec3(.22, .13, .42), own.x * own.x), vec3(.12, .42, .42), own.y * own.y * own.z);
  paint += night * (.35 + .55 * own.x) * smoothstep(.3, .05, dot(paint, vec3(.3, .59, .11)));
  paint *= (1. + clamp((lit - 1.) * .6, -.35, .3)) * (.62 + .5 * near) * (1. - .12 * far) + pow(max(0., dot(n, normalize(l + vec3(0., 0., 1.)))), 40.) * .05 * near;
  // the screenshot itself comes through, stroke by stroke, from its middle
  vec2 rim = smoothstep(vec2(0.), fwidth(uv) * 1.5, .5 - abs(uv - .5));
  float clear = smoothstep(-.03, .03, shown * 1.12 - .04 - fo.z * f.a - (1. - f.a)) * step(.001, shown);
  clear = max(clear, smoothstep(.93, 1., shown)) * rim.x * rim.y;
  a *= smoothstep(2.9, 2.3, far);
  o = vec4(mix(paint, texture(shot, (uv - .5) * crop + .5).rgb, clear), 1.) * max(a, clear);
}`;

type Colour = [number, number, number];

/** Strokes that cover the picture, [place, brush, where the colour comes from and when]: broad ones, or fine ones. */
function strokes(w: number, h: number, long: number, wide: number) {
  const out: number[] = [];
  const [W, H] = [w * (1 + 2 * EDGE), h * (1 + 2 * EDGE)];
  const all: { u: number; v: number; turn: number }[] = [];
  const [dx, dy] = [long * 0.8, wide * 0.95];
  for (let y = -dy * 0.3; y < h + dy; y += dy)
    for (let x = -dx * 0.3; x < w + dx; x += dx) {
      const u = Math.min(0.99, Math.max(0.01, (x + (Math.random() - 0.5) * dx) / w));
      const v = Math.min(0.99, Math.max(0.01, (y + (Math.random() - 0.5) * dy) / h));
      // The hand turns as it goes over the canvas
      const turn = -0.35 + 0.75 * Math.sin(u * 4.1 + v * 2.3) * Math.cos(v * 4.7 - u * 1.9);
      all.push({ u, v, turn: turn + (Math.random() - 0.5) * 0.35 });
    }
  for (const { u, v, turn } of all.sort(() => Math.random() - 0.5)) {
    const from = Math.hypot(u - 0.5, v - 0.5) / 0.71;
    const when = Math.min(1, 0.72 * from + 0.28 * Math.random());
    const colour: Colour = [u, v, when];
    out.push((u * w + w * EDGE) / W, (v * h + h * EDGE) / H, long * (0.75 + Math.random() * 0.5), wide * (0.8 + Math.random() * 0.4)); // prettier-ignore
    out.push(turn, 0, Math.random(), 1, ...colour, (Math.random() - 0.5) * 0.5);
  }
  return { data: new Float32Array(out), W, H };
}

async function picture(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return createImageBitmap(await r.blob());
}

// Made a piece a frame: all at once, it held up the scroll that brings it
const frame = () => new Promise(requestAnimationFrame);

/** `shots`: the screenshots; `ratio`: width over height of the pictures. */
export async function createGallery(canvas: HTMLCanvasElement, shots: string[], ratio: number) {
  const pictures = await Promise.all(shots.map(picture));
  const gl = canvas.getContext('webgl2', { antialias: false });
  if (!gl) throw new Error('WebGL 2');
  const wall = compile(gl, VERT, FRAG);
  await frame();
  const brush = compile(gl, STROKE_VERT, STROKE_FRAG);
  const texture = (w: number, h: number) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(w, h))), gl.RGBA8, w, h);
    return t;
  };

  const seen: { t: WebGLTexture; crop: number[] }[] = [];
  for (const p of pictures) {
    await frame();
    const t = texture(p.width, p.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, p);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Cover, as object-cover does
    const own = p.width / p.height;
    p.close();
    seen.push({ t, crop: [Math.min(1, ratio / own), Math.min(1, own / ratio)] });
  }

  // The strokes, once: their origin in one texture, their thickness in the other
  const vao = gl.createVertexArray();
  const fbo = gl.createFramebuffer();
  const buffer = gl.createBuffer();
  const tall = 620;
  const layers: WebGLTexture[] = [];
  for (const [long, wide] of [
    [62, 19],
    [25, 7.5],
  ]) {
    await frame();
    const { data, W, H } = strokes(tall * ratio, tall, long, wide);
    const [w, h] = [Math.round(W * 1.5), Math.round(H * 1.5)];
    const made = [texture(w, h), texture(w, h)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    made.forEach((t, i) =>
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0),
    );
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(brush.p);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    pointStrokes(gl, 0);
    gl.uniform4f(brush.u('view'), 0, 0, 1, 1);
    gl.uniform2f(brush.u('size'), w, h);
    gl.uniform2f(brush.u('picture'), W, H);
    gl.uniform1f(brush.u('time'), 9);
    gl.uniform1f(brush.u('flight'), 1);
    gl.uniform1f(brush.u('sweep'), 0);
    // Not a hair may change what is written in the colours
    gl.uniform1f(brush.u('grain'), 0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 12);
    // Its hairs shimmered, seen smaller than drawn
    gl.bindTexture(gl.TEXTURE_2D, made[1]);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    layers.push(...made);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  const empty = gl.createVertexArray();

  return {
    /** `off`: how far each one is from the middle, in pictures. `box`: the middle one (px). `lamp`: 0 to 1 of the canvas. */
    draw(off: number[], box: { width: number; height: number; gap: number }, lamp: number[]) {
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2.2e6 / (w * h)));
      const [cw, ch] = [Math.round(w * dpr), Math.round(h * dpr)];
      // Setting its size wipes it
      if (canvas.width !== cw || canvas.height !== ch) [canvas.width, canvas.height] = [cw, ch];
      gl.viewport(0, 0, cw, ch);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(wall.p);
      gl.bindVertexArray(empty);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      ['shot', 'broad', 'broadRelief', 'fine', 'fineRelief'].forEach((n, i) => {
        gl.uniform1i(wall.u(n), i);
        if (!i) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, layers[i - 1]);
      });
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(wall.u('size'), cw, ch);
      gl.uniform2f(wall.u('half_'), (box.width * dpr) / 2, (box.height * dpr) / 2);
      gl.uniform1f(wall.u('gap'), box.gap * dpr);
      gl.uniform2f(wall.u('lamp'), (lamp[0] * cw) / ch, lamp[1]);
      // The furthest first: the next one covers it
      off
        .map((o, i) => ({ o, i }))
        .filter(({ o }) => Math.abs(o) < 2.9)
        .sort((a, b) => Math.abs(b.o) - Math.abs(a.o))
        .forEach(({ o, i }) => {
          const { t, crop } = seen[i];
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.uniform2f(wall.u('crop'), crop[0], crop[1]);
          // Not the same hand for all
          gl.uniform2f(wall.u('flip'), i & 1, (i >> 1) & 1);
          gl.uniform1f(wall.u('off'), o);
          gl.uniform1f(wall.u('shown'), Math.min(1, Math.max(0, 1.08 - Math.abs(o) * 1.35)));
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
        });
    },
  };
}
