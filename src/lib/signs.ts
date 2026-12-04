import { createShader } from './shader';

// Behind the roses of the home page: signs like theirs (. + x) in slow waves of their colours, dim enough for the name
// and the roses to stand out. Fades at the bottom, where the page goes on in black. Premultiplied alpha.
const FRAGMENT = `
precision highp float;
uniform vec2 resolution;
uniform float time;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  const vec2 size = vec2(14.0, 18.0);
  vec2 cell = floor(gl_FragCoord.xy / size);
  vec2 p = abs(gl_FragCoord.xy - (cell + 0.5) * size);
  // Waves folding over each other
  vec2 q = cell * size / 220.0;
  float fold = noise(q * 0.8 + time * 0.06);
  float wave = noise(q + vec2(fold * 2.5 - time * 0.05, fold + time * 0.08));
  float level = smoothstep(0.1, 0.75, wave) * (0.75 + 0.25 * sin(time + 6.28 * hash(cell)));

  // A dot, then a plus, then a cross as the wave rises
  float far = max(p.x, p.y);
  float mark = level < 0.35 ? step(far, 1.0)
    : level < 0.65 ? step(min(p.x, p.y), 0.8) * step(far, 3.5)
    : step(abs(p.x - p.y), 1.0) * step(far, 3.5);

  // Pink, violet, then the green of the stem
  float hue = noise(q * 0.5 + 20.0 - time * 0.03);
  vec3 color = mix(vec3(0.91, 0.4, 0.6), vec3(0.6, 0.45, 1.0), smoothstep(0.25, 0.5, hue));
  color = mix(color, vec3(0.44, 0.89, 0.71), smoothstep(0.5, 0.75, hue));
  float alpha = 0.42 * level * mark * smoothstep(0.0, 0.35, gl_FragCoord.y / resolution.y);
  gl_FragColor = vec4(color * alpha, alpha);
}`;

/** Renders at the canvas's width and height attributes. Returns null without WebGL. */
export const createSigns = (canvas: HTMLCanvasElement) => createShader(canvas, FRAGMENT);
