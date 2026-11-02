'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Event, PictureGroup } from '@/lib/types';
import { formatDate } from '@/components/public/format';

type Slide = { id: string; image: string; title: string; meta: string; badge: string; href: string };

/** Shown until real photos exist; replaced automatically once pictures or events exist. */
const PLACEHOLDER_SLIDES: Slide[] = [
  { id: 'p1', image: '/media/pictures/demo_pic/photo-01.webp', title: 'Lab Moments & Activities', meta: 'BrainX Lab', badge: 'Pictures', href: '/pictures' },
  { id: 'p2', image: '/media/pictures/demo_pic/photo-05.webp', title: 'Workshops & Research Life', meta: 'BrainX Lab', badge: 'Pictures', href: '/pictures' },
  { id: 'p3', image: '/media/pictures/demo_pic/photo-03.webp', title: 'Team and Collaborations', meta: 'BrainX Lab', badge: 'Pictures', href: '/pictures' },
];

/**
 * Image carousel of the latest lab moments and events. Plays recent photos from both events and the pictures gallery.
 * Clicking a slide navigates to the relevant page (/events or /pictures). Auto-advances, pauses on hover, and supports swipe.
 */
export default function EventsImageCarousel({
  events = [],
  pictures = [],
  bleed = false,
}: {
  events?: Event[];
  pictures?: PictureGroup[];
  /** Fill the parent edge to edge, with no frame, corners or shadow (used for the full-bleed hero) */
  bleed?: boolean;
}) {
  // Items ticked "Show on home page" in the admin come first, newest first, using their main image / thumbnail
  const pinnedEvents: { slide: Slide; date: string }[] = (events ?? [])
    .filter((event) => event.showOnHome && event.image)
    .map((event) => ({
      slide: {
        id: `pin-event-${event.id}`,
        image: event.image,
        title: event.title,
        meta: [formatDate(event.date), event.venue].filter(Boolean).join(' · '),
        badge: event.tags?.[0] || 'Event',
        href: event.link || '/events',
      },
      date: event.date || '',
    }));
  const pinnedPictures: { slide: Slide; date: string }[] = (pictures ?? [])
    .filter((group) => group.showOnHome && (group.thumbnail || group.images?.[0]))
    .map((group) => ({
      slide: {
        id: `pin-pic-${group.id}`,
        image: group.thumbnail || group.images[0],
        title: group.name,
        meta: [formatDate(group.date), group.description ? group.description.slice(0, 52) + (group.description.length > 52 ? '…' : '') : ''].filter(Boolean).join(' · '),
        badge: group.tags?.[0] || 'Pictures',
        href: '/pictures',
      },
      date: group.date || '',
    }));
  const pinnedSlides = [...pinnedEvents, ...pinnedPictures]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((item) => item.slide);

  const eventSlides: { slide: Slide; date: string }[] = (events ?? [])
    .filter((event) => Boolean(event.image) && !event.showOnHome)
    .map((event) => ({
      slide: {
        id: `event-${event.id}`,
        image: event.image,
        title: event.title,
        meta: [formatDate(event.date), event.venue].filter(Boolean).join(' · '),
        badge: event.tags?.[0] || 'Event',
        href: event.link || '/events',
      },
      date: event.date || '',
    }));

  const pictureSlides: { slide: Slide; date: string }[] = (pictures ?? [])
    .filter((group) => !group.showOnHome)
    .flatMap((group) => {
      const photos = group.images && group.images.length > 0 ? group.images : (group.thumbnail ? [group.thumbnail] : []);
      // Feature up to 3 photos from recent albums
      const selected = photos.slice(0, 3);
      return selected.map((img, i) => ({
        slide: {
          id: `pic-${group.id}-${i}`,
          image: img,
          title: group.name,
          meta: [formatDate(group.date), group.description ? group.description.slice(0, 52) + (group.description.length > 52 ? '…' : '') : ''].filter(Boolean).join(' · '),
          badge: group.tags?.[0] || 'Pictures',
          href: '/pictures',
        },
        date: group.date || '',
      }));
    });

  const recentSlides = [...eventSlides, ...pictureSlides]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((item) => item.slide);
  const combinedSlides = [...pinnedSlides, ...recentSlides].slice(0, 8);

  const slides = combinedSlides.length > 0 ? combinedSlides : PLACEHOLDER_SLIDES;
  const count = slides.length;

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchX, setTouchX] = useState<number | null>(null);
  const [aspects, setAspects] = useState<Record<string, number>>({});

  const go = useCallback((dir: 1 | -1) => setIndex((i) => (i + dir + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => go(1), 4500);
    return () => window.clearInterval(timer);
  }, [count, paused, go, index]);

  const slide = slides[index % count];
  const tall = (aspects[slide.id] ?? 1.5) < (bleed ? 0.6 : 1.05);

  return (
    <div
      className={`group/carousel relative w-full ${bleed ? 'h-full' : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Latest from the lab"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(1);
        }
      }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => setTouchX(e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        if (touchX === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchX) - touchX;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        setTouchX(null);
      }}
    >
      <div className={`relative ${bleed ? 'h-full' : ''}`}>
        <Link
          href={slide.href}
          aria-label={`${slide.title} — open ${slide.badge}`}
          className={`relative block w-full overflow-hidden bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
            bleed ? 'h-full' : 'aspect-[16/9] rounded-2xl border border-slate-200 shadow-[0_1px_2px_rgba(11,16,32,0.06),0_16px_36px_-20px_rgba(11,16,32,0.35)] focus-visible:ring-navy-600 focus-visible:ring-offset-2'
          }`}
        >
          <AnimatePresence initial={false}>
            <motion.span
              key={slide.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              className={`absolute inset-0 block ${bleed ? 'bg-[#0c0c0d]' : 'bg-[#e6eaf0]'}`}
            >
              {/* Portrait photos keep their own shape over a soft, light copy of themselves; everything else simply fills the card */}
              {tall ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slide.image}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-2xl saturate-[0.9]"
                />
              ) : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.image}
                alt=""
                draggable={false}
                ref={(img) => {
                  if (img?.complete && img.naturalWidth && img.naturalHeight) {
                    const ratio = img.naturalWidth / img.naturalHeight;
                    setAspects((prev) => (prev[slide.id] === ratio ? prev : { ...prev, [slide.id]: ratio }));
                  }
                }}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth && img.naturalHeight) {
                    const ratio = img.naturalWidth / img.naturalHeight;
                    setAspects((prev) => (prev[slide.id] === ratio ? prev : { ...prev, [slide.id]: ratio }));
                  }
                }}
                className={`absolute inset-0 h-full w-full transition-transform duration-[1200ms] ease-out group-hover/carousel:scale-[1.03] motion-reduce:transition-none ${tall ? 'object-contain' : (bleed ? 'object-cover object-[62%_40%]' : 'object-cover object-[50%_35%]')}`}
              />
            </motion.span>
          </AnimatePresence>

          {/* Gradient only where the caption sits */}
          <span className={`pointer-events-none absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-[#0b1220]/65 via-[#0b1220]/15 to-transparent ${bleed ? 'hidden' : ''}`} />

          <span
            className={
              bleed
                ? 'absolute bottom-8 right-8 z-10 hidden max-w-[20rem] items-end gap-3 text-right text-white xl:flex'
                : 'absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white sm:p-6'
            }
          >
            <span className="min-w-0">
              <span className={`block font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] ${bleed ? 'text-white/75' : 'text-[#ff8a72]'}`}>{slide.badge}</span>
              <span className={`mt-1.5 block truncate leading-tight tracking-tight ${bleed ? 'text-[1.05rem] font-medium' : 'font-display text-xl font-semibold sm:text-[1.65rem]'}`}>{slide.title}</span>
              {slide.meta ? <span className="mt-1 block truncate text-[0.86rem] text-white/85">{slide.meta}</span> : null}
            </span>
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#111827] transition-transform duration-300 group-hover/carousel:-translate-y-0.5 group-hover/carousel:translate-x-0.5"
            >
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </span>
        </Link>
      </div>

      {count > 1 ? (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous event photo"
            className={`${bleed ? 'hidden' : ''} absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md transition hover:bg-white hover:text-black group-hover/carousel:opacity-100 focus-visible:opacity-100 cursor-pointer`}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next event photo"
            className={`${bleed ? 'hidden' : ''} absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-md transition hover:bg-white hover:text-black group-hover/carousel:opacity-100 focus-visible:opacity-100 cursor-pointer`}
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className={bleed ? 'absolute right-5 top-5 z-10 flex items-center rounded-full bg-black/35 px-1.5 sm:right-6 sm:top-6' : 'mt-1.5 flex items-center justify-center'} role="tablist" aria-label="Choose a photo">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index % count}
                aria-label={`Show ${s.title}`}
                onClick={() => setIndex(i)}
                className="group/dot grid h-5 min-w-5 cursor-pointer place-items-center focus-visible:outline-none"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-navy-600 group-focus-visible/dot:ring-offset-2 ${
                    i === index % count ? (bleed ? 'w-5 bg-white' : 'w-5 bg-[#111827]') : bleed ? 'w-1.5 bg-white/50 group-hover/dot:bg-white/80' : 'w-1.5 bg-[#c7d0dc] group-hover/dot:bg-[#9aa8ba]'
                  }`}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
