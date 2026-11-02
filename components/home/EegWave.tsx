/**
 * A multichannel EEG recording, drawn like a clinical trace: stacked channels (F3 … O2) with slow shared
 * drifts, noisy frontal channels and rhythmic alpha activity over the back of the head. It scrolls slowly
 * sideways. Purely decorative (hidden from assistive tech), drawn once as SVG and moved by one CSS
 * animation, so it costs almost nothing. It stands still for people who prefer reduced motion.
 */

const W = 1200; // one tile; two tiles side by side make the loop seamless
const ROW = 26;
const CHANNELS = [
  { name: 'F3', alpha: 0.12, noise: 0.55, slow: 1.0 },
  { name: 'F4', alpha: 0.14, noise: 0.6, slow: 0.8 },
  { name: 'C3', alpha: 0.35, noise: 0.5, slow: 0.7 },
  { name: 'C4', alpha: 0.4, noise: 0.45, slow: 0.6 },
  { name: 'P3', alpha: 1.0, noise: 0.25, slow: 0.4 },
  { name: 'O1', alpha: 1.15, noise: 0.2, slow: 0.35 },
  { name: 'O2', alpha: 1.05, noise: 0.18, slow: 0.3 },
];


/** Small deterministic generator, so server and client always draw the identical line. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function channelPath(index: number): string {
  const { alpha, noise, slow } = CHANNELS[index];
  const rand = rng(101 + index * 17);
  const tau = Math.PI * 2;
  const steps = W / 3;
  const pts: string[] = [];
  let walk = 0;
  const mid = index * ROW + ROW / 2;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tau; // whole numbers of cycles per tile keep the loop seamless
    // slow deflections shared by every channel, like the real recording
    const shared = Math.sin(t * 3) * 10 + Math.sin(t * 7 + 0.8) * 5;
    // alpha rhythm that waxes and wanes
    const env = 0.55 + 0.45 * Math.sin(t * 5 + 1.1) * Math.sin(t * 2 + 0.4);
    const rhythm = Math.sin(t * 60 + index) * 7 * alpha * env + Math.sin(t * 74 + index * 2) * 2.6 * alpha;
    // jagged beta / noise, band-limited by a gentle random walk
    walk = walk * 0.55 + (rand() - 0.5) * 2.4;
    const y = shared * slow + rhythm + walk * noise * 3.4 + Math.sin(t * 29 + index) * 1.8 * noise;
    pts.push(`${(i * 3).toFixed(0)},${(mid - Math.max(-ROW * 0.7, Math.min(ROW * 0.7, y))).toFixed(1)}`);
  }
  return `M${pts.join(' L')}`;
}

const PATHS = CHANNELS.map((_, i) => channelPath(i));
/** Channels shown in the compact (half) version: one frontal, one central, one posterior */
const COMPACT = [4, 5, 6];

export default function EegWave({
  className = '',
  labels = true,
  compact = false,
  stroke = '#334155',
  strokeOpacity = 0.62,
}: {
  className?: string;
  labels?: boolean;
  compact?: boolean;
  stroke?: string;
  strokeOpacity?: number;
}) {
  const shown = compact ? COMPACT : CHANNELS.map((_, i) => i);
  const HEIGHT = ROW * shown.length;
  return (
    <div aria-hidden="true" className={`pointer-events-none flex select-none items-stretch gap-3 ${className}`}>
      {labels ? (
        <div className="flex w-6 shrink-0 flex-col font-mono text-[0.6rem] font-semibold tracking-wide text-slate-400">
          {shown.map((i) => CHANNELS[i]).map((c) => (
            <span key={c.name} className="flex flex-1 items-center">
              {c.name}
            </span>
          ))}
        </div>
      ) : null}
      <div
        className="min-w-0 flex-1 overflow-hidden"
        style={{
          maskImage: labels ? 'linear-gradient(90deg, #000 0%, #000 86%, transparent)' : 'linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent)',
          WebkitMaskImage: labels ? 'linear-gradient(90deg, #000 0%, #000 86%, transparent)' : 'linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent)',
        }}
      >
        <svg
          viewBox={`0 0 ${W * 2} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="bx-eeg block h-full w-[200%]"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {[0, W].map((dx) =>
            shown.map((ci, row) => (
              <path
                key={`${dx}-${ci}`}
                d={PATHS[ci]}
                transform={`translate(${dx} ${(row - ci) * ROW})`}
                stroke={stroke}
                strokeOpacity={strokeOpacity * (row === 0 ? 1 : row === 1 ? 0.55 : 0.8)}
                strokeWidth={row === 1 ? 0.9 : 1.1}
                vectorEffect="non-scaling-stroke"
              />
            )),
          )}
        </svg>
      </div>
    </div>
  );
}
