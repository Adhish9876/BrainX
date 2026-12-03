import Link from 'next/link';
import { ArrowDown, ArrowRight, House } from 'lucide-react';
import Reveal from '@/components/home/Reveal';
import type { Research } from '@/lib/types';

interface DiagramSlide {
  id: string;
  title: string;
  caption: string;
  image?: string;
  diagramIndex: number;
}

function cleanDescription(text: string): string {
  return text.replace(/^\[Placeholder research theme\]\s*/i, '').trim();
}

function cleanTags(tags: string[]): string[] {
  const filtered = tags.filter((t) => t.toLowerCase() !== 'placeholder');
  return filtered.length > 0 ? filtered : tags;
}

/* Each theme gets its own picture, drawn the way the work actually looks rather than as a generic dashboard:
   a chart-recorder printout for BCI, a printed emotion map for affective computing, the view inside a headset for biofeedback. */

const INK = '#1b1d22';
const HAND = { fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic' } as const;

/** Repeatable pseudo-random numbers, so the server and the browser draw the same traces. */
function rand(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * One EEG channel that repeats every `len` pixels (so it can scroll forever): a rhythm of `mu` cycles, slower drift and
 * smoothed noise. `erd` dims the rhythm between two x positions, the way the mu rhythm drops when a movement is imagined.
 */
function eegTrace(seed: number, len: number, y: number, amp: number, mu: number, erd?: [number, number]): string {
  const n = Math.round(len / 2);
  const raw = Array.from({ length: n }, (_, k) => rand(seed * 1000 + k) - 0.5);
  const noise = raw.map((_, k) => (raw[(k - 1 + n) % n] + 2 * raw[k] + raw[(k + 1) % n]) / 4);
  const pts: string[] = [];
  for (let i = 0; i <= n * 2; i++) {
    const k = i % n;
    const t = (k / n) * Math.PI * 2;
    let m = 1;
    if (erd) {
      const x = k * 2;
      if (x > erd[0] && x < erd[1]) m = 1 - 0.72 * Math.sin(((x - erd[0]) / (erd[1] - erd[0])) * Math.PI) ** 2;
    }
    const v = m * (0.6 * Math.sin(t * mu + seed) + 0.2 * Math.sin(t * (mu * 2 + 5) + seed * 2)) + 0.3 * Math.sin(t * 3 + seed) + 1.3 * noise[k];
    pts.push(`${i ? 'L' : 'M'}${i * 2} ${(y + v * amp).toFixed(1)}`);
  }
  return pts.join('');
}

/** Scene 1, BCI: a chart-recorder printout scrolling past, with the cue marked and the mu drop circled by hand. */
function BciScene() {
  const len = 700;
  const rows = [
    { name: 'Fz', y: 125, seed: 1, erd: undefined },
    { name: 'C3', y: 200, seed: 2, erd: undefined },
    { name: 'Cz', y: 275, seed: 3, erd: undefined },
    { name: 'C4', y: 350, seed: 4, erd: [130, 330] as [number, number] },
    { name: 'Pz', y: 425, seed: 5, erd: undefined },
  ];
  const cue = 110;
  const marks = (dx: number) => (
    <g key={dx} transform={`translate(${dx} 0)`}>
      <line x1={cue} y1="70" x2={cue} y2="470" stroke="#b3261e" strokeWidth="1.4" strokeDasharray="6 5" />
      <text x={cue + 8} y="86" fill="#b3261e" fontSize="17" style={HAND}>
        cue: imagine left hand
      </text>
      <path
        d="M140 352 C150 322 330 318 338 344 C346 372 170 384 146 362 C134 350 152 330 196 326"
        fill="none"
        stroke="#1f4fd1"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <text x="262" y="402" fill="#1f4fd1" fontSize="17" style={HAND}>
        mu rhythm drops here
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full" role="img" aria-label="An EEG printout scrolling past: after the cue to imagine a left-hand movement, the rhythm over C4 drops">
      <defs>
        <pattern id="bci-grid-s" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0 H0 V10" fill="none" stroke="#e3a99b" strokeOpacity="0.35" strokeWidth="0.6" />
        </pattern>
        <pattern id="bci-grid-l" width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="url(#bci-grid-s)" />
          <path d="M50 0 H0 V50" fill="none" stroke="#d98576" strokeOpacity="0.5" strokeWidth="1" />
        </pattern>
        <clipPath id="bci-paper">
          <rect x="80" y="40" width="700" height="440" />
        </clipPath>
      </defs>

      <rect width="800" height="500" fill="#f5efe0" />
      <g clipPath="url(#bci-paper)">
        <g>
          <animateTransform attributeName="transform" type="translate" from="80 0" to={`${80 - len} 0`} dur="16s" repeatCount="indefinite" />
          <rect x="0" y="40" width={len * 2} height="440" fill="url(#bci-grid-l)" />
          {rows.map((r) => (
            <path key={r.name} d={eegTrace(r.seed, len, r.y, 13, 46, r.erd)} fill="none" stroke={INK} strokeWidth="1.25" strokeLinejoin="round" />
          ))}
          {marks(0)}
          {marks(len)}
        </g>
      </g>

      {/* the margin of the printout: channel names, the pens, a calibration mark */}
      <rect x="0" y="0" width="80" height="500" fill="#f5efe0" />
      <line x1="80" y1="40" x2="80" y2="480" stroke={INK} strokeOpacity="0.5" />
      {rows.map((r) => (
        <g key={r.name}>
          <text x="22" y={r.y + 6} fill={INK} fontSize="18" fontWeight="700" fontFamily="ui-monospace, monospace">
            {r.name}
          </text>
          <path d={`M792 ${r.y - 6} L778 ${r.y} L792 ${r.y + 6} Z`} fill={INK} />
        </g>
      ))}
      <g transform="translate(640 462)" fill="none" stroke={INK} strokeWidth="1.4">
        <path d="M0 0 V-25 M0 0 H100" />
        <text x="6" y="-12" fill={INK} stroke="none" fontSize="12" fontFamily="ui-monospace, monospace">
          50µV
        </text>
        <text x="74" y="13" fill={INK} stroke="none" fontSize="12" fontFamily="ui-monospace, monospace">
          1 s
        </text>
      </g>
    </svg>
  );
}

/** Scene 2, affective computing: a two-colour print of a scalp map beside the valence–arousal circle, a mood drifting round it. */
function AffectScene() {
  const words: [string, number][] = [
    ['excited', 50],
    ['happy', 15],
    ['content', -25],
    ['calm', -70],
    ['tired', -115],
    ['sad', -160],
    ['upset', 160],
    ['tense', 115],
  ];
  const mood = 'M70 -55 C110 -20 95 30 60 55 C25 80 -35 70 -60 40 C-90 5 -75 -45 -40 -70 C-5 -95 40 -85 70 -55 Z';
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full" role="img" aria-label="A scalp map of frontal activity beside a circle of emotions, with a mood point moving between them">
      <defs>
        <filter id="aff-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id="aff-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.08 0" />
        </filter>
        <clipPath id="aff-head">
          <circle r="120" />
        </clipPath>
      </defs>

      <rect width="800" height="500" fill="#24305e" />

      {/* scalp map, seen from above */}
      <g transform="translate(200 255)">
        <path d="M-16 -118 L0 -140 L16 -118" fill="#f3e9d6" />
        <ellipse cx="-122" cy="0" rx="10" ry="22" fill="#f3e9d6" />
        <ellipse cx="122" cy="0" rx="10" ry="22" fill="#f3e9d6" />
        <circle r="120" fill="#f3e9d6" />
        <g clipPath="url(#aff-head)" filter="url(#aff-soft)" style={{ mixBlendMode: 'multiply' }}>
          <circle cx="-48" cy="-62" r="56" fill="#ff6f91">
            <animate attributeName="opacity" values="0.35;0.95;0.35" dur="7s" repeatCount="indefinite" />
          </circle>
          <circle cx="48" cy="-62" r="56" fill="#ffc23f">
            <animate attributeName="opacity" values="0.95;0.35;0.95" dur="7s" repeatCount="indefinite" />
          </circle>
          <circle cx="0" cy="60" r="70" fill="#7fb2ff" opacity="0.55" />
        </g>
        <g fill="none" stroke="#24305e" strokeOpacity="0.28" strokeWidth="1">
          <ellipse cx="-48" cy="-60" rx="34" ry="28" />
          <ellipse cx="-48" cy="-60" rx="58" ry="48" />
          <ellipse cx="48" cy="-60" rx="34" ry="28" />
          <ellipse cx="48" cy="-60" rx="58" ry="48" />
          <ellipse cx="0" cy="62" rx="64" ry="42" />
        </g>
        {[[-48, -62], [48, -62], [0, -20], [-70, 10], [70, 10], [0, 40], [-40, 75], [40, 75]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#24305e" />
        ))}
        <text y="168" textAnchor="middle" fill="#f3e9d6" fontSize="19" style={HAND}>
          left vs right frontal activity
        </text>
      </g>

      {/* the circle of feelings */}
      <g transform="translate(565 245)">
        <circle r="152" fill="none" stroke="#f3e9d6" strokeOpacity="0.85" strokeWidth="1.6" />
        <circle r="150" fill="none" stroke="#ff6f91" strokeOpacity="0.6" strokeWidth="1.6" transform="translate(3 2)" />
        <path d="M-152 0 H152 M0 -152 V152" stroke="#f3e9d6" strokeOpacity="0.3" strokeDasharray="3 6" />
        {words.map(([w, deg]) => {
          const r = 112;
          const x = Math.cos((deg * Math.PI) / 180) * r;
          const y = -Math.sin((deg * Math.PI) / 180) * r;
          return (
            <text key={w} x={x.toFixed(1)} y={(y + 6).toFixed(1)} textAnchor="middle" fill="#f3e9d6" fontSize="18" style={HAND}>
              {w}
            </text>
          );
        })}
        <g fill="#f3e9d6" fillOpacity="0.55" fontSize="11" fontFamily="ui-monospace, monospace" letterSpacing="1.5">
          <text y="-164" textAnchor="middle">HIGH AROUSAL</text>
          <text y="176" textAnchor="middle">LOW AROUSAL</text>
          <text x="146" y="-8" textAnchor="end">PLEASANT</text>
          <text x="-146" y="-8">UNPLEASANT</text>
        </g>
        <path id="aff-mood" d={mood} fill="none" stroke="#f3e9d6" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="2 6" />
        <circle r="8" fill="#ff6f91" transform="translate(3 2)">
          <animateMotion dur="12s" repeatCount="indefinite">
            <mpath href="#aff-mood" />
          </animateMotion>
        </circle>
        <circle r="8" fill="#ffc23f">
          <animateMotion dur="12s" repeatCount="indefinite">
            <mpath href="#aff-mood" />
          </animateMotion>
        </circle>
      </g>

      <rect width="800" height="500" filter="url(#aff-grain)" />
    </svg>
  );
}

/** Scene 3, immersive biofeedback: looking through a headset at a lake whose sun rises and sets with the breath. */
function LoopScene() {
  const lens =
    'M205 62 H595 A150 150 0 0 1 745 212 V298 A140 140 0 0 1 605 438 H522 Q478 438 458 398 Q400 322 342 398 Q322 438 278 438 H195 A140 140 0 0 1 55 298 V212 A150 150 0 0 1 205 62 Z';
  const breath = { dur: '8s', repeatCount: 'indefinite', calcMode: 'spline', keyTimes: '0;0.5;1', keySplines: '0.45 0 0.55 1;0.45 0 0.55 1' } as const;
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full" role="img" aria-label="The view inside a VR headset: a lake at dusk whose sun rises as you breathe in and sets as you breathe out, with your heart rate shown">
      <defs>
        <clipPath id="vr-lens">
          <path d={lens} />
        </clipPath>
        <linearGradient id="vr-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f2a55" />
          <stop offset="0.45" stopColor="#6a5a9c" />
          <stop offset="0.72" stopColor="#f19f7c" />
        </linearGradient>
        <linearGradient id="vr-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e79a7e" />
          <stop offset="1" stopColor="#2b2a55" />
        </linearGradient>
        <radialGradient id="vr-vignette" cx="0.5" cy="0.5" r="0.62">
          <stop offset="0.7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
      </defs>

      <rect width="800" height="500" fill="#15171c" />
      <rect x="0" y="222" width="70" height="56" rx="10" fill="#23262e" />
      <rect x="730" y="222" width="70" height="56" rx="10" fill="#23262e" />

      <g clipPath="url(#vr-lens)">
        <rect width="800" height="500" fill="url(#vr-sky)" />
        <circle cx="400" r="70" fill="#ffd9a6" opacity="0.25">
          <animate attributeName="cy" values="300;228;300" {...breath} />
        </circle>
        <circle cx="400" r="38" fill="#ffe2b5">
          <animate attributeName="cy" values="300;228;300" {...breath} />
        </circle>
        <path d="M40 300 L170 210 L250 262 L330 196 L430 280 L520 214 L640 286 L760 230 V330 H40 Z" fill="#8a78b4" />
        <path d="M40 330 L120 270 L210 312 L300 258 L400 318 L470 286 L560 322 L660 268 L760 318 V340 H40 Z" fill="#4c4583" />
        <rect x="40" y="330" width="720" height="120" fill="url(#vr-lake)" />
        <ellipse cx="400" cy="352" rx="46" ry="5" fill="#ffe2b5" opacity="0.7">
          <animate attributeName="rx" values="30;62;30" {...breath} />
        </ellipse>
        {[370, 388, 406].map((y, i) => (
          <line key={y} x1={400 - 90 + i * 20} y1={y} x2={400 + 90 - i * 20} y2={y} stroke="#ffe2b5" strokeOpacity={0.45 - i * 0.12} strokeWidth="3" strokeLinecap="round">
            <animate attributeName="x1" values={`${330 + i * 20};${290 + i * 20};${330 + i * 20}`} {...breath} />
            <animate attributeName="x2" values={`${470 - i * 20};${510 - i * 20};${470 - i * 20}`} {...breath} />
          </line>
        ))}
        <text x="400" y="128" textAnchor="middle" fill="#fdf1e2" fontSize="28" style={HAND}>
          breathe in…
          <animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;0.42;0.5;0.92;1" dur="8s" repeatCount="indefinite" />
        </text>
        <text x="400" y="128" textAnchor="middle" fill="#fdf1e2" fontSize="28" style={HAND} opacity="0">
          and out
          <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.42;0.5;0.92;1" dur="8s" repeatCount="indefinite" />
        </text>
        <g transform="translate(118 368)">
          <rect width="150" height="44" rx="22" fill="#fdf8f1" fillOpacity="0.9" />
          <path d="M28 18 a6 6 0 0 1 12 0 a6 6 0 0 1 12 0 q0 8 -12 16 q-12 -8 -12 -16 Z" fill="#e2553f">
            <animate attributeName="opacity" values="1;0.55;1" dur="0.9s" repeatCount="indefinite" />
          </path>
          <text x="62" y="28" fill="#2b2a55" fontSize="16" fontWeight="700" fontFamily="ui-monospace, monospace">
            68 bpm
          </text>
        </g>
        <rect width="800" height="500" fill="url(#vr-vignette)" />
      </g>
      <path d={lens} fill="none" stroke="#2c3039" strokeWidth="12" />
    </svg>
  );
}

function ThemeScene({ variant }: { variant: number }) {
  const v = variant % 3;
  if (v === 0) return <BciScene />;
  if (v === 1) return <AffectScene />;
  return <LoopScene />;
}

const PLACEHOLDER_TINT = 'bg-[linear-gradient(135deg,#1c2433,#2a1f1b)]';

function Photo({ src, className, tone }: { src?: string; className?: string; tone?: 'mono' | 'colour' }) {
  if (!src) return <div aria-hidden="true" className={`${PLACEHOLDER_TINT} ${className ?? ''}`} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      className={`object-cover ${tone === 'mono' ? 'grayscale' : ''} ${className ?? ''}`}
    />
  );
}

export default function ResearchShowcase({ research, photos = [] }: { research: Research[]; photos?: string[] }) {
  const themes: DiagramSlide[] =
    research.length > 0
      ? research.map((item, idx) => ({
          id: item.id,
          title: item.title,
          caption: cleanDescription(item.description),
          image: item.image || undefined,
          diagramIndex: idx,
        }))
      : [
          {
            id: 'default-1',
            title: 'Brain–Computer Interfaces',
            caption: 'Decoding imagined speech and motor intent from non-invasive brain signals.',
            diagramIndex: 0,
          },
        ];

  return (
    <div className="relative isolate bg-white">
      {/* ── Hero: dark photo, heavy type, one photo breaking out of the frame ── */}
      <section aria-labelledby="research-hero-heading" className="-mt-16 sm:-mt-20 md:-mt-24 relative z-10 bg-[#111318] pt-16 sm:pt-20 md:pt-24 text-white lg:h-[30rem]">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <Photo src={photos[0]} tone="mono" className="h-full w-full opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111318] via-[#111318]/70 to-transparent" />
        </div>

        <div className="shell relative flex h-full flex-col justify-start gap-6 pb-12 pt-4 lg:gap-8 lg:pb-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-white/85">
            <Link href="/" aria-label="Home" className="hover:text-white">
              <House className="h-4 w-4" aria-hidden />
            </Link>
            <span aria-hidden="true" className="text-white/50">/</span>
            <span>Research</span>
          </nav>

          <div className="max-w-3xl lg:max-w-[60%]">
            <p className="bx-heavy text-lg uppercase text-[#ff5a2c] sm:text-xl">What we study</p>
            <h1
              id="research-hero-heading"
              className="bx-heavy mt-3 text-[2.9rem] leading-[1.02] sm:text-[3.6rem] lg:text-[4.3rem]"
            >
              Reading the brain, building with&nbsp;it.
            </h1>
          </div>
        </div>

        {/* A colour photo that hangs over the edge of the hero */}
      </section>

      {/* ── Statement ───────────────────────────────────────────────────── */}
      <section className="shell pb-12 pt-8 md:pb-16 md:pt-10">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <div className="aspect-[4/5] w-full overflow-hidden border-[3px] border-[#15171c] bg-[#111318]">
              <Photo src={photos[1] ?? photos[0]} tone="colour" className="h-full w-full" />
            </div>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-7">
            <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#1f63d1]">In short</p>
            <p className="mt-4 max-w-2xl border-l-[5px] border-[#ff5a2c] pl-6 text-[1.6rem] font-semibold leading-[1.3] tracking-[-0.015em] text-[#15171c] sm:text-[2.1rem]">
              We read brain dynamics and physiological signals, then build the{' '}
              <span className="text-[#1f63d1]">interfaces</span> that act on them.
            </p>

            <ol className="mt-10 border-t-2 border-[#15171c]">
              {themes.map((item, i) => (
                <li key={item.id} className="border-b border-[#15171c]/20">
                  <a
                    href={`#theme-${item.id}`}
                    className="group flex items-center gap-5 py-4 transition-colors hover:bg-[#f3f5f9] sm:px-2"
                  >
                    <span className="font-mono text-sm font-bold text-[#ff5a2c]">{String(i + 1).padStart(2, '0')}</span>
                    <span className="flex-1 text-base font-bold text-[#15171c] sm:text-lg">{item.title}</span>
                    <ArrowDown className="h-5 w-5 text-[#15171c] transition-transform group-hover:translate-y-0.5 group-hover:text-[#ff5a2c]" aria-hidden />
                  </a>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* ── Themes: one hard-edged band each, alternating dark and white ── */}
      <div id="themes" className="scroll-mt-24">
        {themes.map((item, index) => {
          const dark = index % 2 === 0;
          const flip = index % 2 === 1;
          const tags = cleanTags(research[index]?.tags ?? []).slice(0, 4);
          return (
            <section
              key={item.id}
              id={`theme-${item.id}`}
              aria-labelledby={`theme-${item.id}-title`}
              className={`${dark ? 'bg-[#111318] text-white' : 'bg-white text-[#15171c]'}`}
            >
              <div className="shell grid items-center gap-10 py-16 md:py-24 lg:grid-cols-12 lg:gap-16">
                <Reveal className={`lg:col-span-5 ${flip ? 'lg:order-2' : ''}`}>
                  <p
                    aria-hidden="true"
                    className="bx-heavy text-[4.5rem] leading-none text-transparent sm:text-[6rem]"
                    style={{ WebkitTextStroke: `2px ${dark ? 'rgba(255,255,255,0.35)' : 'rgba(21,23,28,0.28)'}` }}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h2 id={`theme-${item.id}-title`} className="bx-heavy mt-4 text-[1.9rem] leading-[1.08] sm:text-[2.5rem]">
                    {item.title}
                  </h2>
                  <p className={`mt-5 max-w-md text-base leading-relaxed ${dark ? 'text-white/75' : 'text-[#424245]'}`}>
                    {item.caption}
                  </p>
                  {tags.length > 0 ? (
                    <ul className="mt-6 flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <li
                          key={tag}
                          className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] ${
                            dark ? 'border-white/40 text-white' : 'border-[#15171c] text-[#15171c]'
                          }`}
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </Reveal>

                <Reveal delay={0.1} className={`lg:col-span-7 ${flip ? 'lg:order-1' : ''}`}>
                  <div
                    className={`aspect-[8/5] w-full overflow-hidden ${
                      dark
                        ? 'shadow-[10px_10px_0_#3b7bff] ring-1 ring-white/15'
                        : 'shadow-[10px_10px_0_#ff5a2c]'
                    }`}
                  >
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.title} className="h-full w-full bg-white object-contain" />
                    ) : (
                      <ThemeScene variant={item.diagramIndex} />
                    )}
                  </div>
                </Reveal>
              </div>
            </section>
          );
        })}
      </div>

      {/* ── Closing call ─────────────────────────────────────────────────── */}
      <section className="bg-[#1f63d1] text-white">
        <div className="shell flex flex-col items-start justify-between gap-8 py-14 md:flex-row md:items-center md:py-20">
          <p className="bx-heavy max-w-2xl text-[1.9rem] leading-[1.1] sm:text-[2.8rem]">
            Want to work on this with us?
          </p>
          <Link
            href="/team"
            className="group flex items-center gap-10 border-l-[5px] border-[#ff5a2c] bg-white py-4 pl-6 pr-6 text-[#15171c] transition-colors hover:bg-[#15171c] hover:text-white"
          >
            <span className="bx-heavy text-lg uppercase">Meet the team</span>
            <ArrowRight className="h-6 w-6" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
