// The logos printed on the keys (keys.py), white on nothing, 5 × 4 cells of 512 px, as a page for keys.sh to take a picture of
import { readFileSync, existsSync } from 'node:fs';
const A = new URL('../src/assets/', import.meta.url).pathname;
const SIMPLE = {
  sqldeveloper: 'oracle',
  vue: 'vuedotjs',
  nodejs: 'nodedotjs',
  godot: 'godotengine',
};
// In the order of content.ts, as in keys.py
const KEYS = [
  'sqldeveloper',
  'powerbi',
  'sharepoint',
  'neo4j',
  'html5',
  'css3',
  'javascript',
  'typescript',
  'php',
  'react',
  'vue',
  'nodejs',
  'express',
  'java',
  'python',
  'godot',
  'powerapps',
  'powerautomate',
  'git',
  'claude',
];
// Drawn again in one colour: its outline alone lost the S
const SHAREPOINT = `<svg viewBox="0 0 24 24" fill="#fff"><mask id="a"><path fill="#fff" d="M0 0h24v24H0z"/><rect x=".2" y="10.2" width="11.4" height="11.4" rx="1.8" fill="#000"/></mask><g mask="url(#a)"><g opacity=".72"><circle cx="10" cy="7" r="7"/></g><circle cx="17.2" cy="12.6" r="6" opacity=".9"/><circle cx="11.6" cy="19" r="5" opacity=".72"/></g><mask id="b"><path fill="#fff" d="M0 0h24v24H0z"/><text x="5.9" y="18.9" text-anchor="middle" font-family="Arial" font-weight="700" font-size="8.6" fill="#000">S</text></mask><rect x="1.1" y="11.1" width="9.6" height="9.6" rx="1.1" mask="url(#b)"/></svg>`;
const cell = (k) => {
  if (k === 'sharepoint') return SHAREPOINT;
  const f = `${A}keys/${SIMPLE[k] ?? k}.svg`;
  if (existsSync(f))
    return `<svg viewBox="0 0 24 24"><path fill="#fff" d="${readFileSync(f, 'utf8').match(/ d="([^"]+)"/)[1]}"/></svg>`;
  const b = readFileSync(`${A}logos/${k}.svg`).toString('base64');
  // Logos in several shades (Microsoft's): the darker, the more see-through. Filled in, they were white blots
  return k !== 'java'
    ? `<img style="filter:url(#l)" src="data:image/svg+xml;base64,${b}">`
    : `<i style="-webkit-mask:url(data:image/svg+xml;base64,${b}) center/contain no-repeat"></i>`;
};
console.log(
  `<style>body{margin:0;display:grid;grid-template-columns:repeat(5,512px);grid-auto-rows:512px}body>*{width:512px;height:512px;display:block}i{background:#fff}svg.f{position:absolute;width:0}</style>${KEYS.map(cell).join('')}<svg class="f"><filter id="l" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .3 1 .1 .02 0"/></filter></svg>`,
);
