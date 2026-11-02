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

const BLUE = '#6b9bff';
const ORANGE = '#ff7a4d';

/** A looping trace: `cycles` whole waves per `len`, so sliding it by one `len` repeats seamlessly */
function wavePath(cycles: number, amp: number, len: number, y: number, x0: number): string {
  const pts: string[] = [];
  for (let i = 0; i <= len * 2; i += 3) {
    const a = (i / len) * Math.PI * 2 * cycles;
    const v = Math.sin(a) + 0.3 * Math.sin(a * 3 + 1);
    pts.push(`${i === 0 ? 'M' : 'L'}${(x0 + i).toFixed(1)} ${(y + v * amp).toFixed(1)}`);
  }
  return pts.join(' ');
}

function Flow({ len, dur }: { len: number; dur: number }) {
  return (
    <animateTransform
      attributeName="transform"
      type="translate"
      from="0 0"
      to={`${-len} 0`}
      dur={`${dur}s`}
      repeatCount="indefinite"
    />
  );
}

const SCENE_TEXT = 'font-mono text-[15px] uppercase tracking-[0.1em]';

/** Scene 1: scalp electrodes -> live channels -> decoder network -> intent */
function BciScene() {
  const electrodes: [number, number, boolean][] = [
    [-30, -76, false], [30, -76, false],
    [-52, -40, false], [0, -42, false], [52, -40, false],
    [-62, 0, true], [0, 0, false], [62, 0, true],
    [-52, 40, false], [0, 42, false], [52, 40, false],
    [-30, 76, false], [30, 76, false],
  ];
  const rows = [190, 232, 274, 316];
  const out = [
    { label: 'Left hand', y: 196, w: [26, 110, 40, 26], d: 6 },
    { label: 'Right hand', y: 250, w: [120, 40, 70, 120], d: 7.5 },
    { label: 'Rest', y: 304, w: [20, 30, 24, 20], d: 5 },
  ];
  const layers = [
    [200, 232, 264, 296],
    [190, 222, 254, 286, 318],
    [214, 250, 286],
  ];
  return (
    <svg viewBox="0 100 800 300" className="h-full w-full" role="img" aria-label="EEG electrodes feeding a decoder that outputs movement intent">
      <defs>
        <clipPath id="bci-clip"><rect x="250" y="160" width="190" height="180" /></clipPath>
      </defs>

      {/* scalp */}
      <g transform="translate(130 250)">
        <circle r="96" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.5" />
        <path d="M-14 -94 L0 -112 L14 -94" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.5" />
        <path d="M-96 -12 q-10 12 0 24 M96 -12 q10 12 0 24" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.5" />
        {electrodes.map(([x, y, hot], i) => (
          <g key={i}>
            {hot ? (
              <circle cx={x} cy={y} r="5" fill="none" stroke={ORANGE} strokeWidth="1.5">
                <animate attributeName="r" values="5;26" dur="2.4s" begin={`${i * 0.2}s`} repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.9;0" dur="2.4s" begin={`${i * 0.2}s`} repeatCount="indefinite" />
              </circle>
            ) : null}
            <circle cx={x} cy={y} r="4.5" fill={hot ? ORANGE : BLUE} fillOpacity={hot ? 1 : 0.55}>
              {!hot ? (
                <animate attributeName="fill-opacity" values="0.3;0.9;0.3" dur={`${2.2 + (i % 4) * 0.5}s`} repeatCount="indefinite" />
              ) : null}
            </circle>
          </g>
        ))}
      </g>

      {/* channels */}
      <g clipPath="url(#bci-clip)" fill="none" strokeWidth="1.6" strokeLinecap="round">
        {rows.map((y, i) => (
          <g key={y}>
            <path d={wavePath(3 + i * 2, 11 - i, 190, y, 250)} stroke={i === 1 || i === 2 ? ORANGE : BLUE} strokeOpacity="0.9">
              <Flow len={190} dur={3 + i * 0.6} />
            </path>
          </g>
        ))}
      </g>
      <text x="250" y="150" className={`${SCENE_TEXT} fill-white/50`}>Live channels</text>

      {/* decoder */}
      <g stroke="white" strokeOpacity="0.14" strokeWidth="1">
        {layers[0].map((a) => layers[1].map((b) => <line key={`${a}-${b}`} x1="470" y1={a} x2="520" y2={b} />))}
        {layers[1].map((a) => layers[2].map((b) => <line key={`${a}-${b}x`} x1="520" y1={a} x2="570" y2={b} />))}
      </g>
      {layers.map((ys, li) =>
        ys.map((y, ni) => (
          <circle key={`${li}-${ni}`} cx={470 + li * 50} cy={y} r="5" fill="#111318" stroke={BLUE} strokeWidth="1.5">
            <animate attributeName="fill" values={`#111318;${li === 2 ? ORANGE : BLUE};#111318`} dur={`${3 + ((li + ni) % 3)}s`} begin={`${ni * 0.4}s`} repeatCount="indefinite" />
          </circle>
        )),
      )}
      <text x="470" y="150" className={`${SCENE_TEXT} fill-white/50`}>Decoder</text>

      {/* intent */}
      <text x="620" y="150" className={`${SCENE_TEXT} fill-white/50`}>Intent</text>
      {out.map((o) => (
        <g key={o.label}>
          <text x="620" y={o.y} className={`${SCENE_TEXT} fill-white/80`}>{o.label}</text>
          <rect x="620" y={o.y + 10} width="150" height="6" rx="3" fill="white" fillOpacity="0.1" />
          <rect x="620" y={o.y + 10} height="6" rx="3" fill={o.label === 'Right hand' ? ORANGE : BLUE}>
            <animate attributeName="width" values={o.w.join(';')} dur={`${o.d}s`} repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.2 1;0.4 0 0.2 1;0.4 0 0.2 1" keyTimes="0;0.4;0.75;1" />
          </rect>
        </g>
      ))}
    </svg>
  );
}

/** Scene 2: frequency bands -> valence / arousal */
function AffectScene() {
  const bands = [
    { name: 'δ  0.5–4 Hz', cycles: 1, amp: 16, color: '#4d8bf0' },
    { name: 'θ  4–8 Hz', cycles: 2, amp: 13, color: '#6b9bff' },
    { name: 'α  8–13 Hz', cycles: 4, amp: 11, color: '#9ab6ff' },
    { name: 'β  13–30 Hz', cycles: 7, amp: 8, color: '#ff9a6b' },
    { name: 'γ  30+ Hz', cycles: 12, amp: 5, color: ORANGE },
  ];
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full" role="img" aria-label="EEG frequency bands mapped onto a valence and arousal plane">
      <defs>
        <clipPath id="aff-clip"><rect x="150" y="60" width="350" height="380" /></clipPath>
      </defs>
      <g clipPath="url(#aff-clip)" fill="none" strokeWidth="1.6" strokeLinecap="round">
        {bands.map((b, i) => (
          <path key={b.name} d={wavePath(b.cycles, b.amp, 350, 100 + i * 75, 150)} stroke={b.color}>
            <Flow len={350} dur={6 - i * 0.7} />
          </path>
        ))}
      </g>
      {bands.map((b, i) => (
        <text key={b.name} x="20" y={104 + i * 75} className="fill-white/60 font-mono text-[15px]">{b.name}</text>
      ))}

      <path d="M515 250 H545" stroke="white" strokeOpacity="0.4" strokeWidth="1.5" />
      <path d="M540 244 L548 250 L540 256" fill="none" stroke="white" strokeOpacity="0.4" strokeWidth="1.5" />

      <g transform="translate(630 250)">
        <circle r="105" fill="white" fillOpacity="0.03" stroke="white" strokeOpacity="0.3" strokeWidth="1.5" />
        <path d="M-105 0 H105 M0 -105 V105" stroke="white" strokeOpacity="0.2" strokeWidth="1" />
        <text x="0" y="-116" textAnchor="middle" className={`${SCENE_TEXT} fill-white/60`}>Arousal</text>
        <text x="0" y="128" textAnchor="middle" className={`${SCENE_TEXT} fill-white/40`}>Calm</text>
        <text x="-112" y="4" textAnchor="end" className={`${SCENE_TEXT} fill-white/40`}>−</text>
        <text x="112" y="4" className={`${SCENE_TEXT} fill-white/60`}>Valence</text>
        <path
          id="aff-path"
          d="M-10 -60 C40 -85 80 -30 50 20 C20 70 -60 60 -60 10 C-60 -30 -35 -52 -10 -60 Z"
          fill="none" stroke={BLUE} strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="3 5"
        />
        <circle r="16" fill={ORANGE} fillOpacity="0.2">
          <animateMotion dur="9s" repeatCount="indefinite"><mpath href="#aff-path" /></animateMotion>
        </circle>
        <circle r="6" fill={ORANGE}>
          <animateMotion dur="9s" repeatCount="indefinite"><mpath href="#aff-path" /></animateMotion>
        </circle>
      </g>
    </svg>
  );
}

/** Scene 3: closed biofeedback loop around a breathing circle */
function LoopScene() {
  const nodes = [
    { x: 400, y: 80, a: 'Sense', b: 'EEG · HRV · EDA' },
    { x: 580, y: 250, a: 'Decode', b: 'Stress & load' },
    { x: 400, y: 420, a: 'Adapt', b: 'VR scene' },
    { x: 220, y: 250, a: 'Feedback', b: 'Breath pacing' },
  ];
  const orbit = 'M400 80 A170 170 0 0 1 570 250 A170 170 0 0 1 400 420 A170 170 0 0 1 230 250 A170 170 0 0 1 400 80';
  return (
    <svg viewBox="0 0 800 500" className="h-full w-full" role="img" aria-label="Closed loop of sensing, decoding, adapting and feedback around a breathing circle">
      <defs>
        <clipPath id="loop-clip"><rect x="340" y="300" width="120" height="50" /></clipPath>
      </defs>
      <path d={orbit} fill="none" stroke="white" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4 7">
        <animate attributeName="stroke-dashoffset" values="0;-44" dur="3s" repeatCount="indefinite" />
      </path>

      {/* breathing circle */}
      <circle cx="400" cy="235" r="40" fill={ORANGE} fillOpacity="0.12" stroke={ORANGE} strokeWidth="1.5">
        <animate attributeName="r" values="40;66;40" dur="6s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" keyTimes="0;0.5;1" />
      </circle>
      <circle cx="400" cy="235" r="24" fill={BLUE} fillOpacity="0.18">
        <animate attributeName="r" values="24;40;24" dur="6s" repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1;0.4 0 0.6 1" keyTimes="0;0.5;1" />
      </circle>
      <text x="400" y="239" textAnchor="middle" className={`${SCENE_TEXT} fill-white/80`}>Breathe</text>

      <g clipPath="url(#loop-clip)" fill="none" strokeWidth="1.5" strokeLinecap="round">
        <path d={wavePath(4, 9, 120, 325, 340)} stroke={BLUE}>
          <Flow len={120} dur={2.4} />
        </path>
      </g>

      {nodes.map((n) => (
        <g key={n.a} transform={`translate(${n.x} ${n.y})`}>
          <rect x="-72" y="-24" width="144" height="48" rx="24" fill="#111318" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" />
          <text y="-3" textAnchor="middle" className={`${SCENE_TEXT} fill-white font-bold`}>{n.a}</text>
          <text y="12" textAnchor="middle" className="fill-white/60 text-[13px]">{n.b}</text>
        </g>
      ))}

      <circle r="14" fill={ORANGE} fillOpacity="0.25">
        <animateMotion dur="8s" repeatCount="indefinite" path={orbit} />
      </circle>
      <circle r="6" fill={ORANGE}>
        <animateMotion dur="8s" repeatCount="indefinite" path={orbit} />
      </circle>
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
      <section aria-labelledby="research-hero-heading" className="relative z-10 bg-[#111318] text-white lg:h-[24rem]">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <Photo src={photos[0]} tone="mono" className="h-full w-full opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#111318] via-[#111318]/70 to-transparent" />
        </div>

        <div className="shell relative flex h-full flex-col justify-start gap-10 pb-12 pt-8 lg:gap-14 lg:pb-14">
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
      <section className="shell pb-16 pt-16 md:pb-24 md:pt-24">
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
                    className={`aspect-[8/5] w-full overflow-hidden bg-[#0b0d11] p-2 sm:p-4 ${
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
