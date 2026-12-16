import { compile } from './painting';

const VERT = `#version 300 es
precision highp float;
uniform vec4 path; uniform vec2 size; uniform float wide;
out vec2 at;
void main(){
  vec2 c = vec2(gl_VertexID & 1, (gl_VertexID >> 1) & 1), way = path.zw - path.xy;
  float len = length(way); vec2 dir = way / len;
  // px along its way, with room for the glow at both ends, and across
  at = vec2(mix(-wide, len + wide, c.x), mix(-wide, wide, c.y));
  vec2 p = (path.xy + dir * at.x + vec2(-dir.y, dir.x) * at.y) / size;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0, 1);
}`;
const FRAG = `#version 300 es
precision highp float;
uniform float wide, head, tail, light, own;
in vec2 at; out vec4 o;
float h(float n){ return fract(sin(n * 127.1 + own * 311.7) * 43758.5453); }
float bristle(float y){ float i = floor(y), f = fract(y); return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
void main(){
  float w = wide / 9., behind = (head - at.x) / tail;
  // a stroke of the brush: thick at its head, down to a few hairs
  float along = max(0., 1. - behind) * step(0., behind) * step(0., at.x);
  float hair = bristle(at.y / w * 3. + sin(at.x / w * .05) * .6 + 20.);
  float stroke = smoothstep(1., .35, abs(at.y) / (w * (.25 + .75 * along))) * mix(1., hair, .75 * (1. - along)) * along * along;
  float d = length(vec2(at.x - head, at.y)) / w;
  float glow = smoothstep(1.5, .5, d) + .4 * exp(-d * .55) * smoothstep(9., 5., d);
  // warm as the stars, its trail fading into the green of the northern lights
  vec3 col = mix(vec3(.44, .9, .71), vec3(1., .95, .81), smoothstep(.2, .9, along)) * stroke + vec3(1., .95, .81) * glow;
  o = vec4(min(col, 1.) * light, 0.);
}`;

const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Now and then, a star shoots across the sky: light added over what the canvas holds. */
export function createShooting(gl: WebGL2RenderingContext) {
  const { p, u } = compile(gl, VERT, FRAG);
  const vao = gl.createVertexArray();
  let next = -1;
  let star: { path: number[]; from: number; lasts: number; own: number } | null = null;
  return {
    /** `clock` (s); `ground`: how far down the sky goes (0 to 1 of the screen) */
    draw(clock: number, ground: number) {
      const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      // The first soon after the picture is there
      if (next < 0) next = clock + 2;
      if (!star && clock >= next) {
        const way = Math.random() < 0.5 ? -1 : 1;
        const long = Math.max(w * 0.36, h * 0.3) * between(0.8, 1.25);
        const slope = between(0.14, 0.34);
        const x = w / 2 - way * (long / 2 + between(-0.3, 0.3) * w);
        // High up, between the bar and the name: behind its letters, it was lost
        const y = between(0.08, Math.max(0.08, ground * 0.36)) * h;
        star = {
          path: [x, y, x + way * long, Math.min(y + long * slope, ground * h)],
          from: clock,
          lasts: between(1.1, 1.6),
          own: Math.random(),
        };
        // Sometimes a second one right behind
        next = clock + star.lasts + (Math.random() < 0.2 ? 0.4 : between(7, 15));
      }
      if (!star) return;
      const k = (clock - star.from) / star.lasts;
      if (k >= 1) {
        star = null;
        return;
      }
      const [x0, y0, x1, y1] = star.path;
      const long = Math.hypot(x1 - x0, y1 - y0);
      gl.useProgram(p);
      gl.bindVertexArray(vao);
      gl.uniform4f(u('path'), x0, y0, x1, y1);
      gl.uniform2f(u('size'), w, h);
      gl.uniform1f(u('wide'), Math.max(h * 0.0042, 2.4) * 9);
      gl.uniform1f(u('head'), long * (1 - (1 - k) ** 1.6));
      gl.uniform1f(u('tail'), long * 0.6);
      gl.uniform1f(u('light'), Math.min(1, k / 0.12, (1 - k) / 0.45));
      gl.uniform1f(u('own'), star.own);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    },
  };
}
