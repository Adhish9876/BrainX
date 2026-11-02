'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, CaretLeft, X } from '@phosphor-icons/react';

export type DrawerItem = { id: string; title: string; when: string; kind: string; href: string; external: boolean; summary?: string };

const ACCENT = '#d4472b';

/**
 * A small "Latest" tab that slides in from the right edge of the hero after a moment, showing the newest
 * headline. Clicking it pulls out a panel with the latest news and publications, over the hero, without
 * leaving the page. Closes with the X, the Escape key, or a click outside.
 */
export default function HeroLatestDrawer({ news, papers }: { news: DrawerItem[]; papers: DrawerItem[] }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'news' | 'papers'>('news');
  const panelRef = useRef<HTMLDivElement | null>(null);
  const tabRef = useRef<HTMLButtonElement | null>(null);

  // The teaser arrives after the headline has settled
  useEffect(() => {
    const t = window.setTimeout(() => setShown(true), reduce ? 0 : 1400);
    return () => window.clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        tabRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node) && !tabRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown);
    panelRef.current?.querySelector<HTMLElement>('button, a')?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  const lead = news[0] ?? papers[0];
  if (!lead) return null;
  const items = tab === 'news' ? news : papers;
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-full max-w-[25rem] items-center sm:flex">
      {/* Teaser tab */}
      <AnimatePresence>
        {shown && !open ? (
          <motion.button
            ref={tabRef}
            key="teaser"
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="hero-latest-panel"
            initial={reduce ? false : { x: 80, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={{ duration: 0.6, ease }}
            whileHover={reduce ? undefined : { x: -6 }}
            className="pointer-events-auto group ml-auto flex max-w-[19rem] cursor-pointer items-center gap-3 border-l-[5px] border-[#ff5a2c] bg-white py-3.5 pl-3 pr-5 text-left shadow-[0_18px_40px_-16px_rgba(0,0,0,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4472b]"
          >
            <CaretLeft weight="bold" className="h-4 w-4 shrink-0 text-[#5b616e] transition-transform group-hover:-translate-x-0.5" aria-hidden />
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em]" style={{ color: ACCENT }}>
                <span className="relative flex h-2 w-2">
                  {!reduce ? <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ backgroundColor: ACCENT }} /> : null}
                  <span className="relative inline-flex h-2 w-2 rounded-full" style={{ backgroundColor: ACCENT }} />
                </span>
                Latest news
              </span>
              <span className="mt-1 line-clamp-2 block text-[0.92rem] font-semibold leading-snug text-[#15171c]">{lead.title}</span>
            </span>
          </motion.button>
        ) : null}
      </AnimatePresence>

      {/* Panel: full-height, solid. Charcoal header and footer framing a clean white list */}
      <AnimatePresence>
        {open ? (
          <motion.aside
            ref={panelRef}
            key="panel"
            id="hero-latest-panel"
            role="dialog"
            aria-label="Latest news and publications"
            initial={reduce ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.55, ease }}
            className="pointer-events-auto absolute inset-y-0 right-0 flex w-[min(25rem,calc(100vw-2rem))] flex-col bg-white text-[#15171c] shadow-[-30px_0_70px_-20px_rgba(0,0,0,0.55)]"
          >
            <div className="relative overflow-hidden border-l-[5px] border-[#1f63d1] bg-[#111318] px-6 pt-5 text-white">
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="absolute right-4 top-4 z-10 grid h-8 w-8 cursor-pointer place-items-center text-white ring-1 ring-white/60 transition-colors hover:bg-white hover:text-[#15171c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X weight="bold" className="h-4 w-4" aria-hidden />
              </button>
              <div role="tablist" className="relative flex gap-6 pt-5">
                {(
                  [
                    ['news', 'News'],
                    ['papers', 'Publications'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tab === key}
                    onClick={() => setTab(key)}
                    className={`bx-heavy relative cursor-pointer pb-3 text-[0.8rem] uppercase tracking-[0.02em] transition-colors focus-visible:outline-none focus-visible:underline ${
                      tab === key ? 'text-white' : 'text-white/65 hover:text-white'
                    }`}
                  >
                    {label}
                    {tab === key ? <motion.span layoutId="hero-latest-underline" className="absolute inset-x-0 bottom-0 h-[3px] bg-[#3b7bff]" /> : null}
                  </button>
                ))}
              </div>
            </div>

            <ul role="tabpanel" className="min-h-0 flex-1 overflow-y-auto px-6">
              {items.length === 0 ? (
                <li className="py-10 text-sm text-[#5b616e]">Nothing here yet.</li>
              ) : (
                items.map((it, i) => {
                  const props = it.external ? { href: it.href, target: '_blank', rel: 'noopener noreferrer' } : { href: it.href };
                  const Tag = it.external ? 'a' : Link;
                  return (
                    <motion.li
                      key={`${tab}-${it.id}`}
                      initial={reduce ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: reduce ? 0 : 0.12 + i * 0.07 }}
                      className="border-b-2 border-[#15171c] last:border-b-0"
                    >
                      <Tag {...(props as any)} className="group relative block py-5 pl-1 transition-colors hover:bg-[#f3f5f9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#ff5a2c]">
                        <span className="flex flex-wrap items-center gap-2.5">
                          {it.kind ? (
                            <span
                              className="px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-[0.12em] text-white"
                              style={{ backgroundColor: /grant|fund|award/i.test(it.kind) ? '#e8502f' : '#15171c' }}
                            >
                              {it.kind}
                            </span>
                          ) : null}
                          <span className="font-mono text-[0.6rem] font-medium uppercase tracking-[0.12em] text-[#8a909c]">{it.when}</span>
                        </span>
                        <span className="mt-3 flex items-start justify-between gap-4">
                          <span className="text-[0.98rem] font-bold leading-[1.3] tracking-[-0.005em] text-[#15171c]">{it.title}</span>
                          <ArrowUpRight weight="bold" className="mt-1 h-4 w-4 shrink-0 text-[#ff5a2c] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                        </span>
                        {it.summary ? <span className="mt-2 line-clamp-2 block text-[0.76rem] font-normal leading-[1.55] text-[#6b7280]">{it.summary}</span> : null}
                      </Tag>
                    </motion.li>
                  );
                })
              )}
            </ul>

            <Link
              href={tab === 'news' ? '/events' : '/publications'}
              className="bx-heavy group flex items-center justify-between border-l-[5px] border-[#ff5a2c] bg-[#111318] px-6 py-5 text-[0.85rem] uppercase text-white transition-colors duration-300 hover:bg-[#ff5a2c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
            >
              {tab === 'news' ? 'View all news' : 'View all publications'}
              <ArrowRight weight="bold" className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

