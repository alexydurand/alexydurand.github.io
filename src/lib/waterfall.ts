import { createShader } from './shader';
import { prefersReducedMotion } from './motion';

/** The seasons of the waterfall, numbered as the shaders know them. */
export const SEASON = { winter: 0, autumn: 1, summer: 2, spring: 3, night: 4 } as const;

// Behind Mes loisirs and Voyages: a waterfall between two cliffs, a tree and a bench in front, in pixel
// art (drawn small, shown enlarged without smoothing; ordered dithering in place of gradients), after a
// video of Alexy's. Two shaders: PAINT paints everything that stands still, in detail, once per season
// into a texture; FRAME draws each frame from it, adding what moves (sky, falling water, ripples, mist,
// snow, leaves or petals) and blending two seasons during a change. Dimmed at the end: the white text
// over it must stay readable.
const COMMON = `
precision highp float;
uniform vec2 resolution;
uniform float time;

const float LIP = 0.70;
const float POOL = 0.20;
// What the painted scene keeps in its alpha: FRAME draws the sky, the falling and the still water itself
const float SKY = 0.0;
const float FALL = 0.25;
const float WATER = 0.5;
const float SOLID = 1.0;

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
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.0;
    a *= 0.5;
  }
  return v;
}
float bayer2(vec2 a) {
  a = floor(a);
  return fract(a.x * 0.5 + a.y * a.y * 0.75);
}
// 4x4 ordered dithering, 0 to 1
float bayer(vec2 a) {
  return bayer2(0.5 * a) * 0.25 + bayer2(a);
}

struct Season {
  vec3 skyHi; vec3 skyLo; vec3 lit; vec3 shade; vec3 leaf; vec3 leafDark; vec3 pine;
  vec3 ground; vec3 groundDark; float snow; float night;
};

Season season(float s) {
  // Winter, also the base of the night
  Season k = Season(vec3(0.44, 0.52, 0.78), vec3(0.76, 0.77, 0.90), vec3(0.74, 0.46, 0.40),
    vec3(0.40, 0.34, 0.52), vec3(0.93, 0.96, 1.0), vec3(0.55, 0.63, 0.85), vec3(0.20, 0.32, 0.36),
    vec3(0.86, 0.90, 0.99), vec3(0.55, 0.62, 0.84), 1.0, 0.0);
  if (s > 0.5 && s < 1.5) {
    k = Season(vec3(0.36, 0.50, 0.80), vec3(0.98, 0.74, 0.54), vec3(0.82, 0.48, 0.30),
      vec3(0.44, 0.30, 0.42), vec3(0.96, 0.52, 0.14), vec3(0.72, 0.20, 0.10), vec3(0.16, 0.30, 0.20),
      vec3(0.66, 0.50, 0.24), vec3(0.42, 0.30, 0.16), 0.0, 0.0);
  } else if (s > 1.5 && s < 2.5) {
    k = Season(vec3(0.24, 0.54, 0.92), vec3(0.72, 0.87, 0.98), vec3(0.86, 0.58, 0.36),
      vec3(0.40, 0.36, 0.56), vec3(0.42, 0.74, 0.26), vec3(0.14, 0.42, 0.18), vec3(0.12, 0.36, 0.20),
      vec3(0.46, 0.74, 0.28), vec3(0.24, 0.50, 0.20), 0.0, 0.0);
  } else if (s > 2.5 && s < 3.5) {
    k = Season(vec3(0.40, 0.62, 0.92), vec3(0.88, 0.91, 0.98), vec3(0.84, 0.56, 0.38),
      vec3(0.42, 0.38, 0.58), vec3(0.99, 0.72, 0.84), vec3(0.84, 0.42, 0.60), vec3(0.16, 0.40, 0.22),
      vec3(0.54, 0.80, 0.32), vec3(0.30, 0.56, 0.24), 0.0, 0.0);
  } else if (s > 3.5) {
    k.skyHi = vec3(0.02, 0.03, 0.10);
    k.skyLo = vec3(0.10, 0.13, 0.30);
    k.night = 1.0;
  }
  return k;
}

Season blend(Season a, Season b, float m) {
  return Season(mix(a.skyHi, b.skyHi, m), mix(a.skyLo, b.skyLo, m), mix(a.lit, b.lit, m),
    mix(a.shade, b.shade, m), mix(a.leaf, b.leaf, m), mix(a.leafDark, b.leafDark, m),
    mix(a.pine, b.pine, m), mix(a.ground, b.ground, m), mix(a.groundDark, b.groundDark, m),
    mix(a.snow, b.snow, m), mix(a.night, b.night, m));
}

// Screen heights from the bottom; x from the waterfall's axis, right of centre on a wide screen: the
// titles, left, sit on the darker cliff
vec2 place(vec2 fc) {
  float aspect = resolution.x / resolution.y;
  vec2 p = fc / resolution.y;
  return vec2(p.x - aspect * mix(0.5, 0.6, smoothstep(0.9, 1.4, aspect)), p.y);
}
// Half the width of the falling water, wider at its foot
float fallHalf(float y) {
  return 0.085 + 0.025 * clamp((LIP - y) / (LIP - POOL), 0.0, 1.0);
}
vec3 skyColor(float y, Season S, float dither) {
  return mix(S.skyLo, S.skyHi, floor(smoothstep(LIP - 0.05, 1.0, y) * 8.0 + dither) / 8.0);
}
vec3 nightly(vec3 c, float night) {
  return mix(c, c * vec3(0.36, 0.43, 0.76) + vec3(0.0, 0.01, 0.04), night);
}
`;

const PAINT = `
uniform float kind;

// Offset from the nearest of points jittered on a grid: leaf clumps, stones
vec2 clump(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  vec2 best = vec2(9.0);
  for (int j = -1; j <= 1; j++) {
    for (int k = -1; k <= 1; k++) {
      vec2 g = vec2(float(j), float(k));
      vec2 r = f - g - (0.15 + 0.7 * vec2(hash(i + g), hash(i + g + 7.7)));
      if (dot(r, r) < dot(best, best)) best = r;
    }
  }
  return best;
}
float seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}
// Five tones of a colour, the shadows bluer
vec3 tone(vec3 base, float l, float dither) {
  float k = floor(clamp(l, 0.0, 0.999) * 5.0 + dither - 0.5);
  if (k < 0.5) return base * vec3(0.40, 0.42, 0.56);
  if (k < 1.5) return base * vec3(0.66, 0.67, 0.76);
  if (k < 2.5) return base;
  if (k < 3.5) return min(base * 1.16 + 0.03, 1.0);
  return min(base * 1.32 + 0.08, 1.0);
}
vec3 foliage(Season S, float l, float dither) {
  float k = floor(clamp(l, 0.0, 0.999) * 5.0 + dither - 0.5);
  if (k < 0.5) return S.leafDark * vec3(0.48, 0.50, 0.62);
  if (k < 1.5) return S.leafDark;
  if (k < 2.5) return mix(S.leafDark, S.leaf, 0.55);
  if (k < 3.5) return S.leaf;
  return mix(S.leaf, vec3(1.0), 0.35);
}
float cliffTop(float x) {
  return LIP + 0.04 + 0.13 * smoothstep(0.14, 0.7, abs(x)) + 0.035 * (fbm(vec2(x * 5.0, 1.0)) - 0.5)
    + 0.008 * (noise(vec2(x * 40.0, 2.0)) - 0.5);
}
float bankLine(float x) {
  return POOL + 0.025 + 0.025 * (fbm(vec2(x * 6.0, 3.0)) - 0.5) + 0.035 * smoothstep(0.2, 0.8, abs(x));
}
// Distance from the stream's edge, negative in it
float stream(vec2 q) {
  float mid = 0.05 * sin(q.y * 10.0 + 1.0) + 0.015 * sin(q.y * 31.0);
  return abs(q.x - mid) - (0.05 + (POOL - q.y) * 0.5);
}
float branches(vec2 q, float x) {
  float b = min(min(seg(q, vec2(x - 0.002, 0.25), vec2(x - 0.10, 0.40)) - 0.004,
                    seg(q, vec2(x + 0.004, 0.29), vec2(x + 0.11, 0.43)) - 0.0038),
                min(seg(q, vec2(x, 0.33), vec2(x - 0.035, 0.52)) - 0.0035,
                    seg(q, vec2(x + 0.006, 0.35), vec2(x + 0.05, 0.52)) - 0.003));
  return min(b, min(seg(q, vec2(x - 0.06, 0.34), vec2(x - 0.15, 0.39)) - 0.0025,
                    seg(q, vec2(x + 0.07, 0.37), vec2(x + 0.16, 0.41)) - 0.0025));
}
// The bench's planks: a seat, two for the back
bool plank(vec2 b) {
  return abs(b.x) < 0.045 && ((b.y > 0.024 && b.y < 0.031) || (b.y > 0.039 && b.y < 0.045)
    || (b.y > 0.051 && b.y < 0.057));
}

vec4 picture(vec2 fc) {
  Season S = season(kind);
  vec2 q = place(fc);
  float ax = abs(q.x);
  float px = 1.0 / resolution.y;
  float aspect = resolution.x / resolution.y;
  float dither = bayer(fc);
  float grain = hash(floor(fc));
  float winter = S.snow;
  vec3 snow = vec3(0.94, 0.97, 1.0);
  vec3 snowShade = vec3(0.64, 0.71, 0.90);
  vec2 sun = vec2(-0.6, 0.8);
  vec4 o = vec4(skyColor(q.y, S, dither), SKY);

  // Far hills, hazy, whiter at their crest in winter
  float hill = LIP + 0.05 + 0.06 * fbm(vec2(q.x * 1.6 + 3.0, 7.0));
  if (q.y < hill) {
    vec3 c = mix(S.skyLo, S.pine, 0.28);
    float crest = step(hill - 0.01 - 0.012 * noise(vec2(q.x * 40.0, 1.0)), q.y);
    o = vec4(mix(c, mix(c, snow, 0.55), crest * (0.25 + 0.75 * winter)), SOLID);
  }

  // A far forest across the horizon, blue with distance
  float far = LIP + 0.016 + 0.006 * noise(vec2(q.x * 30.0, 2.0));
  for (int i = -1; i <= 1; i++) {
    float w = 0.013;
    float cell = floor(q.x / w) + float(i);
    float tx = (cell + 0.5 + (hash(vec2(cell, 21.0)) - 0.5) * 0.7) * w;
    float th = 0.022 + 0.03 * hash(vec2(cell, 22.0));
    float dy = (q.y - far + 0.004) / th;
    float dx = q.x - tx;
    if (dy > 0.0 && dy < 1.0 && abs(dx) < (1.0 - dy) * th * 0.34 + px * 0.5) {
      vec3 c = mix(S.pine, S.skyLo, 0.42) * (dx < 0.0 ? 1.1 : 0.9);
      c = mix(c, mix(snow, S.skyLo, 0.35), winter * step(0.55, fract(dy * 4.0)) * step(dx, 0.0));
      o = vec4(c, SOLID);
    }
  }
  if (q.y < far) o = vec4(mix(S.pine, S.skyLo, 0.5) * 0.85, SOLID);

  // The cliffs
  float top = cliffTop(q.x);
  float bank = bankLine(q.x);
  float d = ax - fallHalf(q.y);
  float fall = clamp((LIP - q.y) / (LIP - POOL), 0.0, 1.0);
  if (q.y < top && q.y >= bank && d > 0.0) {
    float side = step(0.0, q.x);
    // Strata of uneven thickness, a little tilted, each its own shade and lighter at its top; wide
    // buttresses running down through them, lit on their left. Ledges, cracks and joints show here and
    // there, not all along: no brickwork
    float v = q.y * 8.0 + 0.3 * q.x + 1.8 * fbm(vec2(q.x * 1.4, q.y * 0.7));
    float layer = floor(v);
    float f = fract(v);
    float u = q.x * 3.2 + 1.2 * fbm(vec2(q.y * 1.6, 5.0));
    float cu = fract(u);
    float l = 0.56 + 0.22 * (hash(vec2(layer, 7.0)) - 0.5) + 0.24 * (f - 0.5);
    l += 0.1 * (hash(vec2(floor(u), 3.0)) - 0.5) - 0.12 * (cu - 0.5);
    l += 0.14 * (fbm(vec2(q.x * 4.0, q.y * 3.0) + 9.0) - 0.5);
    float broken = step(0.3, noise(vec2(q.x * 6.0, layer * 2.3)));
    l += (0.16 * step(0.9, f) - 0.3 * step(f, 0.07)) * broken;
    // Pits and chips, a pixel or two wide
    l += 0.16 * (noise(fc * 0.45) - 0.5) + 0.06 * (grain - 0.5);
    l -= 0.26 * step(cu, 0.025) * step(0.5, noise(vec2(floor(u) * 3.1, q.y * 8.0)));
    // Dark streaks down the right cliff, where water has run
    l -= side * 0.14 * step(0.62, noise(vec2(fc.x * 0.35, q.y * 2.5)));
    // The gorge in shadow, a wedge widening downwards; darker low down
    float gorge = 1.0 - smoothstep(0.0, 0.03 + 0.22 * fall, d);
    l -= 0.36 * gorge + 0.08 * side;
    l *= 0.74 + 0.26 * smoothstep(bank, bank + 0.22, q.y);
    // Rock a little redder or greyer in places
    vec3 rock = mix(S.lit, S.shade, side) * mix(vec3(1.0), vec3(0.88, 0.8, 0.82), fbm(q * 2.5 + 3.0));
    vec3 c = tone(rock, l, dither);
    // Wet by the water
    c = mix(c, c * vec3(0.66, 0.76, 0.95), step(d, 0.01));
    // Ledges and the top: snow in winter, grass the rest of the year
    float ledge = step(0.9 - 0.07 * noise(vec2(q.x * 25.0, layer)), f) * broken
      * step(0.45, noise(vec2(q.x * 9.0, layer * 1.7)));
    float cap = step(top - 0.014 - 0.012 * noise(vec2(q.x * 25.0, 3.0)), q.y);
    vec3 grass = mix(S.pine * 1.3, S.ground, 0.5) * (0.85 + 0.3 * step(0.5, grain));
    c = mix(c, mix(snowShade, snow, step(0.35, l + 0.25 * (1.0 - side))), max(ledge, cap) * winter);
    c = mix(c, grass, max(ledge * step(0.5, noise(vec2(q.x * 40.0, layer))), cap) * (1.0 - winter));
    // Icicles near the water
    float drip = 0.16 * hash(vec2(floor(fc.x), layer));
    float icicle = step(f, drip) * step(0.55, hash(vec2(floor(fc.x / 2.0), layer + 9.0))) * step(d, 0.15);
    c = mix(c, mix(snow, snowShade, f / max(drip, 0.001)), icicle * winter);
    // Creepers hanging from the top of the right cliff, snowy in winter
    float strand = floor(fc.x / 2.0);
    float hang = (0.03 + 0.2 * hash(vec2(strand, 31.0))) * (1.0 - 0.7 * winter) * step(0.5 + 0.25 * winter, hash(vec2(strand, 32.0)))
      * step(0.42, noise(vec2(q.x * 7.0, 8.0)));
    if (side > 0.5 && q.y > top - hang && d > 0.012) {
      vec3 creeper = mix(S.pine * 1.3, S.leaf, 0.2 + 0.5 * step(0.7, grain));
      c = mix(creeper, mix(snowShade, snow, step(0.5, grain)), winter);
    }
    o = vec4(c, SOLID);
  }

  // The falling water, and the river above the lip: drawn by FRAME. Its colour here is for reflections
  if (d <= 0.0 && q.y >= bank && q.y < LIP + 0.012) o = vec4(mix(vec3(0.74, 0.86, 0.97), S.skyHi, 0.3), FALL);

  // Pines along the cliff tops, a row behind and a row in front; round trees among them on the left
  for (int row = 0; row < 2; row++) {
    float w = row == 0 ? 0.02 : 0.03;
    for (int i = -1; i <= 1; i++) {
      float cell = floor(q.x / w) + float(i);
      vec2 id = vec2(cell, float(row));
      float r1 = hash(id + 5.0);
      float r2 = hash(id + 8.0);
      float tx = (cell + 0.5 + (r1 - 0.5) * 0.6) * w;
      if (abs(tx) < fallHalf(LIP) + 0.025 || r2 < 0.12) continue;
      float th = row == 0 ? 0.035 + 0.04 * r1 : 0.05 + 0.075 * r1;
      float base = cliffTop(tx) - (row == 0 ? 0.004 : 0.016);
      float dx = q.x - tx;
      float dy = (q.y - base) / th;
      if (r2 > 0.72 && tx < 0.0) {
        vec2 r = vec2(dx, q.y - base - th * 0.5) / (th * 0.48);
        if (length(r) + 0.25 * (noise(r * 3.0 + cell) - 0.5) < 1.0) {
          vec2 c2 = clump(q * 90.0);
          o = vec4(foliage(S, 0.55 + 0.3 * dot(r, sun) + 0.6 * dot(c2, sun), dither), SOLID);
        } else if (abs(dx) < 0.003 && dy > 0.0 && dy < 0.2) {
          o = vec4(vec3(0.25, 0.16, 0.12), SOLID);
        }
      } else if (dy > 0.1 && dy < 1.0) {
        // Drooping tiers, lit on the left, a shadow under each; snow on their upper side
        float tier = fract(dy * 5.0);
        float half_ = th * 0.30 * (1.0 - dy) * (0.5 + 0.5 * (1.0 - tier)) + px * 0.6;
        if (abs(dx) < half_) {
          float l = 0.62 - 0.22 * dx / half_ - 0.3 * step(tier, 0.15) + 0.06 * (grain - 0.5);
          vec3 c = tone(S.pine, l, dither);
          c = mix(c, mix(snowShade, snow, step(dx, 0.0)), winter * step(0.62, tier) * step(dx, half_ * 0.3));
          o = vec4(c, SOLID);
        }
      } else if (dy > -0.05 && dy <= 0.1 && abs(dx) < 0.0025) {
        o = vec4(vec3(0.25, 0.16, 0.12), SOLID);
      }
    }
  }

  // The bank in front: the pool at the foot of the fall, a stream towards us, stones along them
  if (q.y < bank) {
    float pool = (length(vec2(q.x / 0.32, (q.y - POOL + 0.012) / 0.055)) - 1.0) * 0.06;
    float edge = min(pool, stream(q));
    if (edge < 0.0) {
      o = vec4(vec3(0.0), WATER);
    } else {
      float near = clamp(1.0 - q.y / POOL, 0.0, 1.0);
      // Grass in vertical strokes, longer near us
      float blade = noise(vec2(fc.x * 0.8, fc.y * (0.35 - 0.2 * near)));
      float l = 0.6 + 0.35 * (fbm(q * vec2(5.0, 16.0)) - 0.5) + 0.3 * (blade - 0.5) - 0.12 * near;
      vec3 c = tone(S.ground, l, dither);
      // Snow in smooth drifts, a few sparkles
      float drift = fbm(vec2(q.x * 3.5, q.y * 20.0));
      vec3 w = mix(snowShade, S.ground, floor(clamp(0.25 + drift - 0.15 * near, 0.0, 0.99) * 3.0 + dither) / 3.0);
      c = mix(c, mix(w, vec3(1.0), step(0.993, grain)), winter);
      // Flowers in spring and summer, fallen leaves in autumn
      float pick = hash(floor(fc) + 2.0);
      float dots = step(kind > 0.5 && kind < 1.5 ? 0.95 : 0.985, hash(floor(fc) + 0.5));
      vec3 fleck = mix(vec3(1.0, 0.95, 0.62), vec3(1.0), step(0.5, pick));
      if (kind > 2.5) fleck = mix(vec3(1.0, 0.72, 0.86), vec3(1.0), step(0.6, pick));
      if (kind < 1.5) fleck = mix(vec3(0.96, 0.52, 0.12), vec3(0.78, 0.20, 0.10), step(0.5, pick));
      c = mix(c, fleck, dots * (1.0 - winter));
      if (edge < 0.025) {
        vec2 sc = clump(q * 45.0);
        if (length(sc) < 0.4 - edge * 10.0) {
          vec3 stone = tone(mix(S.shade, vec3(0.55, 0.55, 0.6), 0.5), 0.55 + 0.9 * dot(sc, sun), dither);
          c = mix(stone, mix(snowShade, snow, step(0.2, sc.y)), winter * step(0.05, sc.y));
        }
      }
      // The tree's shadow
      float shadow = length(vec2((q.x + min(0.5, 0.25 * aspect) - 0.03) / 0.16, (q.y - 0.045) / 0.03));
      c = mix(c, c * vec3(0.62, 0.66, 0.82), step(shadow, 1.0) * 0.8);
      o = vec4(c, SOLID);
    }
  }

  // Boulders either side of the foot of the fall
  for (int i = 0; i < 2; i++) {
    vec2 r = (q - vec2((float(i) * 2.0 - 1.0) * (fallHalf(POOL) + 0.025), POOL + 0.004)) / vec2(0.05, 0.032);
    if (length(r) + 0.18 * (noise(r * 2.5 + float(i) * 7.0) - 0.5) < 1.0) {
      vec3 c = tone(mix(S.shade, vec3(0.52, 0.52, 0.58), 0.4), 0.5 + 0.45 * dot(r, sun), dither);
      c = mix(c, mix(snowShade, snow, step(0.6, r.y)), winter * step(0.35, r.y + 0.2 * (noise(r * 6.0) - 0.5)));
      o = vec4(c, SOLID);
    }
  }

  // Bushes along the bottom, away from the stream
  float bushTop = 0.035 + 0.07 * noise(vec2(q.x * 7.0, 4.0)) + 0.025 * noise(vec2(q.x * 23.0, 5.0));
  if (q.y < bushTop && stream(q) > 0.07) {
    // Rounded masses, lit on top, in small leafy tufts
    vec2 c2 = clump(q * 60.0);
    vec3 leaf = mix(S.pine * 1.5, S.ground, 0.35);
    if (kind > 0.5 && kind < 1.5) leaf = mix(S.leaf, S.leafDark, 0.4);
    leaf = mix(leaf, S.leaf, winter);
    float l = 0.35 + 7.0 * (q.y - bushTop + 0.05) + 0.4 * dot(c2, sun) + 0.2 * (fbm(q * 20.0) - 0.5);
    vec3 c = tone(leaf, l, dither);
    c = mix(c, vec3(1.0, 0.85, 0.92), step(0.94, grain) * step(2.5, kind) * (1.0 - winter));
    o = vec4(c, SOLID);
  }

  // The tree in front, on the left: a trunk flaring at its foot, branches, a crown of clumps
  float treeX = -min(0.5, 0.25 * aspect);
  float ty = q.y - 0.035;
  float mid = treeX + 0.012 * sin(ty * 9.0) - 0.008 * ty;
  float girth = mix(0.012, 0.006, clamp(ty / 0.36, 0.0, 1.0)) + 0.014 * exp(-max(ty, 0.0) * 45.0);
  float branch = branches(q, treeX);
  bool wood = (abs(q.x - mid) < girth && ty > -0.008 && ty < 0.36) || branch < 0.0;
  if (wood) {
    // Bark in streaks, lit on the left; snow along the top of the branches
    float l = 0.5 + 0.3 * (noise(vec2(fc.x * 0.6, fc.y * 0.12)) - 0.5)
      + 0.22 * step(q.x, mid - girth * 0.3) - 0.12 * step(mid + girth * 0.4, q.x);
    vec3 c = tone(vec3(0.40, 0.26, 0.19), l, dither);
    float ridge = step(branch, 0.0) * step(0.0, branches(q + vec2(0.0, 2.0 * px), treeX));
    o = vec4(mix(c, snow, ridge * winter), SOLID);
  }
  vec2 o2 = q - vec2(treeX + 0.005, 0.43);
  float crown = length(o2) - 0.105;
  crown = min(crown, length(o2 - vec2(-0.10, -0.03)) - 0.08);
  crown = min(crown, length(o2 - vec2(0.10, -0.02)) - 0.085);
  crown = min(crown, length(o2 - vec2(-0.05, 0.08)) - 0.08);
  crown = min(crown, length(o2 - vec2(0.05, 0.085)) - 0.075);
  crown = min(crown, length(o2 - vec2(-0.16, -0.07)) - 0.05);
  crown = min(crown, length(o2 - vec2(0.16, -0.06)) - 0.05);
  crown = min(crown, length(o2 - vec2(0.0, -0.075)) - 0.07);
  if (crown < 0.05) {
    // Small tufts make the rim; big clusters give the volume, dark gaps between them where branches show
    vec2 cs = clump(q * 70.0);
    crown += 0.028 * (length(cs) - 0.35) + 0.035 * (fbm(q * 12.0) - 0.5);
    if (crown < 0.0) {
      vec2 cb = clump(q * 16.0 + 0.5 * fbm(q * 8.0));
      float gap = smoothstep(0.5, 0.62, length(cb)) * (1.0 - smoothstep(-0.045, -0.012, crown));
      if (!(wood && gap > 0.5)) {
        float l = 0.56 + 0.45 * dot(cb, sun) + 0.45 * dot(cs, sun) + 0.15 * (fbm(q * 30.0) - 0.5)
          + 1.5 * dot(o2, sun) + 1.2 * crown - 0.55 * gap;
        vec3 c = foliage(S, l, dither);
        // Blossom in spring, a few yellow leaves in autumn
        c = mix(c, vec3(1.0, 0.94, 0.97), step(0.95, grain) * step(2.5, kind) * (1.0 - winter));
        c = mix(c, vec3(1.0, 0.80, 0.25), step(0.93, grain) * step(0.5, kind) * step(kind, 1.5));
        o = vec4(c, SOLID);
      }
    }
  }

  // A bench beside it, snow on its planks in winter
  vec2 b = (q - vec2(treeX - 0.17, 0.03)) / 1.4;
  float post = abs(abs(b.x) - 0.037);
  bool leg = (post < 0.004 && b.y > 0.0 && b.y < 0.024) || (post < 0.003 && b.y > 0.031 && b.y < 0.059);
  if (plank(b) || leg) {
    vec3 c = tone(vec3(0.50, 0.32, 0.20), plank(b) ? 0.62 : 0.4, dither);
    float top_ = plank(b) && !plank(b + vec2(0.0, px)) ? 1.0 : 0.0;
    o = vec4(mix(c, snow, top_ * winter), SOLID);
  }
  return o;
}

void main() {
  vec2 fc = gl_FragCoord.xy;
  Season S = season(kind);
  vec4 o = picture(fc);
  if (o.a == WATER) {
    // The scene above mirrored in the water about the far bank, darker and bluer
    float y = 2.0 * (POOL + 0.025) - place(fc).y;
    vec4 r = picture(vec2(fc.x, y * resolution.y));
    vec3 deep = mix(S.skyHi, vec3(0.12, 0.28, 0.45), 0.5);
    vec3 mirrored = r.a == SKY ? skyColor(y, S, bayer(fc)) : r.a == WATER ? deep : r.rgb;
    o.rgb = mix(deep, mirrored * vec3(0.78, 0.86, 0.95), 0.55);
  }
  gl_FragColor = vec4(nightly(o.rgb, S.night), o.a);
}`;

const FRAME = `
uniform sampler2D before;
uniform sampler2D after;
uniform float from;
uniform float to;
uniform float start;

// What falls, a pixel or a few each, on grids of cells: snow, leaves, motes of summer, petals
vec4 falling(vec2 fc, float s, float t) {
  float cell = 9.0; float speed = 1.4; float sway = 0.25; float size = 0.7; float density = 0.45;
  float flutter = 0.0;
  vec3 a = vec3(1.0); vec3 b = vec3(0.82, 0.88, 1.0);
  if (s > 0.5 && s < 1.5) {
    cell = 22.0; speed = 0.9; sway = 0.35; size = 1.2; density = 0.45; flutter = 0.6;
    a = vec3(0.98, 0.55, 0.15); b = vec3(0.80, 0.22, 0.10);
  } else if (s > 1.5 && s < 2.5) {
    cell = 26.0; speed = -0.08; sway = 0.3; size = 0.7; density = 0.3;
    a = vec3(1.0, 0.95, 0.70); b = vec3(0.90, 1.0, 0.75);
  } else if (s > 2.5 && s < 3.5) {
    cell = 16.0; speed = 0.7; sway = 0.35; size = 1.0; density = 0.45; flutter = 0.5;
    a = vec3(1.0, 0.80, 0.90); b = vec3(0.96, 0.60, 0.76);
  } else if (s > 3.5) {
    density = 0.28; a = vec3(0.62, 0.68, 0.86); b = vec3(0.45, 0.52, 0.75);
  }
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 3; i++) {
    // Three layers, the nearer ones larger and faster
    float k = float(i);
    float c = cell * (1.0 + 0.7 * k);
    vec2 g = fc / c + vec2(k * 7.3, t * speed * (1.0 + 0.6 * k));
    vec2 id = floor(g);
    if (hash(id + 3.1 * k) > density) continue;
    vec2 pos = 0.2 + 0.6 * vec2(hash(id + 1.7), hash(id + 9.2));
    pos.x += sway * sin(t * 0.9 + hash(id) * 6.28);
    vec2 dd = (fract(g) - pos) * c;
    // Leaves and petals turn as they fall
    dd.x *= 1.0 + flutter * sin(t * 4.0 + hash(id) * 6.28);
    if (length(dd) < size * (1.0 + 0.5 * k)) acc = vec4(mix(a, b, step(0.5, hash(id + 4.4))), 1.0);
  }
  return acc;
}

void main() {
  vec2 fc = gl_FragCoord.xy;
  vec2 uv = fc / resolution;
  float t = time;
  float m = smoothstep(start, start + 1.6, t);
  Season S = blend(season(from), season(to), m);
  vec4 B = texture2D(after, uv);
  vec3 col = mix(texture2D(before, uv).rgb, B.rgb, m);
  vec2 q = place(fc);
  float dither = bayer(fc);
  float px = 1.0 / resolution.y;

  if (B.a < 0.12) {
    // The sky. Clouds drifting, lit on their upper edge
    col = skyColor(q.y, S, dither);
    float drift = t * 0.004;
    float rise = 0.3 * smoothstep(0.78, 0.96, q.y) - 0.2;
    float shape = fbm(vec2(q.x * 2.2 + drift, q.y * 5.0)) + rise;
    if (shape > 0.5) {
      float above = fbm(vec2(q.x * 2.2 + drift, (q.y + 2.0 * px) * 5.0)) + rise;
      float l = 0.35 + 1.4 * (shape - 0.5) + 0.45 * step(above, 0.5);
      vec3 c = mix(mix(S.skyHi, vec3(1.0), 0.45), mix(vec3(1.0), S.skyLo, 0.12),
        floor(clamp(l, 0.0, 0.99) * 3.0 + dither) / 3.0);
      col = mix(c, mix(S.skyLo, S.skyHi, 0.3) * 1.4, S.night * 0.8);
    }
    // Night: twinkling stars, the moon and its halo
    if (S.night > 0.0) {
      vec2 cell = floor(fc);
      float star = step(0.995, hash(cell)) * (0.55 + 0.45 * sin(t * 2.0 + hash(cell + 1.0) * 20.0));
      col += star * S.night * smoothstep(LIP, 0.9, q.y);
      float moon = length(q - vec2(0.03, 0.9));
      vec3 face = vec3(0.95, 0.95, 1.0) * (1.0 - 0.15 * step(0.62, noise(q * 160.0)));
      col = mix(col, face, S.night * step(moon, 0.034));
      col += vec3(0.20, 0.25, 0.45) * S.night * step(0.034, moon)
        * floor(exp(-(moon - 0.034) * 25.0) * 3.0 + dither) / 3.0;
    }
    // Birds in spring and summer
    float birds = step(1.5, to) * step(to, 3.5) * m + step(1.5, from) * step(from, 3.5) * (1.0 - m);
    if (birds > 0.5) {
      for (int i = 0; i < 3; i++) {
        float k = float(i);
        vec2 at = vec2(mod(t * (9.0 + 3.0 * k) + k * 137.0, resolution.x + 60.0) - 30.0,
          resolution.y * (0.84 + 0.05 * k) + 4.0 * sin(t * 0.6 + k * 2.0));
        vec2 d = floor(fc) - floor(at);
        float wing = fract(t * 2.5 + k * 0.37) > 0.5 ? step(1.0, abs(d.x)) : -step(2.0, abs(d.x));
        if (abs(d.x) <= 2.0 && abs(d.y - wing) < 0.5) col = S.pine * 0.6;
      }
    }
  } else if (B.a < 0.37) {
    // Falling water: streaks sliding down, whiter at the edges, at the lip and towards the foot
    float u = q.x / fallHalf(q.y);
    float fall = clamp((LIP - q.y) / (LIP - POOL), 0.0, 1.0);
    float s = 0.5 * noise(vec2(u * 7.0 + 0.4 * sin(q.y * 9.0), q.y * 2.5 + t * 1.5))
      + 0.3 * noise(vec2(u * 19.0, q.y * 7.0 + t * 2.3))
      + 0.2 * noise(vec2(u * 41.0, q.y * 15.0 + t * 3.1));
    s += 0.28 * smoothstep(0.7, 1.0, abs(u)) + 0.3 * fall * fall
      + 0.5 * smoothstep(LIP - 0.035, LIP - 0.005, q.y) - 0.1;
    float k = floor(clamp(s, 0.0, 0.999) * 5.0 + dither * 0.9);
    vec3 deep = mix(S.skyHi, vec3(0.20, 0.36, 0.62), 0.55);
    col = deep * 0.85;
    if (k > 0.5) col = mix(deep, vec3(0.62, 0.78, 0.95), 0.5);
    if (k > 1.5) col = vec3(0.66, 0.80, 0.95);
    if (k > 2.5) col = vec3(0.84, 0.92, 1.0);
    if (k > 3.5) col = vec3(0.97, 0.99, 1.0);
    // Above the lip, the river comes calm towards it
    if (q.y > LIP) col = mix(mix(deep, vec3(0.66, 0.80, 0.95), 0.5), vec3(0.90, 0.96, 1.0),
      step(0.68, noise(vec2(q.x * 60.0, q.y * 300.0 + t * 4.0))));
    col = nightly(col, S.night);
  } else if (B.a < 0.75) {
    // Still water: the mirrored scene shivers a pixel aside, line by line
    float wob = floor(1.6 * sin(fc.y * 0.9 - t * 2.2 + 2.0 * sin(fc.x * 0.05 + t * 0.5)) + 0.5);
    vec2 aside = uv + vec2(wob / resolution.x, 0.0);
    vec4 B2 = texture2D(after, aside);
    if (abs(B2.a - WATER) < 0.12) col = mix(texture2D(before, aside).rgb, B2.rgb, m);
    // Bright ripples drifting towards us; foam where the fall lands
    float rip = noise(vec2(fc.x * 0.22, fc.y * 1.1 + t * 5.0));
    col = mix(col, nightly(mix(S.skyLo, vec3(1.0), 0.5), S.night), step(0.8, rip) * 0.7);
    float foam = exp(-pow(q.x / (fallHalf(POOL) * 1.3), 2.0) - pow((q.y - POOL + 0.012) / 0.024, 2.0));
    float froth = noise(vec2(fc.x * 0.3 + t * 2.0, fc.y * 0.5 - t * 3.0));
    col = mix(col, nightly(vec3(0.92, 0.96, 1.0), S.night), step(0.95 - 0.8 * foam, froth) * step(0.06, foam));
  }

  // Mist rising from the foot of the fall, and spray thrown up
  float e = exp(-pow(q.x / 0.3, 2.0) - pow((q.y - POOL - 0.035) / 0.12, 2.0));
  if (e > 0.02) {
    float mist = fbm(vec2(q.x * 5.0 - t * 0.08, q.y * 7.0 - t * 0.3));
    float a = smoothstep(0.32, 0.8, mist * (0.55 + 0.6 * e)) * min(1.0, e * 1.6);
    col = mix(col, nightly(vec3(0.88, 0.93, 1.0), S.night), floor(a * 4.0 + dither) / 4.0 * 0.85);
    vec2 g = fc / 5.0 - vec2(0.0, t * 2.5);
    vec2 id = floor(g);
    vec2 pos = 0.3 + 0.4 * vec2(hash(id + 5.1), hash(id + 6.2));
    if (hash(id + 7.7) < 0.3 * e && length(fract(g) - pos) < 0.2) col = nightly(vec3(0.96, 0.98, 1.0), S.night);
  }

  // What falls in the old season, then the new one: only during a change are both worked out
  if (m < 1.0) {
    vec4 a = falling(fc, from, t);
    col = mix(col, a.rgb, a.a * (1.0 - m));
  }
  if (m > 0.0) {
    vec4 b = falling(fc, to, t);
    col = mix(col, b.rgb, b.a * m);
  }

  // A little more colour and contrast, dimmed: white reaches 0.42, where white text keeps 4.5:1
  col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, 1.25);
  col = 0.42 * pow(clamp(col, 0.0, 1.0), vec3(1.25));
  gl_FragColor = vec4(col, 1.0);
}`;

/** Renders at the canvas's width and height attributes, in `initial` season. Returns null without WebGL. */
export function createWaterfall(canvas: HTMLCanvasElement, initial: number = SEASON.winter) {
  const frame = createShader(canvas, COMMON + FRAME);
  const painter = frame && createShader(canvas, COMMON + PAINT);
  if (!frame || !painter) return null;
  const { gl } = frame;
  const target = gl.createFramebuffer();
  // One painted scene per season, at the canvas's size (0 × 0: not painted yet)
  const scenes = Object.values(SEASON).map(() => ({ texture: gl.createTexture(), w: 0, h: 0 }));
  let u: Record<string, WebGLUniformLocation | null> | undefined;
  const still = prefersReducedMotion();
  let now = 0;
  let count = 0;
  let from: number = initial;
  let to: number = initial;
  let start = -99;

  const paint = (s: number) => {
    const scene = scenes[s];
    if (!u || (scene.w === canvas.width && scene.h === canvas.height)) return;
    gl.bindTexture(gl.TEXTURE_2D, scene.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      canvas.width,
      canvas.height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene.texture, 0);
    gl.useProgram(painter.program);
    gl.uniform1f(u.kind, s);
    painter.draw(0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    scene.w = canvas.width;
    scene.h = canvas.height;
  };

  const draw = (seconds: number) => {
    now = seconds;
    if (!frame.ready() || !painter.ready()) return false;
    u ??= {
      kind: gl.getUniformLocation(painter.program, 'kind'),
      ...Object.fromEntries(
        ['from', 'to', 'start', 'before', 'after'].map((n) => [
          n,
          gl.getUniformLocation(frame.program, n),
        ]),
      ),
    };
    paint(from);
    paint(to);
    // The other seasons, one a second or so, ready before they are asked for
    if (++count % 30 === 0) {
      const next = scenes.findIndex((s) => s.w !== canvas.width || s.h !== canvas.height);
      if (next >= 0) paint(next);
    }
    gl.useProgram(frame.program);
    gl.uniform1f(u.from, from);
    gl.uniform1f(u.to, to);
    gl.uniform1f(u.start, start);
    gl.uniform1i(u.before, 0);
    gl.uniform1i(u.after, 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, scenes[to].texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scenes[from].texture);
    return frame.draw(seconds);
  };

  return {
    gl,
    program: frame.program,
    ready: () => frame.ready() && painter.ready(),
    draw,
    /** Turns to this season over 1.6 s; at once without motion. */
    season(next: number) {
      if (next === to) return;
      // shortcut: a change during a transition starts from its target (a jump), fine for clicks seconds apart
      from = still ? next : to;
      to = next;
      start = now;
      if (still) draw(now);
    },
    dispose() {
      for (const s of scenes) gl.deleteTexture(s.texture);
      gl.deleteFramebuffer(target);
      painter.dispose();
      frame.dispose();
    },
  };
}
