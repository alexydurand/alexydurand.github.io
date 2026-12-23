import type { ReactNode } from 'react';

// The one-colour Simple Icons glyphs, as paths: drawn in white inside the SVG
const RAW = import.meta.glob<string>('../assets/keys/*.svg', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const paths = (name: string) =>
  [...RAW[`../assets/keys/${name}.svg`].matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);

function Box({
  x,
  y,
  w,
  h,
  title,
  lines = [],
  logos = [],
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  lines?: string[];
  logos?: string[];
  children?: ReactNode;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} className="fill-surface stroke-white/15" />
      {logos.map((name, i) => (
        <g
          key={name}
          transform={`translate(${x + 16 + i * 24} ${y + 15}) scale(0.75)`}
          className="fill-white"
        >
          {paths(name).map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      ))}
      <text
        x={x + 16 + logos.length * 24}
        y={y + 30}
        className="fill-white text-[16px] font-semibold"
      >
        {title}
      </text>
      {lines.map((line, i) => (
        <text key={line} x={x + 16} y={y + 56 + i * 18} className="fill-white/60 text-[13px]">
          {line}
        </text>
      ))}
      {children}
    </g>
  );
}

function Chip({
  x,
  y,
  w,
  title,
  line,
}: {
  x: number;
  y: number;
  w: number;
  title: string;
  line: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={42} rx={8} className="fill-white/5 stroke-white/10" />
      <text x={x + 10} y={y + 17} className="fill-white text-[13.5px] font-semibold">
        {title}
      </text>
      <text x={x + 10} y={y + 33} className="fill-white/55 text-[12px]">
        {line}
      </text>
    </g>
  );
}

const Arrow = ({ d, both }: { d: string; both?: boolean }) => (
  <path
    d={d}
    markerEnd="url(#pv-head)"
    markerStart={both ? 'url(#pv-head)' : undefined}
    className="stroke-aurora fill-none stroke-[1.6]"
  />
);

const Label = ({
  x,
  y,
  end,
  children,
}: {
  x: number;
  y: number;
  end?: boolean;
  children: string;
}) => (
  <text x={x} y={y} textAnchor={end ? 'end' : undefined} className="fill-aurora text-[12px]">
    {children}
  </text>
);

const Head = () => (
  <defs>
    <marker
      id="pv-head"
      viewBox="0 0 10 10"
      refX={8}
      refY={5}
      markerWidth={7}
      markerHeight={7}
      orient="auto-start-reverse"
    >
      <path d="M0 0 10 5 0 10z" className="fill-aurora" />
    </marker>
  </defs>
);

const SUPABASE = [
  { title: 'PostgreSQL', line: '6 tables protégées' },
  { title: 'Auth', line: 'un seul compte' },
  { title: 'Storage', line: 'photos des objets' },
  { title: 'Edge Function', line: 'bouton Actualiser' },
];

const Supabase = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => {
  const cw = (w - 40) / 2;
  return (
    <Box x={x} y={y} w={w} h={h} title="Supabase" logos={['supabase']}>
      {SUPABASE.map((c, i) => (
        <Chip
          key={c.title}
          x={x + 16 + (i % 2) * (cw + 8)}
          y={y + 50 + Math.floor(i / 2) * 48}
          w={cw}
          {...c}
        />
      ))}
    </Box>
  );
};

const ACTIONS = [
  'Chaque nuit à 3 h 23, garde les prix',
  'de ma collection et la valeur du jour ;',
  'si échec, ceux de la veille restent',
];

/** How PokéValeur is put together, in its project's details. Not on a phone: its words would be too small. */
export default function PokeValeurMap() {
  return (
    <svg aria-hidden viewBox="0 0 600 760" className="mt-8 w-full max-md:hidden">
      <Head />
      <text x={250} y={24} className="fill-white/40 text-[11px] tracking-[0.12em]">
        SOURCES DE PRIX
      </text>
      <Box
        x={250}
        y={36}
        w={158}
        h={80}
        title="Cardmarket"
        lines={['Prix publics', '80 000 produits']}
      />
      <Box
        x={422}
        y={36}
        w={158}
        h={80}
        title="TCGdex"
        lines={['Numéro Cardmarket', 'de chaque carte']}
      />
      <Arrow d="M329 116v96" />
      <Arrow d="M501 116v96" />
      <Label x={415} y={168} end>
        lit chaque nuit
      </Label>

      <Box
        x={20}
        y={220}
        w={150}
        h={128}
        title="Dépôt GitHub"
        logos={['git']}
        lines={['Code de l’app', 'Branche backups']}
      />
      <Box
        x={250}
        y={220}
        w={330}
        h={128}
        title="GitHub Actions"
        logos={['githubactions']}
        lines={ACTIONS}
      />
      <Arrow d="M170 252h78" />
      <Label x={190} y={244}>
        code
      </Label>
      <Arrow d="M250 296h-78" />
      <Label x={177} y={316}>
        sauvegarde
      </Label>
      <Label x={177} y={331}>
        du dimanche
      </Label>

      <Arrow d="M330 348v64" />
      <Label x={340} y={384}>
        écrit les prix
      </Label>
      <Arrow d="M520 412v-62" />
      <Label x={530} y={384}>
        relance
      </Label>
      <Supabase x={250} y={418} w={330} h={160} />

      <Arrow d="M100 348v294" />
      <Label x={110} y={490}>
        push sur main
      </Label>
      <Label x={110} y={505}>
        déploiement
      </Label>
      <Box
        x={20}
        y={648}
        w={150}
        h={96}
        title="Cloudflare"
        lines={['Pages : héberge', 'l’application']}
      />
      <Arrow d="M170 696h78" />
      <Label x={214} y={688} end>
        sert
      </Label>

      <Arrow d="M330 580v62" both />
      <Label x={340} y={616}>
        collection et prix
      </Label>
      <Arrow d="M520 642v-62" />
      <Label x={530} y={616}>
        Actualiser
      </Label>
      <Box
        x={250}
        y={648}
        w={330}
        h={96}
        title="PWA · iPhone et Mac"
        logos={['react', 'typescript']}
        lines={['Tableau de bord, courbes de valeur', 'Scan d’une carte par photo (Tesseract.js)']}
      />
    </svg>
  );
}
