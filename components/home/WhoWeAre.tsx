'use client';

import { useEffect, useState, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Award, BookOpen, CalendarDays, FileText, Landmark, Presentation } from 'lucide-react';
import { motion, useInView, useScroll, useTransform, useMotionValueEvent } from 'motion/react';
import type { Member, Site, News, Event, Publication, PictureGroup } from '@/lib/types';
import Reveal from './Reveal';
import EegWave from './EegWave';
import NewsCover, { coverFor } from './NewsCovers';
import PhotoX from './PhotoX';
import SectionHead from './SectionHead';
import { NEWS_TYPE_LABELS } from '@/lib/types';
import { isPlaceholder, truncateWords } from '@/lib/placeholder';

type Props = {
  site: Site;
  principal?: Member;
  areas: string[];
  news: News[];
  events: Event[];
  publications?: Publication[];
  pictures?: PictureGroup[];
  teamCount?: number;
  projectCount?: number;
};

function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

/** Solid brand colour per category: blue for research output, orange for funding, teal for events */
function catColor(badge: string): string {
  const k = badge.trim().toLowerCase();
  if (k.includes('grant') || k.includes('fund')) return '#d9541e';
  if (k.includes('event') || k.includes('workshop') || k.includes('talk') || k.includes('conference')) return '#0f766e';
  return '#0b4fb3';
}

/** One plain line icon per category, so the type reads at a glance */
function CategoryIcon({ badge, className = '' }: { badge: string; className?: string }) {
  const k = badge.trim().toLowerCase();
  const Icon = k.includes('grant') || k.includes('fund')
    ? Landmark
    : k.includes('journal')
      ? BookOpen
      : k.includes('conference')
        ? Presentation
        : k.includes('award') || k.includes('honor')
          ? Award
          : k.includes('event') || k.includes('workshop') || k.includes('talk')
            ? CalendarDays
            : FileText;
  return <Icon strokeWidth={1.8} className={className} style={{ color: catColor(badge) }} aria-hidden />;
}

function getBadgeClasses(badge: string): string {
  const key = badge.trim().toLowerCase();
  if (key.includes('journal')) {
    return 'bg-navy-700 text-white';
  }
  if (key.includes('grant')) {
    return 'bg-crimson-600 text-white';
  }
  if (key.includes('publication') || key.includes('paper')) {
    return 'bg-ink text-white';
  }
  if (key.includes('conference')) {
    return 'bg-gold text-white';
  }
  if (key.includes('event') || key.includes('workshop')) {
    return 'bg-teal-700 text-white';
  }
  return 'bg-navy-800 text-white';
}

/** The headline underline: a flat baseline with one sharp QRS-style spike, joined by smooth cubic curves so there are no hard corners. */
const EEG_UNDERLINE = (() => {
  const raw: [number, number][] = [
    [0, 11], [28, 10], [54, 11], [72, 11], [88, 11], [106, 11], [114, 9], [118, 3], [122, 2],
    [126, 17], [130, 18], [134, 6], [138, 10], [146, 11], [170, 10], [194, 11], [218, 11], [246, 10], [300, 11],
  ];
  const pts = raw.map(([x, y]) => [x, 22 + (y - 11) * 1.5] as [number, number]);
  const k = 0.18; // smaller = tighter curves, keeps the spike crisp but rounds the joins
  let d = `M${pts[0][0]} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += ` C${(p1[0] + (p2[0] - p0[0]) * k).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) * k).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) * k).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) * k).toFixed(1)} ${p2[0]} ${p2[1].toFixed(1)}`;
  }
  return d;
})();

/** The photograph beside the introduction: a real recording session in the lab. */
const HERO_PHOTO = '/media/pictures/demo_pic/photo-02.webp';

const pullUp = {
  hidden: {
    top: 110,
    transition: {
      duration: 1.4,
      ease: [0.12, 1, 0.2, 1] as const,
    },
  },
  visible: {
    top: 0,
    transition: {
      duration: 2.8,
      ease: [0.12, 1, 0.2, 1] as const,
    },
  },
};








export default function WhoWeAre({
  site,
  principal,
  news = [],
  events = [],
  publications = [],
  pictures = [],
  teamCount = 0,
  projectCount = 0,
}: Props) {
  const [activeTab, setActiveTab] = useState<'news' | 'research'>('news');
  const [hasScrolled, setHasScrolled] = useState(false);
  const { scrollY } = useScroll();

  // After a reload / back navigation the browser restores the scroll position without a scroll event,
  // so reveal immediately instead of leaving the section parked below its place.
  useEffect(() => {
    if (window.scrollY > 50) setHasScrolled(true);
    // Hand control back to the animation once the section is in its final place
    const t = window.setTimeout(() => document.documentElement.classList.remove('bx-restored'), 150);
    return () => window.clearTimeout(t);
  }, []);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    // Crosses threshold at 50px of scroll: triggers the animation immediately.
    // If user scrolls back up above 40px, it immediately reverses.
    if (latest > 50 && !hasScrolled) {
      setHasScrolled(true);
    } else if (latest <= 40 && hasScrolled) {
      setHasScrolled(false);
    }
  });

  const grantRef = useRef<HTMLDivElement>(null);
  const isGrantInView = useInView(grantRef, { once: true, margin: '-20px' });

  // Combined news and announcements
  const realEvents = events.filter((e) => !isPlaceholder(e));
  const allUpdates = [
    ...realEvents.map((e) => ({
      id: e.id,
      sortDate: e.date || '',
      category: 'Event' as const,
      badge: 'Event',
      type: 'event' as string | undefined,
      title: e.title,
      meta: formatShortDate(e.date) + (e.venue ? ` · ${e.venue}` : ''),
      detail: e.description,
      href: e.link || '/events',
      image: e.image || undefined,
      external: Boolean(e.link && e.link.startsWith('http')),
    })),
    ...news.map((n) => ({
      id: n.id,
      sortDate: n.date || '',
      category: 'Update' as const,
      badge: n.type ? NEWS_TYPE_LABELS[n.type] : n.tags?.[0] || 'Update',
      type: n.type || undefined as string | undefined,
      title: n.title,
      meta: formatShortDate(n.date),
      detail: n.description,
      href: n.link || '/events?tab=news',
      image: n.image || undefined,
      external: Boolean(n.link && n.link.startsWith('http')),
    })),
  ]
    .sort((a, b) => b.sortDate.localeCompare(a.sortDate))
    .slice(0, 3);

  // Recent high-impact publications
  const recentResearch = [...publications]
    .sort((a, b) => b.year - a.year)
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      category: 'Paper' as const,
      badge: p.tags?.[0] || 'Paper',
      title: p.title,
      meta: `${p.year} · ${p.venue}`,
      detail: p.authors,
      href: p.link || '/publications',
      external: Boolean(p.link && p.link.startsWith('http')),
    }));

  // Hero: full-bleed photograph with the statement set over it. Everything below is light, readable, dark-on-white.
  const display = 'bx-heavy';
  const fmtDay = (d: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
    const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return m ? `${Number(m[3])} ${mon[Number(m[2]) - 1] ?? ''} ${m[1]}` : d;
  };
  // The first two sentences of the lab's description are enough for the home page
  const intro = (site.about.match(/[^.!?]+[.!?]+/g) ?? [site.about]).slice(0, 2).join(' ').trim();
  const container = 'mx-auto w-full max-w-[92rem] px-5 sm:px-8 lg:px-12';
  // Every lab photograph, for the X of tiles; the recording-session photo leads
  const photoSet = [HERO_PHOTO, ...pictures.flatMap((g) => g.images)];

  return (
    <section id="who-we-are" aria-labelledby="who-heading" className="relative isolate">
      {/* ── Who we are: the photographs in a framed window, the statement beside them ── */}
      <div className="bg-white">
        <div className={`${container} grid items-center gap-14 pb-16 pt-10 md:pb-20 md:pt-14 lg:grid-cols-12 lg:gap-16`}>
          <Reveal className="lg:col-span-7">
            <div className="mx-auto w-full max-w-[38rem]">
              <PhotoX images={photoSet} />
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-5">
            <p className="flex items-center gap-3 text-[0.78rem] font-semibold uppercase tracking-[0.22em] text-[#1f63d1]"><span aria-hidden="true" className="h-px w-8 bg-current" />Who we are</p>
            <h2 id="who-heading" className="bx-heavy mt-3 text-[2.1rem] leading-[1.06] text-[#15171c] sm:text-[2.7rem]">
              Building <span className="whitespace-nowrap">brain–computer</span> interfaces for the{' '}
              <span className="relative inline-block w-max whitespace-nowrap">
                <span className="pr-[0.04em]">
                  <span style={{ color: '#3b7bff' }}>real</span> <span style={{ color: '#ff5a2c' }}>world.</span>
                </span>
                <svg aria-hidden="true" viewBox="0 0 300 36" preserveAspectRatio="none" className="bx-reveal absolute -bottom-[0.06em] left-0 h-[0.26em] w-full overflow-visible" fill="none">
                  <defs>
                    <linearGradient id="bx-logo-grad" x1="0" y1="0" x2="300" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0" stopColor="#3b7bff" />
                      <stop offset="0.5" stopColor="#3b7bff" />
                      <stop offset="0.5" stopColor="#ff5a2c" />
                      <stop offset="1" stopColor="#ff5a2c" />
                    </linearGradient>
                  </defs>
                  <path d={EEG_UNDERLINE} stroke="url(#bx-logo-grad)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </svg>
              </span>
            </h2>
            <p className="mt-8 text-[1.08rem] leading-[1.75] text-[#4b5058]">{intro}</p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                href="/team"
                className="group inline-flex items-center gap-3 bg-[#15171c] px-6 py-3.5 text-white transition-colors hover:bg-[#1f63d1]"
              >
                <span className="text-[0.95rem] font-medium">Meet the team</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <Link href="/research" className="text-[0.95rem] font-medium text-[#15171c]/70 transition-colors hover:text-[#15171c]">
                Our research
              </Link>
            </div>
          </Reveal>
        </div>
      </div>

      {/* ── Latest: a dark band, three stories with covers drawn for their kind ── */}
      {allUpdates.length ? (
        <div className="bg-[#111318] text-white">
          <div className={`${container} pb-16 pt-12 md:pb-20 md:pt-14`}>
            <SectionHead tone="dark" label="Latest" title="What's new." link={{ href: '/events', label: 'All news' }} />
            <ul className="mt-14 grid gap-x-10 gap-y-14 md:grid-cols-3">
              {allUpdates.slice(0, 3).map((u, i) => {
                const props = u.external ? { href: u.href, target: '_blank', rel: 'noopener noreferrer' } : { href: u.href };
                const Tag = u.external ? 'a' : Link;
                return (
                  <li key={u.id}>
                    <Reveal delay={i * 0.06}>
                      <Tag {...(props as { href: string })} className="group block">
                        <div className="aspect-[4/3] overflow-hidden">
                          <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                          <NewsCover {...coverFor(u.type, u.badge)} slot={i} id={u.id} title={u.title} text={u.detail} date={u.sortDate} image={u.image} />
                          </div>
                        </div>
                        <p className="mt-6 text-[0.88rem] text-white/50">
                          {u.badge} <span aria-hidden="true">·</span> {fmtDay(u.sortDate)}
                        </p>
                        <h3 className="mt-2 text-[1.15rem] font-semibold leading-snug text-white transition-colors group-hover:text-[#9db8ff]">{u.title}</h3>
                      </Tag>
                    </Reveal>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}

