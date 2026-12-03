'use client';

import { useId } from 'react';

/*
 * Drawn covers for news items, so each kind of news looks like what it is:
 * a journal article is a printed page, a grant is an embossed funding seal, an event is a ticket stub.
 *
 * Every cover is also made unique to its item:
 *  - its id picks the colours, tilt and small style details (the same item always looks the same),
 *  - its words pick the figure on the page (an emotion paper shows a circle of feelings, a speech paper a spectrogram, ...),
 *  - and if the item has a photo, the photo is shown instead.
 */

export type CoverKind = 'journal' | 'grant' | 'event';

export function coverKind(badge: string): CoverKind {
  const k = badge.trim().toLowerCase();
  if (k.includes('grant') || k.includes('fund') || k.includes('award')) return 'grant';
  if (k.includes('event') || k.includes('workshop') || k.includes('talk') || k.includes('conference')) return 'event';
  return 'journal';
}

/**
 * The cover for an item: its Type from the admin decides (a fixed list, so it can't be misspelt);
 * older items without a Type fall back to reading their first tag.
 */
export function coverFor(type: string | undefined, badge: string): { kind: CoverKind; label?: string } {
  switch (type) {
    case 'journal':
      return { kind: 'journal', label: 'JOURNAL ARTICLE' };
    case 'conference':
      return { kind: 'journal', label: 'CONFERENCE PAPER' };
    case 'update':
      return { kind: 'journal', label: 'LAB UPDATE' };
    case 'grant':
      return { kind: 'grant', label: 'RESEARCH GRANT · AWARDED' };
    case 'award':
      return { kind: 'grant', label: 'AWARD · HONOUR' };
    case 'event':
      return { kind: 'event' };
    default:
      return { kind: coverKind(badge) };
  }
}

const SERIF = { fontFamily: 'Georgia, "Times New Roman", serif' } as const;
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

/** A stable number from a string, so an item's look never changes between visits. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const pick = <T,>(list: T[], h: number, salt = 0): T => list[(h >>> (salt * 3)) % list.length];

/** Break a title into at most `max` lines of roughly `width` characters. */
function wrap(text: string, width: number, max: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > width && line) {
      lines.push(line);
      line = w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  if (lines.length > max) {
    const kept = lines.slice(0, max);
    kept[max - 1] = kept[max - 1].replace(/\s*\S*$/, '') + '…';
    return kept;
  }
  return lines;
}

/* ── Figures: what the article's figure shows, chosen from what the item is about ── */

type Figure = 'emotion' | 'speech' | 'breath' | 'scalp' | 'eeg' | 'spectrum' | 'bars' | 'scatter' | 'line';

function figureFor(text: string, h: number): Figure {
  const t = text.toLowerCase();
  if (/emotion|affect|personality|mood|feeling|valence|arousal/.test(t)) return 'emotion';
  if (/speech|imagined|language|word|phoneme/.test(t)) return 'speech';
  if (/\bvr\b|virtual|biofeedback|anxiety|breath|mental health|stress|relax/.test(t)) return 'breath';
  if (/motor|\bbci\b|brain.computer|wheelchair|prosthe|movement/.test(t)) return 'scalp';
  if (/eeg|signal|spectral|frequency|band|neural/.test(t)) return pick<Figure>(['eeg', 'spectrum'], h, 5);
  return pick<Figure>(['bars', 'scatter', 'line'], h, 5);
}

/** Drawn inside a 92 × 62 box. */
function FigureArt({ kind, accent, h }: { kind: Figure; accent: string; h: number }) {
  const r = (i: number) => ((h >>> (i % 24)) % 100) / 100; // small, stable variations
  switch (kind) {
    case 'emotion':
      return (
        <g>
          <circle cx="46" cy="31" r="25" fill="none" stroke="#bdb5a4" />
          <path d="M21 31 H71 M46 6 V56" stroke="#d6cfbf" strokeDasharray="2 2" />
          <path d="M58 16 C70 30 52 46 38 42 C26 38 30 20 44 18" fill="none" stroke={accent} strokeWidth="1.4" strokeDasharray="2 2.5" />
          <circle cx={44 + r(1) * 18} cy={16 + r(2) * 16} r="3.4" fill={accent} />
        </g>
      );
    case 'speech':
      return (
        <g>
          {Array.from({ length: 12 }, (_, x) =>
            Array.from({ length: 6 }, (_, y) => (
              <rect key={`${x}-${y}`} x={4 + x * 7} y={6 + y * 8.5} width="6.4" height="7.6" fill={accent} opacity={0.12 + ((h >>> ((x * 7 + y * 3) % 28)) % 7) * 0.12 * (y < 3 ? 1 : 0.55)} />
            )),
          )}
        </g>
      );
    case 'breath':
      return (
        <g>
          <path d="M4 42 C14 42 16 18 26 18 S38 42 48 42 S60 18 70 18 S82 42 88 42" fill="none" stroke={accent} strokeWidth="1.8" />
          <path d="M4 50 H88" stroke="#d6cfbf" />
          <circle cx="26" cy="18" r="2.4" fill={accent} />
          <circle cx="70" cy="18" r="2.4" fill={accent} />
        </g>
      );
    case 'scalp':
      return (
        <g>
          <circle cx="46" cy="33" r="24" fill="none" stroke="#9aa3b2" />
          <path d="M42 9 L46 4 L50 9" fill="none" stroke="#9aa3b2" />
          {[[-12, -10], [12, -10], [0, -14], [-16, 4], [16, 4], [0, 2], [-10, 16], [10, 16]].map(([x, y], i) => (
            <circle key={i} cx={46 + x} cy={33 + y} r="2.6" fill={i === 3 || i === 4 ? accent : '#9aa3b2'} />
          ))}
        </g>
      );
    case 'eeg':
      return (
        <g fill="none" strokeWidth="1.1">
          {[14, 31, 48].map((y, row) => {
            let d = `M4 ${y}`;
            for (let x = 4; x <= 88; x += 3) d += ` L${x} ${(y + Math.sin(x * (0.5 + row * 0.25) + h % 7) * (3 + r(row) * 3)).toFixed(1)}`;
            return <path key={y} d={d} stroke={row === 1 ? accent : '#5b616e'} />;
          })}
        </g>
      );
    case 'spectrum':
      return (
        <g>
          {Array.from({ length: 14 }, (_, i) => {
            const v = 48 * Math.exp(-i / (4 + r(1) * 3)) + (i === 4 + (h % 3) ? 12 : 0) + 4;
            return <rect key={i} x={6 + i * 6} y={56 - v} width="4.4" height={v} fill={i === 4 + (h % 3) ? accent : '#9aa3b2'} />;
          })}
        </g>
      );
    case 'bars':
      return (
        <g>
          {Array.from({ length: 6 }, (_, i) => {
            const v = 14 + r(i * 3) * 38;
            return <rect key={i} x={8 + i * 14} y={56 - v} width="9" height={v} fill={i % 2 ? accent : '#9aa3b2'} />;
          })}
        </g>
      );
    case 'scatter':
      return (
        <g>
          <path d="M6 54 L86 10" stroke={accent} strokeWidth="1.2" />
          {Array.from({ length: 14 }, (_, i) => (
            <circle key={i} cx={8 + i * 5.6} cy={52 - i * 3 + (r(i * 2) - 0.5) * 16} r="1.9" fill="#5b616e" />
          ))}
        </g>
      );
    default:
      return (
        <g>
          <path d="M6 52 C24 50 30 22 46 20 S70 40 86 12" fill="none" stroke={accent} strokeWidth="1.6" />
          {[10, 22, 34, 46, 58, 70, 82].map((x, i) => (
            <circle key={x} cx={x} cy={46 - i * 4 + (r(i) - 0.5) * 14} r="2" fill="#5b616e" />
          ))}
        </g>
      );
  }
}

/* ── The three covers ── */

/**
 * Three colour families. The home page shows three items at a time and gives each a different family by its
 * position, so the covers never repeat a colour side by side, whatever mix of journals, grants and events it is.
 */
const FAMILIES = [
  { desk: '#e2ebe5', masthead: '#1f5b4a', accent: '#0f766e', ground: '#16291f', seal: { face: '#c9a24a', dark: '#a8842f', text: '#f3e7c4' }, paper: '#e2ebe5', stub: '#1f5b4a' },
  { desk: '#e1e7f0', masthead: '#1f3a6b', accent: '#1f63d1', ground: '#13203d', seal: { face: '#b9bec7', dark: '#8f959f', text: '#f2f4f7' }, paper: '#e3e8ee', stub: '#1f3a6b' },
  { desk: '#efe3e3', masthead: '#6b1f2a', accent: '#b4372e', ground: '#2a1a2c', seal: { face: '#c47d4e', dark: '#9c5f37', text: '#f8e3d3' }, paper: '#ece3e6', stub: '#6b1f2a' },
];
type Family = (typeof FAMILIES)[number];

const KICKERS = ['JOURNAL ARTICLE', 'RESEARCH ARTICLE', 'ORIGINAL RESEARCH', 'FULL PAPER'];

function JournalCover({ title, text, h, label, fam }: { title: string; text: string; h: number; label?: string; fam: Family }) {
  const lines = wrap(title, 24, 3);
  const tilt = pick([-3, 2, -1.5, 3, -4], h, 1);
  const top = 74 + lines.length * 17;
  return (
    <svg viewBox="0 0 400 250" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="250" fill={fam.desk} />
      <rect x="128" y="30" width="200" height="250" fill="#f3eee3" stroke="#d6cfbf" transform={`rotate(${tilt + 7} 228 155)`} />
      <g transform={`rotate(${tilt} 200 150)`}>
        <rect x="92" y="20" width="214" height="260" fill="#fffdf8" stroke="#d6cfbf" />
        <rect x="92" y="20" width="214" height="24" fill={fam.masthead} />
        <text x="104" y="36" fill="#fff" fontSize="9" fontFamily={MONO} letterSpacing="2">
          {label ?? pick(KICKERS, h, 3)}
        </text>
        <text x="294" y="36" fill="#ffffff" fillOpacity="0.55" fontSize="8" fontFamily={MONO} textAnchor="end">
          {`VOL. ${(h % 60) + 20}`}
        </text>
        {lines.map((l, i) => (
          <text key={i} x="104" y={66 + i * 17} fill="#15171c" fontSize="14" fontWeight="700" style={SERIF}>
            {l}
          </text>
        ))}
        <rect x="104" y={top} width={90 + (h % 50)} height="4" fill="#9aa3b2" />
        <g transform={`translate(104 ${top + 14})`}>
          <rect width="92" height="62" fill="none" stroke="#cfc8b8" />
          <FigureArt kind={figureFor(text, h)} accent={fam.accent} h={h} />
        </g>
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x="206" y={top + 18 + i * 10} width={i === 5 ? 54 : 88} height="3.5" fill="#d9d3c5" />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <rect key={i} x="104" y={top + 90 + i * 10} width={i === 4 ? 110 : 190} height="3.5" fill="#d9d3c5" />
        ))}
      </g>
    </svg>
  );
}


function GrantCover({ title, h, label, fam }: { title: string; h: number; label?: string; fam: Family }) {
  const id = useId().replace(/:/g, '');
  const acronym = /^[A-Z]{2,}/.exec(title)?.[0] ?? 'GRANT';
  const ground = fam.ground;
  const seal = fam.seal;
  const turn = (h % 40) - 20;
  return (
    <svg viewBox="0 0 400 250" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <path id={`${id}-ring`} d="M200 125 m-56 0 a56 56 0 1 1 112 0 a56 56 0 1 1 -112 0" />
      </defs>
      <rect width="400" height="250" fill={ground} />
      <g fill="none" stroke="#ffffff" strokeOpacity="0.07">
        {Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx="200" cy="125" rx={90 + i * 16} ry={40 + i * 9} transform={`rotate(${turn + i * 7} 200 125)`} />
        ))}
      </g>
      <path d="M176 176 L160 236 L176 226 L188 238 L196 180 Z" fill={seal.dark} />
      <path d="M224 176 L240 236 L224 226 L212 238 L204 180 Z" fill={seal.face} />
      <circle cx="200" cy="125" r="74" fill={seal.face} />
      <circle cx="200" cy="125" r="68" fill="none" stroke={ground} strokeOpacity="0.35" strokeDasharray="2 3" />
      <circle cx="200" cy="125" r="44" fill={ground} />
      <g>
        <animateTransform attributeName="transform" type="rotate" from={`${turn} 200 125`} to={`${turn + 360} 200 125`} dur="60s" repeatCount="indefinite" />
        <text fill={ground} fontSize="10.5" fontFamily={MONO} letterSpacing="2.4" fontWeight="700">
          <textPath href={`#${id}-ring`}>{`${label ?? 'RESEARCH GRANT · AWARDED'} · ${label ?? 'RESEARCH GRANT · AWARDED'} ·`}</textPath>
        </text>
      </g>
      <text x="200" y="130" textAnchor="middle" fill={seal.text} fontSize={acronym.length > 4 ? 18 : 24} fontWeight="700" style={SERIF}>
        {acronym}
      </text>
      <text x="200" y="146" textAnchor="middle" fill={seal.face} fontSize="8" fontFamily={MONO} letterSpacing="2">
        FUNDED
      </text>
    </svg>
  );
}


function EventCover({ title, date, h, fam }: { title: string; date: string; h: number; fam: Family }) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const day = m ? String(Number(m[3])) : '—';
  const mon = m ? months[Number(m[2]) - 1] : '';
  const lines = wrap(title, 20, 3);
  const paper = fam.paper;
  const stub = fam.stub;
  const tilt = pick([-4, 3, -2, 5], h, 1);
  return (
    <svg viewBox="0 0 400 250" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="250" fill={paper} />
      <g transform={`rotate(${tilt} 200 125)`}>
        <rect x="52" y="52" width="296" height="150" rx="8" fill="#fffaf2" stroke="#d9cdb8" />
        <rect x="52" y="52" width="96" height="150" rx="8" fill={stub} />
        <rect x="140" y="52" width="8" height="150" fill={stub} />
        {Array.from({ length: 11 }, (_, i) => (
          <circle key={i} cx="148" cy={60 + i * 13.5} r="2.6" fill={paper} />
        ))}
        <text x="100" y="128" textAnchor="middle" fill="#fff" fontSize="46" fontWeight="700" style={SERIF}>
          {day}
        </text>
        <text x="100" y="152" textAnchor="middle" fill="#ff7a4d" fontSize="11" fontFamily={MONO} letterSpacing="3">
          {mon}
        </text>
        <text x="166" y="80" fill="#9b8f7a" fontSize="8" fontFamily={MONO} letterSpacing="2.5">
          {`ADMIT ONE · No. ${String(h % 1000).padStart(3, '0')}`}
        </text>
        {lines.map((l, i) => (
          <text key={i} x="166" y={106 + i * 19} fill="#15171c" fontSize="15" fontWeight="700" style={SERIF}>
            {l}
          </text>
        ))}
        <rect x="166" y="178" width="70" height="3" fill="#d9cdb8" />
        <rect x="244" y="178" width="40" height="3" fill="#d9cdb8" />
      </g>
    </svg>
  );
}

/**
 * The cover for one news item. A real photo always wins; otherwise a drawing made for the item:
 * its kind sets the object, its id the colours and details, its words the figure.
 */
export default function NewsCover({
  kind,
  id,
  title,
  text = '',
  date,
  image,
  label,
  slot,
}: {
  /** Position among the covers shown together; each position gets its own colour family. */
  slot?: number;
  kind: CoverKind;
  label?: string;
  id: string;
  title: string;
  text?: string;
  date: string;
  image?: string;
}) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt="" draggable={false} className="h-full w-full object-cover" />;
  }
  const h = hash(id + title);
  const fam = FAMILIES[(slot ?? h) % FAMILIES.length];
  if (kind === 'grant') return <GrantCover title={title} h={h} label={label} fam={fam} />;
  if (kind === 'event') return <EventCover title={title} date={date} h={h} fam={fam} />;
  return <JournalCover title={title} text={`${title} ${text}`} h={h} label={label} fam={fam} />;
}
