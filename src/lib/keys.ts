const ICONS = import.meta.glob<string>('../assets/keys/*.svg', { eager: true, query: '?raw', import: 'default' }); // prettier-ignore
const LOGOS = import.meta.glob<string>('../assets/logos/*.svg', { eager: true, import: 'default' });
// Tool logo (Devicon name) → its one-colour Simple Icons glyph, where one exists; else the Devicon
// logo's silhouette (the mask only keeps its shape); else none, and the key carries the tool's name
const SIMPLE: Record<string, string> = {
  sqldeveloper: 'oracle',
  vue: 'vuedotjs',
  nodejs: 'nodedotjs',
  godot: 'godotengine',
};

/**
 * The logo drawn on a tool's key (Keycap), if it has one: the path of its glyph (24 × 24), or else the file of its logo, to
 * be used as a mask. A path wherever possible: a mask is slow to draw, and twenty of them at once froze the scroll.
 */
export const keyGlyph = (logo?: string): { path?: string; file?: string } | undefined => {
  if (!logo) return;
  const path = ICONS[`../assets/keys/${SIMPLE[logo] ?? logo}.svg`]?.match(/ d="([^"]+)"/)?.[1];
  const file = LOGOS[`../assets/logos/${logo}.svg`];
  return path || file ? { path, file } : undefined;
};

// Light keys get a dark glyph
export const LIGHT_KEYS = new Set([
  'powerbi',
  'javascript',
  'react',
  'pinia',
  'supabase',
  'tailwindcss',
  'gsap',
]);
