'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import type { PictureGroup } from '@/lib/types';

/**
 * Placeholder galleries shown until real event galleries are uploaded from the admin page.
 * They disappear automatically as soon as one real (non-demo) group exists.
 */
const PLACEHOLDER_GROUPS: PictureGroup[] = [
  {
    id: 'placeholder-event-1',
    name: 'Your first event gallery',
    date: '',
    description: 'Photos from a lab event will appear here once a gallery is added from the admin page.',
    thumbnail: '/media/pictures/demo_pic/photo-01.webp',
    images: [
      '/media/pictures/demo_pic/photo-01.webp',
      '/media/pictures/demo_pic/photo-02.webp',
      '/media/pictures/demo_pic/photo-03.webp',
      '/media/pictures/demo_pic/photo-04.webp',
    ],
  },
  {
    id: 'placeholder-event-2',
    name: 'Another moment, captured',
    date: '',
    description: 'Each event gets its own gallery. Click an album to open every photo from that day.',
    thumbnail: '/media/pictures/demo_pic/photo-05.webp',
    images: [
      '/media/pictures/demo_pic/photo-05.webp',
      '/media/pictures/demo_pic/photo-06.webp',
      '/media/pictures/demo_pic/photo-07.webp',
    ],
  },
];

const DEMO_IDS = new Set(['demo_pic', 'demo-gallery']);
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function isDemoGroup(group: PictureGroup): boolean {
  return DEMO_IDS.has(group.id) || /placeholder/i.test(group.name);
}

function dateLabel(date: string): string {
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(date || '');
  if (!m) return '';
  return [m[3] ? String(Number(m[3])) : '', m[2] ? MONTHS[Number(m[2]) - 1] : '', m[1]].filter(Boolean).join(' ');
}

type View = { groupId: string; image: number };

/** A stack of prints: the cover on top, two more fanned out beneath it. Pointing at it spreads them. */
function PrintStack({ group, priority }: { group: PictureGroup; priority: boolean }) {
  const cover = group.thumbnail || group.images[0];
  const rest = group.images.filter((src) => src !== cover);
  const back = [rest[0] ?? cover, rest[1] ?? rest[0] ?? cover];
  const print = 'absolute inset-[3%] bg-white p-2.5 pb-9 shadow-[0_10px_24px_-10px_rgba(17,19,24,0.55)] transition-all duration-500 ease-out';

  return (
    <div className="relative aspect-[4/3] w-full">
      <div className={`${print} -rotate-[6deg] group-hover:-translate-x-[7%] group-hover:-rotate-[11deg]`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={back[0]} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover grayscale" />
      </div>
      <div className={`${print} rotate-[5deg] group-hover:translate-x-[7%] group-hover:rotate-[10deg]`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={back[1]} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover grayscale" />
      </div>
      <div className={`${print} rotate-[-1deg] group-hover:-translate-y-[3%] group-hover:rotate-0`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          draggable={false}
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  );
}

export default function Gallery({ groups }: { groups: PictureGroup[] }) {
  const displayGroups = useMemo(() => {
    const real = groups.filter((group) => !isDemoGroup(group) && group.images.length > 0);
    const list = real.length > 0 ? real : PLACEHOLDER_GROUPS;
    return [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [groups]);

  const years = useMemo(
    () => [...new Set(displayGroups.map((g) => (g.date || '').slice(0, 4)).filter(Boolean))].sort().reverse(),
    [displayGroups],
  );
  const [year, setYear] = useState<string>('all');
  const visible = displayGroups.filter((g) => year === 'all' || (g.date || '').startsWith(year));

  const [view, setView] = useState<View | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const currentGroup = view ? displayGroups.find((g) => g.id === view.groupId) ?? null : null;
  const total = currentGroup?.images.length ?? 0;

  const step = useCallback(
    (delta: number) => {
      setView((prev) => {
        if (!prev) return prev;
        const group = displayGroups.find((g) => g.id === prev.groupId);
        if (!group || group.images.length === 0) return prev;
        const count = group.images.length;
        return { groupId: prev.groupId, image: (prev.image + delta + count) % count };
      });
    },
    [displayGroups],
  );

  return (
    <>
      {/* Year filter, only when there is more than one year to choose from */}
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#15171c] pb-4">
          <h2 className="bx-heavy text-[1.8rem] leading-[1.05] text-[#15171c] sm:text-[2.6rem]">Albums</h2>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by year">
            {years.length > 1
              ? (['all', ...years] as string[]).map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYear(y)}
                    aria-pressed={year === y}
                    className={`cursor-pointer border-2 border-[#15171c] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.08em] transition-colors ${
                      year === y ? 'bg-[#15171c] text-white' : 'bg-white text-[#15171c] hover:bg-[#ff5a2c] hover:text-white'
                    }`}
                  >
                    {y === 'all' ? 'All' : y}
                  </button>
                ))
              : null}
            <span className="bg-[#ff5a2c] px-3 py-1.5 font-mono text-xs font-bold tracking-[0.16em] text-white">
              {String(visible.length).padStart(2, '0')}
            </span>
          </div>
        </div>

        <ul className="mt-12 grid gap-x-12 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((group, index) => (
            <motion.li
              key={group.id}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Open album: ${group.name}`}
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  const thumbIndex = group.images.indexOf(group.thumbnail);
                  setView({ groupId: group.id, image: Math.max(0, thumbIndex) });
                }}
                className="group block w-full cursor-pointer text-left focus-visible:outline-none"
              >
                <PrintStack group={group} priority={index === 0} />

                <div className="mt-5 flex items-start gap-4 border-t-2 border-[#15171c] pt-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.18em] text-[#1f63d1]">
                      {dateLabel(group.date) || 'Album'}
                    </p>
                    <h3 className="mt-1.5 text-[1.3rem] font-bold leading-[1.2] tracking-[-0.01em] text-[#15171c] decoration-[#ff5a2c] decoration-[3px] underline-offset-[5px] group-hover:underline">
                      {group.name}
                    </h3>
                    {group.description ? (
                      <p className="mt-2 line-clamp-2 text-[0.95rem] leading-relaxed text-[#6b7280]">{group.description}</p>
                    ) : null}
                  </div>
                  <span className="shrink-0 bg-[#15171c] px-2.5 py-1.5 font-mono text-xs font-bold tracking-[0.1em] text-white transition-colors group-hover:bg-[#ff5a2c]">
                    {group.images.length}
                    <span className="ml-1 text-white/60">PH</span>
                  </span>
                </div>
              </button>
            </motion.li>
          ))}
        </ul>
      </div>

      {/* ── Album viewer ───────────────────────────────────────────────── */}
      <Dialog.Root open={view !== null} onOpenChange={(open) => !open && setView(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0b0d11]/95 backdrop-blur-md data-[state=open]:animate-overlay-in" />
          <Dialog.Content
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              triggerRef.current?.focus();
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') {
                event.preventDefault();
                step(-1);
              } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                step(1);
              }
            }}
            className="fixed inset-0 z-50 flex flex-col px-4 pb-4 pt-5 text-white focus:outline-none sm:px-8 data-[state=open]:animate-content-in"
          >
            <Dialog.Title className="sr-only">
              {currentGroup ? `${currentGroup.name}, photo ${(view?.image ?? 0) + 1} of ${total}` : 'Gallery'}
            </Dialog.Title>
            <Dialog.Description className="sr-only">
              Use the left and right arrow keys to move between photos, and Escape to close.
            </Dialog.Description>

            <div className="flex items-start justify-between gap-4 border-b-2 border-white/80 pb-4">
              <div className="min-w-0">
                <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#6b9bff]">
                  {currentGroup ? dateLabel(currentGroup.date) : ''}
                </p>
                <p className="mt-1 truncate text-lg font-bold tracking-[-0.01em] sm:text-2xl">{currentGroup?.name}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span aria-live="polite" className="bg-[#1f63d1] px-3 py-1.5 font-mono text-xs font-bold tracking-[0.14em]">
                  {String((view?.image ?? 0) + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                </span>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close gallery"
                    className="grid h-10 w-10 cursor-pointer place-items-center border-2 border-white/80 text-white transition-colors hover:bg-white hover:text-[#15171c]"
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                </Dialog.Close>
              </div>
            </div>

            <div className="relative mt-4 flex min-h-0 flex-1 items-center justify-center">
              <AnimatePresence mode="wait" initial={false}>
                {currentGroup && view ? (
                  <motion.img
                    key={`${currentGroup.id}-${view.image}`}
                    src={currentGroup.images[view.image]}
                    alt={`${currentGroup.name}, photo ${view.image + 1} of ${total}`}
                    initial={{ opacity: 0, scale: 0.985 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    draggable={false}
                    className="max-h-full max-w-full object-contain shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15"
                  />
                ) : null}
              </AnimatePresence>

              {total > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous photo"
                    className="absolute left-0 top-1/2 grid h-12 w-12 -translate-y-1/2 cursor-pointer place-items-center border-2 border-white/80 bg-[#0b0d11]/70 text-white transition-colors hover:bg-white hover:text-[#15171c] sm:left-2"
                  >
                    <ArrowLeft className="h-5 w-5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next photo"
                    className="absolute right-0 top-1/2 grid h-12 w-12 -translate-y-1/2 cursor-pointer place-items-center border-2 border-white/80 bg-[#0b0d11]/70 text-white transition-colors hover:bg-white hover:text-[#15171c] sm:right-2"
                  >
                    <ArrowRight className="h-5 w-5" aria-hidden />
                  </button>
                </>
              ) : null}
            </div>

            {currentGroup && total > 1 ? (
              <ul className="mx-auto mt-4 flex max-w-full gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
                {currentGroup.images.map((src, i) => (
                  <li key={`${src}-${i}`} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setView({ groupId: currentGroup.id, image: i })}
                      aria-label={`Show photo ${i + 1}`}
                      aria-current={view?.image === i}
                      className={`block h-10 w-14 cursor-pointer overflow-hidden border-2 transition-all sm:h-14 sm:w-20 ${
                        view?.image === i ? 'border-[#ff5a2c] opacity-100' : 'border-transparent opacity-50 hover:opacity-90'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
