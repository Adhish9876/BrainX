'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, MapPin } from 'lucide-react';
import type { Event, News } from '@/lib/types';
import { formatDate } from './format';

type Tab = 'events' | 'news';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const NEWS_PAGE = 6;

function parts(date: string): { y: string; m: string; d: string } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match ? { y: match[1], m: MONTHS[Number(match[2]) - 1] ?? match[2], d: String(Number(match[3])) } : null;
}

function daysUntil(date: string, today: string): number {
  const a = Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  return Math.round((a - b) / 86_400_000);
}

function localDay(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** An event has ended once its date has passed, or, on the day itself, once its end time (e.g. "10:00 AM – 1:00 PM") has. */
function hasEnded(event: Event, at: Date): boolean {
  if (!event.date) return true;
  const day = localDay(at);
  if (event.date < day) return true;
  if (event.date > day) return false;
  const m = /[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i.exec(event.time || '');
  if (!m) return false;
  let h = Number(m[1]) % 12;
  if (m[3].toUpperCase() === 'PM') h += 12;
  return at.getHours() * 60 + at.getMinutes() >= h * 60 + Number(m[2] ?? 0);
}

function whenLabel(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

function ReadMore({ link, light = false }: { link: string; light?: boolean }) {
  if (!link) return null;
  const external = /^https?:\/\//i.test(link);
  return (
    <a
      href={link}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={`group/link mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] ${light ? 'text-white' : 'text-[#15171c]'}`}
    >
      <span className="border-b-2 border-[#ff5a2c] pb-0.5 group-hover/link:text-[#ff5a2c]">Read more</span>
      <ArrowUpRight className="h-4 w-4 text-[#ff5a2c]" aria-hidden />
    </a>
  );
}

/** One event as a ticket: the poster on the left stub, a perforated edge, and the details on the right. */
function EventSlide({ event, today }: { event: Event; today: string }) {
  const p = parts(event.date);
  const upcoming = Boolean(event.date) && event.date >= today;
  const paragraphs = (event.description || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const external = /^https?:\/\//i.test(event.link || '');

  return (
    <div style={{ filter: 'drop-shadow(0 3px 4px rgba(17,19,24,0.12)) drop-shadow(0 22px 22px rgba(17,19,24,0.22)) drop-shadow(0 50px 50px rgba(17,19,24,0.18))' }}>
    <article className="bx-ticket relative flex flex-col overflow-hidden rounded-3xl bg-white text-[#15171c] lg:min-h-[23rem] lg:flex-row">
      {/* Stub: the poster, shown whole over a blurred copy of itself */}
      <div className="relative min-h-[13rem] shrink-0 overflow-hidden bg-black lg:w-[44%]">
        {event.image ? (
          <>
            <div className="absolute inset-0 flex items-center justify-center p-6 sm:p-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.image}
                alt={event.title}
                draggable={false}
                className={`max-h-full max-w-full object-contain shadow-[0_20px_50px_-14px_rgba(0,0,0,0.8)] ring-1 ring-white/20 ${upcoming ? '' : 'grayscale'}`}
              />
            </div>
          </>
        ) : (
          <div className="absolute inset-0 bg-[#1f63d1]" />
        )}
      </div>

      {/* Perforation: a dashed line just inside the white half; the semicircle bites are cut out by .bx-ticket */}
      <div aria-hidden="true" className="relative shrink-0">
        <span className="absolute bottom-7 left-0 top-7 hidden -translate-x-1/2 border-l-2 border-dashed border-[#8a909c] lg:block" />
        <span className="absolute inset-x-8 top-3 block border-t-2 border-dashed border-[#15171c]/40 lg:hidden" />
      </div>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col justify-center px-7 py-6 sm:px-12 lg:px-14">
        {p ? (
          <div className="flex items-end gap-4">
            <p className="bx-heavy text-[2.8rem] leading-none text-[#ff5a2c] sm:text-[3.4rem]">{p.d}</p>
            <p className="pb-2 font-mono text-sm font-bold leading-tight tracking-[0.22em] text-[#15171c]">
              {p.m}
              <br />
              <span className="text-slate-500">{p.y}</span>
            </p>
          </div>
        ) : null}

        <h3 className="mt-3 text-[1.7rem] font-bold leading-[1.1] tracking-[-0.015em] sm:text-[2.2rem]">{event.title}</h3>

        <ul className="mt-6 space-y-2.5 text-base">
          {event.time ? (
            <li className="flex items-center gap-3 text-[#15171c]">
              <CalendarDays className="h-5 w-5 shrink-0 text-[#1f63d1]" aria-hidden />
              {event.time}
            </li>
          ) : null}
          {event.venue ? (
            <li className="flex items-center gap-3 text-[#15171c]">
              <MapPin className="h-5 w-5 shrink-0 text-[#1f63d1]" aria-hidden />
              {event.venue}
            </li>
          ) : null}
        </ul>

        {paragraphs.length > 0 ? (
          <div className="mt-6 space-y-3 text-base leading-relaxed text-[#424245] sm:text-[1.05rem]">
            {paragraphs.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        ) : null}

        {event.tags?.length ? (
          <ul className="mt-6 flex flex-wrap gap-2">
            {event.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-[#15171c]/40 px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-[#15171c]">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}

        {event.link ? (
          <a
            href={event.link}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="group mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-[#15171c] py-3.5 pl-7 pr-6 text-sm font-bold text-white transition-colors hover:bg-[#ff5a2c]"
          >
            More details
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        ) : null}
      </div>
    </article>
    </div>
  );
}

/** A proper carousel: one event at a time, with arrows, dots, keys and swipe. */
function EventsCarousel({ events, today }: { events: Event[]; today: string }) {
  const [index, setIndex] = React.useState(0);
  const [dir, setDir] = React.useState(1);
  const count = events.length;
  const safe = Math.min(index, count - 1);
  const touch = React.useRef<number | null>(null);

  const go = (i: number) => {
    const next = Math.max(0, Math.min(count - 1, i));
    if (next === safe) return;
    setDir(next > safe ? 1 : -1);
    setIndex(next);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Events"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(safe - 1);
        if (e.key === 'ArrowRight') go(safe + 1);
      }}
      onPointerDown={(e) => (touch.current = e.clientX)}
      onPointerUp={(e) => {
        if (touch.current === null) return;
        const dx = e.clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 60) go(safe + (dx < 0 ? 1 : -1));
      }}
      className="mt-10 focus-visible:outline-none"
    >
      <div className="-mx-20 overflow-x-clip px-20 pb-20 pt-6">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={events[safe].id}
            custom={dir}
            initial={{ opacity: 0, x: dir * 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -48 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            aria-live="polite"
          >
            <EventSlide event={events[safe]} today={today} />
          </motion.div>
        </AnimatePresence>
      </div>

      {count > 1 ? (
        <div className="mt-8 flex items-center justify-between gap-4">
          <span className="font-mono text-xs font-bold tracking-[0.16em] text-[#15171c]">
            {String(safe + 1).padStart(2, '0')} <span className="text-slate-400">/ {String(count).padStart(2, '0')}</span>
          </span>
          <span className="flex gap-1.5">
            {events.map((e, i) => (
              <button
                key={e.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show event ${i + 1}`}
                aria-current={i === safe}
                className={`h-2.5 cursor-pointer transition-all ${i === safe ? 'w-8 bg-[#ff5a2c]' : 'w-2.5 bg-[#15171c]/25 hover:bg-[#15171c]/50'}`}
              />
            ))}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go(safe - 1)}
              disabled={safe === 0}
              aria-label="Previous event"
              className="grid h-11 w-11 cursor-pointer place-items-center border-2 border-[#15171c] transition-colors hover:bg-[#15171c] hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-inherit"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(safe + 1)}
              disabled={safe === count - 1}
              aria-label="Next event"
              className="grid h-11 w-11 cursor-pointer place-items-center border-2 border-[#15171c] transition-colors hover:bg-[#15171c] hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-inherit"
            >
              <ArrowRight className="h-5 w-5" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Zig-zag tear line, as a clip-path: `side` is the edge that carries the teeth. */
function tearPath(side: 'right' | 'left'): string {
  const teeth = 14;
  const d = 7; // tooth depth in px
  const pts: string[] = [];
  if (side === 'right') {
    pts.push('0 0', `calc(100% - ${d}px) 0`);
    for (let i = 0; i < teeth; i++) {
      const y = ((i + 0.5) / teeth) * 100;
      const y2 = ((i + 1) / teeth) * 100;
      pts.push(`100% ${y}%`, `calc(100% - ${d}px) ${y2}%`);
    }
    pts.push('0 100%');
  } else {
    pts.push(`${d}px 0`, '100% 0', '100% 100%', `${d}px 100%`);
    for (let i = teeth - 1; i >= 0; i--) {
      const y = ((i + 0.5) / teeth) * 100;
      const y2 = (i / teeth) * 100;
      pts.push(`0 ${y}%`, `${d}px ${y2}%`);
    }
  }
  return `polygon(${pts.join(', ')})`;
}

/** A past event: the same ticket, smaller, torn straight through after the poster like a used boarding pass. */
function PastTicket({ event, full = false }: { event: Event; full?: boolean }) {
  const p = parts(event.date);
  const external = /^https?:\/\//i.test(event.link || '');
  const body = (
    <>
      {/* Torn-off stub: the poster, leaning slightly away */}
      <div
        style={{ clipPath: tearPath('right') }}
        className="relative w-[30%] shrink-0 -rotate-[1.5deg] overflow-hidden rounded-l-2xl bg-black transition-transform duration-300 group-hover:-translate-x-1 group-hover:-rotate-[2.5deg]"
      >
        {event.image ? (
          <>
            <div className="absolute inset-0 flex items-center justify-center p-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={event.image} alt={event.title} draggable={false} className="max-h-full max-w-full object-contain grayscale ring-1 ring-white/20" />
            </div>
          </>
        ) : (
          <div className="absolute inset-0 bg-[#1f63d1]" />
        )}
      </div>

      {/* The rest of the ticket */}
      <div
        style={{ clipPath: tearPath('left') }}
        className="ml-1 flex min-w-0 flex-1 flex-col justify-center rounded-r-2xl bg-white py-5 pl-7 pr-5 text-[#15171c]"
      >
        {p ? (
          <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.2em] text-[#ff5a2c]">
            {p.d} {p.m} {p.y}
          </p>
        ) : null}
        <h3 className={`mt-1.5 font-bold tracking-[-0.01em] ${full ? 'text-[1.3rem] leading-[1.15]' : 'line-clamp-2 text-[1.05rem] leading-[1.2]'}`}>{event.title}</h3>
        {event.time || event.venue ? (
          <p className="mt-2 text-xs text-slate-500">{[event.time, event.venue].filter(Boolean).join('  ·  ')}</p>
        ) : null}
        {full && event.description ? <p className="mt-3 text-sm leading-relaxed text-[#424245]">{event.description}</p> : null}
        {full && event.tags?.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {event.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-[#15171c]/40 px-2.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-[0.12em] text-[#15171c]">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        {event.link ? (
          <span className="mt-3 inline-flex items-center gap-1 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[#15171c] group-hover:text-[#ff5a2c]">
            Details <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </span>
        ) : null}
      </div>
    </>
  );

  const cls = `group flex drop-shadow-[0_14px_18px_rgba(17,19,24,0.25)] ${full ? 'min-h-[11rem]' : 'min-h-[9.5rem]'}`;
  return event.link ? (
    <a href={event.link} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className={cls}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Past events as a list of rows; opening one drops its torn ticket down underneath. */
function PastList({ events }: { events: Event[] }) {
  const [open, setOpen] = React.useState<string | null>(null);
  return (
    <ul className="mt-6 space-y-3">
      {events.map((event) => {
        const p = parts(event.date);
        const isOpen = open === event.id;
        return (
          <li key={event.id} className="border-2 border-[#15171c] bg-white">
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : event.id)}
              aria-expanded={isOpen}
              aria-controls={`past-${event.id}`}
              className={`flex w-full cursor-pointer items-center gap-4 px-4 py-4 text-left transition-colors sm:px-5 ${isOpen ? 'bg-[#15171c] text-white' : 'hover:bg-[#f3f5f9]'}`}
            >
              <span className="shrink-0 bg-[#1f63d1] px-3 py-1.5 font-mono text-xs font-bold tracking-[0.14em] text-white">
                {p?.y ?? '—'}
              </span>
              <span className="min-w-0 flex-1 truncate text-[0.98rem] font-bold sm:text-[1.1rem]">{event.title}</span>
              {p ? (
                <span className={`hidden font-mono text-xs font-bold uppercase tracking-[0.14em] sm:block ${isOpen ? 'text-white/70' : 'text-slate-500'}`}>
                  {p.d} {p.m}
                </span>
              ) : null}
              <ChevronDown className={`h-5 w-5 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-[#ff7a4d]' : ''}`} aria-hidden />
            </button>
            <AnimatePresence initial={false}>
              {isOpen ? (
                <motion.div
                  id={`past-${event.id}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden bg-[#f3f5f9]"
                >
                  <div className="p-5 sm:p-6">
                    <PastTicket event={event} full />
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}

function NewsList({ news }: { news: News[] }) {
  const [shown, setShown] = React.useState(NEWS_PAGE);

  if (news.length === 0) {
    return <p className="mt-10 max-w-xl text-lg text-[#424245]">No news yet. Updates from the lab will appear here.</p>;
  }

  return (
    <>
      <ol className="mt-4">
        {news.slice(0, shown).map((item, i) => {
          const p = parts(item.date);
          return (
            <li key={item.id} className="grid gap-4 border-b border-[#15171c]/20 py-8 md:grid-cols-[9rem_1fr] md:gap-10">
              <div>
                {p ? (
                  <>
                    <p className="bx-heavy text-[2.6rem] leading-none text-[#1f63d1]">{p.d}</p>
                    <p className="mt-1 font-mono text-xs font-bold tracking-[0.18em] text-[#15171c]">
                      {p.m} {p.y}
                    </p>
                  </>
                ) : (
                  <p className="font-mono text-xs text-slate-500">{formatDate(item.date)}</p>
                )}
              </div>
              <div>
                <h3 className={`font-bold leading-[1.15] tracking-[-0.01em] text-[#15171c] ${i === 0 ? 'text-[1.6rem] sm:text-[2.2rem]' : 'text-[1.25rem] sm:text-[1.6rem]'}`}>
                  {item.title}
                </h3>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#424245]">{item.description}</p>
                <ReadMore link={item.link} />
              </div>
            </li>
          );
        })}
      </ol>

      {news.length > shown ? (
        <div className="mt-10">
          <button
            type="button"
            onClick={() => setShown((n) => n + NEWS_PAGE)}
            className="flex cursor-pointer items-center gap-6 border-l-[5px] border-[#ff5a2c] bg-[#15171c] py-3.5 pl-5 pr-5 text-white transition-colors hover:bg-[#ff5a2c]"
          >
            <span className="bx-heavy text-sm uppercase">Show more</span>
            <span className="font-mono text-xs text-white/70">{news.length - shown} left</span>
          </button>
        </div>
      ) : null}
    </>
  );
}

export default function EventsDispatch({ events, news, buildDay }: { events: Event[]; news: News[]; buildDay: string }) {
  const searchParams = useSearchParams();
  const [tab, setTab] = React.useState<Tab>(searchParams.get('tab') === 'news' ? 'news' : 'events');
  const [now, setNow] = React.useState<Date | null>(null);
  const today = now ? localDay(now) : buildDay;

  // The page re-checks every minute, so an event moves out of the carousel soon after it finishes
  React.useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const choose = (next: Tab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    window.history.replaceState(null, '', url);
  };

  // Upcoming events fill the carousel, soonest first. With none upcoming, the latest past event is featured instead.
  // The carousel holds every event that has not finished, soonest first. An event that has finished moves to "Past events"
  // only while another event is still to come. If it was the last one, it stays featured so the carousel is never empty.
  const { featured, pastList } = React.useMemo(() => {
    const at = now ?? new Date(`${buildDay}T00:00:00`);
    const upcoming = events.filter((e) => !hasEnded(e, at)).sort((a, b) => a.date.localeCompare(b.date));
    const past = events.filter((e) => hasEnded(e, at)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return upcoming.length > 0
      ? { featured: upcoming, pastList: past }
      : { featured: past.slice(0, 1), pastList: past.slice(1) };
  }, [events, now, buildDay]);

  const sortedNews = React.useMemo(() => [...news].sort((a, b) => (b.date || '').localeCompare(a.date || '')), [news]);

  const dark = false;
  const tabs: [Tab, string, number][] = [
    ['events', 'Events', events.length],
    ['news', 'News', news.length],
  ];

  return (
    <section
      aria-label="Events and news"
      className={`py-14 transition-colors duration-500 md:py-20 ${dark ? 'bg-[#111318] text-white' : 'bg-white text-[#15171c]'}`}
    >
      <div className="shell">
        <div role="tablist" aria-label="Events and news" className={`flex items-end gap-8 border-b-2 pb-4 sm:gap-12 ${dark ? 'border-white' : 'border-[#15171c]'}`}>
          {tabs.map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`tab-${key}`}
              aria-selected={tab === key}
              aria-controls={`panel-${key}`}
              onClick={() => choose(key)}
              className={`group relative flex cursor-pointer items-start gap-2 transition-opacity ${tab === key ? 'opacity-100' : 'opacity-35 hover:opacity-70'}`}
            >
              <span className="bx-heavy text-[2.2rem] leading-[1.05] sm:text-[3.2rem]">{label}</span>
              <span className="mt-1 bg-[#ff5a2c] px-2 py-1 font-mono text-[0.7rem] font-bold tracking-[0.14em] text-white">
                {String(count).padStart(2, '0')}
              </span>
              {tab === key ? (
                <motion.span layoutId="tab-underline" className="absolute -bottom-[1.2rem] left-0 right-0 h-1.5 bg-[#ff5a2c]" />
              ) : null}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            role="tabpanel"
            id={`panel-${tab}`}
            aria-labelledby={`tab-${tab}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            {tab === 'events' ? (
              featured.length > 0 ? (
                <>
                  <EventsCarousel events={featured} today={today} />
                  {pastList.length > 0 ? (
                    <div className="mt-14">
                      <div className="flex items-end justify-between gap-4 border-b-2 border-[#15171c] pb-3">
                        <h3 className="bx-heavy text-[1.4rem] leading-[1.05] sm:text-[1.9rem]">Past events</h3>
                        <span className="font-mono text-xs font-bold tracking-[0.16em] text-slate-500">{String(pastList.length).padStart(2, '0')}</span>
                      </div>
                      <PastList events={pastList} />
                    </div>
                  ) : null}
                </>
              ) : (
                <p className="mt-10 max-w-xl text-lg text-[#424245]">
                  Nothing is scheduled right now. Workshops, seminars and talks hosted by the lab will appear here.
                </p>
              )
            ) : (
              <NewsList news={sortedNews} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
