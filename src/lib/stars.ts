import { compile } from './painting';

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 star; layout(location=1) in float at;
uniform vec2 size; uniform float clock, shown, rest;
out vec2 q; out float light;
void main(){
  q = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1) * 2. - 1.;
  // each in its own time: mostly at rest, then it shines a moment
  float own = star.w, beat = .5 + .5 * sin(clock * (.45 + .9 * own) + own * 57.);
  light = (rest + (1. - rest) * pow(beat, 7.) * (.75 + .25 * sin(clock * 5. + own * 91.))) * smoothstep(at, at + .06, shown);
  vec2 p = star.xy + q * star.z * 8. / size;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0, 1);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 q; in float light; out vec4 o;
void main(){
  float d = length(q) * 8.;
  float glow = smoothstep(1.3, .4, d) + .34 * exp(-d * .62) * smoothstep(8., 5., d);
  // its alpha for a canvas that holds nothing else (Strokes.tsx); over a full one, it changes nothing
  o = vec4(vec3(1., .95, .81), 1.) * min(1., glow * light);
}`;

/** [x, y (0 to 1 of the screen), radius (px of the canvas), when it comes (0 to 1 of `shown`)] */
export type Star = [x: number, y: number, r: number, at: number];

/** Stars that shine now and then, each in its own time: light added over what the canvas holds. */
export function createStars(gl: WebGL2RenderingContext) {
  const { p, u } = compile(gl, VERT, FRAG);
  const buffer = gl.createBuffer();
  const vao = gl.createVertexArray();
  let count = 0;
  return {
    set(stars: Star[]) {
      count = stars.length;
      // The same star keeps its time whatever the size of the screen
      const own = (i: number) => (i * 0.618034) % 1;
      const data = new Float32Array(stars.flatMap(([x, y, r, at], i) => [x, y, r, own(i), at]));
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (const [i, n, from] of [
        [0, 4, 0],
        [1, 1, 16],
      ]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, from);
        gl.vertexAttribDivisor(i, 1);
      }
      gl.bindVertexArray(null);
    },
    /** `rest`: how bright they are between two shines */
    draw(clock: number, shown: number, rest: number) {
      if (!count || shown <= 0) return;
      gl.useProgram(p);
      gl.bindVertexArray(vao);
      gl.uniform2f(u('size'), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform1f(u('clock'), clock);
      gl.uniform1f(u('shown'), shown);
      gl.uniform1f(u('rest'), rest);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    },
  };
}
