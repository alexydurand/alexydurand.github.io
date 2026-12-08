// Moving mesh gradient after MeshGradient from Paper Shaders (Apache-2.0, github.com/paper-design/shaders),
// ported to plain WebGL: the home page must not load a shader library for one small ghost.
import { createShader } from './shader';

const rgb = (hex: number) =>
  [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((c) => (c / 255).toFixed(3)).join(', ');
// The demo's colours, its two darkest lifted: on the black square they would swallow the outline and the eyes
const COLORS = [0xffb3d9, 0x87ceeb, 0x4a90e2, 0x5b7a9d, 0x5f55a0];

// The colours are written into the shader: a uniform set before the program is linked (it compiles aside,
// shader.ts) was lost, and the ghost came out black
const FRAGMENT = `
precision highp float;
uniform vec2 resolution;
uniform float time;

const float DISTORTION = 0.8;
const float SWIRL = 0.1;

vec2 orbit(float i, float t) {
  float a = i * 0.37;
  float b = 0.6 + mod(i, 3.0) * 0.3;
  float c = 0.8 + mod(i + 1.0, 4.0) * 0.25;
  return 0.5 + 0.5 * vec2(sin(t * b + a), cos(t * c + a * 1.5));
}

void main() {
  vec3 colors[5];
${COLORS.map((c, i) => `  colors[${i}] = vec3(${rgb(c)});`).join('\n')}
  vec2 uv = gl_FragCoord.xy / resolution;
  float t = 0.5 * time;

  float radius = smoothstep(0.0, 1.0, length(uv - 0.5));
  float center = 1.0 - radius;
  for (int n = 1; n <= 2; n++) {
    float i = float(n);
    uv.x += DISTORTION * center / i * sin(t + i * 0.4 * smoothstep(0.0, 1.0, uv.y)) * cos(0.2 * t + i * 2.4 * smoothstep(0.0, 1.0, uv.y));
    uv.y += DISTORTION * center / i * cos(t + i * 2.0 * smoothstep(0.0, 1.0, uv.x));
  }

  float angle = -3.0 * SWIRL * radius;
  uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * (uv - 0.5) + 0.5;

  vec3 color = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 5; i++) {
    float weight = 1.0 / (pow(length(uv - orbit(float(i), t)), 3.5) + 0.001);
    color += colors[i] * weight;
    total += weight;
  }
  gl_FragColor = vec4(color / total, 1.0);
}`;

/** Renders at the canvas's width and height attributes. Returns null without WebGL. */
export const createMeshGradient = (canvas: HTMLCanvasElement) => createShader(canvas, FRAGMENT);
