'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import EegWave from '@/components/home/EegWave';
import type { Project } from '@/lib/types';

/** Shown only until a real project exists; replaced automatically once projects are added in the admin. */
const PLACEHOLDERS: Project[] = [
  {
    id: 'placeholder-inhouse',
    category: 'inhouse',
    title: 'Your first project: appears here',
    description:
      'This is a placeholder. Add a project from the admin page, with a title, a description, tags and photos. It will replace this card.',
    image: '',
    images: ['/media/pictures/demo_pic/photo-01.webp', '/media/pictures/demo_pic/photo-05.webp'],
    members: [],
    tags: ['In-house', 'Placeholder'],
    link: '',
  },
  {
    id: 'placeholder-student',
    category: 'students',
    title: 'Student project: placeholder',
    description:
      'A second placeholder, so you can see how the wall fills up. Student and in-house projects share it, and visitors can filter between them.',
    image: '',
    images: ['/media/pictures/demo_pic/photo-03.webp', '/media/pictures/demo_pic/photo-07.webp'],
    members: [],
    tags: ['Students', 'Placeholder'],
    link: '',
  },
];

const isStudent = (p: Project) => p.category === 'students' || p.category === 'student';
const categoryLabel = (p: Project) => (isStudent(p) ? 'Student project' : 'In-house project');
const hasRealLink = (p: Project) => Boolean(p.link) && p.link !== '/projects';

/** "NeuroFeedback: Closed-Loop EEG…" -> ["NeuroFeedback", "Closed-Loop EEG…"] */
function splitTitle(title: string): [string, string] {
  const i = title.indexOf(':');
  if (i > 0 && i <= 30) return [title.slice(0, i).trim(), title.slice(i + 1).trim()];
  return [title, ''];
}

function projectImages(p: Project): string[] {
  const list: string[] = [];
  for (const src of [p.image, ...(p.images ?? [])]) {
    const v = typeof src === 'string' ? src.trim() : '';
    if (v && !list.includes(v)) list.push(v);
  }
  return list;
}

/** Name -> photo for everyone on the team, so a project's members can be shown as faces. */
const TeamPhotos = React.createContext<Record<string, string>>({});
const nameKey = (name: string) => name.trim().toLowerCase();

function initials(name: string): string {
  const parts = name.replace(/^dr\.?\s+/i, '').split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Small overlapping round photos; they fan out on hover and show the name. */
function TeamStack({ members, label = true, size = 'md' }: { members: string[]; label?: boolean; size?: 'sm' | 'md' }) {
  const photos = React.useContext(TeamPhotos);
  const dim = size === 'sm' ? 'h-8 w-8 text-[0.65rem]' : 'h-10 w-10 text-xs';
  return (
    <div className="flex items-center gap-3">
      {label ? (
        <span className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.16em] text-slate-500">Team</span>
      ) : null}
      <ul className="group/stack flex items-center">
        {members.map((name, i) => {
          const src = photos[nameKey(name)];
          return (
            <li
              key={name}
              style={{ zIndex: members.length - i }}
              className="group/face relative -ml-3 transition-[margin] duration-300 first:ml-0 group-hover/stack:ml-1 group-hover/stack:first:ml-0"
            >
              <span
                title={name}
                className={`grid ${dim} place-items-center overflow-hidden rounded-full border-2 border-white bg-slate-300 font-bold text-[#15171c]`}
              >
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt={name} draggable={false} className="h-full w-full object-cover" />
                ) : (
                  initials(name)
                )}
              </span>
              <span className="pointer-events-none absolute left-1/2 top-full z-30 mt-2 -translate-x-1/2 whitespace-nowrap bg-[#15171c] px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover/face:opacity-100">
                {name}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The photo at its own proportions over a blurred, darkened copy of itself: any size or shape of photo
 * looks intentional, and a small one is never stretched.
 */
function Stage({ src, alt, className = '' }: { src?: string; alt: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-[#0b0d11] ${className}`}>
      {src ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 h-full w-full scale-125 object-cover blur-2xl brightness-[0.5] saturate-150"
          />
          <div className="absolute inset-0 flex items-center justify-center p-[7%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              draggable={false}
              className="max-h-full max-w-full object-contain shadow-[0_18px_40px_-14px_rgba(0,0,0,0.75)] ring-1 ring-white/20"
            />
          </div>
        </>
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(135deg,#1c2433,#2a1f1b)]" />
      )}
    </div>
  );
}

/** Clicking a project goes to its own page. Set to false to open it in a pop-up window over this page instead. */
const OPEN_AS_PAGE = true;

const SLIDE_SECONDS = 7;

/** Newest first: projects with a later year in their period lead; otherwise the order they were added in. */
function newestFirst(list: Project[]): Project[] {
  const year = (p: Project) => {
    const years = (p.period || '').match(/\d{4}/g);
    return years ? Math.max(...years.map(Number)) : 0;
  };
  return list.map((p, i) => ({ p, i })).sort((a, b) => year(b.p) - year(a.p) || a.i - b.i).map((x) => x.p);
}

/** The big opener: one large inset card per newest project, the photo melting into a colour field made from itself. */
function Feature({ list, paused, onOpen }: { list: Project[]; paused: boolean; onOpen: (id: string) => void }) {
  const reduce = useReducedMotion();
  const count = list.length;
  const [index, setIndex] = React.useState(0);
  const safe = Math.min(index, Math.max(count - 1, 0));
  const go = (i: number) => setIndex(((i % count) + count) % count);

  React.useEffect(() => {
    if (paused || reduce || count < 2) return;
    const t = window.setTimeout(() => setIndex((n) => (n + 1) % count), SLIDE_SECONDS * 1000);
    return () => window.clearTimeout(t);
  }, [safe, paused, reduce, count]);

  const cur = list[safe];
  const img = cur ? projectImages(cur)[0] : undefined;

  // Wide photos can run large across the card; square or tall ones (product shots) are kept whole in a frame
  const [wide, setWide] = React.useState(false);
  React.useEffect(() => {
    setWide(false);
    if (!img) return;
    const probe = new window.Image();
    probe.onload = () => setWide(probe.naturalWidth / probe.naturalHeight >= 1.25);
    probe.src = img;
    return () => {
      probe.onload = null;
    };
  }, [img]);

  // Layers drift a few pixels against the cursor, so the card has depth
  const mx = useSpring(useMotionValue(0), { stiffness: 80, damping: 20 });
  const my = useSpring(useMotionValue(0), { stiffness: 80, damping: 20 });
  const photoX = useTransform(mx, (v) => v * -14);
  const photoY = useTransform(my, (v) => v * -10);
  const numX = useTransform(mx, (v) => v * 22);
  const numY = useTransform(my, (v) => v * 16);
  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  if (!cur) return null;
  const [name, subtitle] = splitTitle(cur.title);
  const members = cur.members ?? [];
  const meta = [categoryLabel(cur), cur.period, ...(cur.tags ?? []).slice(0, 2)].filter(Boolean) as string[];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Latest projects"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(safe - 1);
        if (e.key === 'ArrowRight') go(safe + 1);
      }}
      onMouseMove={onMove}
      className="relative isolate -mt-16 bg-[#0b0d11] px-3 pb-10 pt-[4.5rem] text-white focus-visible:outline-none sm:-mt-20 sm:px-5 sm:pt-[5.75rem] md:-mt-24 md:px-8 md:pt-[6.75rem]"
    >
      <div className="relative mx-auto h-[min(68svh,37rem)] min-h-[31rem] max-w-[80rem] overflow-hidden rounded-[1.75rem] bg-[#12151c] shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
        {/* Colour field: the photo itself, blurred and dimmed */}
        <AnimatePresence initial={false}>
          <motion.div
            key={cur.id}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="pointer-events-none absolute inset-0"
          >
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img} alt="" draggable={false} className="h-full w-full scale-125 object-cover blur-3xl brightness-[0.55] saturate-150" />
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* A huge hollow numeral and a slow live trace sit behind everything */}
        <motion.div
          aria-hidden="true"
          style={{ x: numX, y: numY }}
          className="pointer-events-none absolute -left-4 -top-10 select-none"
        >
          <span
            key={cur.id}
            className="bx-heavy block text-[16rem] leading-none text-transparent sm:text-[24rem]"
            style={{ WebkitTextStroke: '2px rgba(255,255,255,0.16)' }}
          >
            {String(safe + 1).padStart(2, '0')}
          </span>
        </motion.div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[38%] opacity-60">
          <EegWave labels={false} stroke="#ffffff" strokeOpacity={0.14} />
        </div>

        {/* The sharp photo: large and melting into the field when it is wide, framed and whole when it is not */}
        <motion.div style={{ x: photoX, y: photoY }} className="absolute inset-0">
        <AnimatePresence initial={false}>
          <motion.div
            key={`${cur.id}-${wide}`}
            initial={{ opacity: 0, x: 24, scale: 1.02 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className={
              wide
                ? 'absolute right-0 top-0 h-[52%] w-full lg:inset-y-0 lg:h-full lg:w-[72%] lg:[-webkit-mask-image:linear-gradient(to_right,transparent,#000_38%)] lg:[mask-image:linear-gradient(to_right,transparent,#000_38%)]'
                : 'absolute right-4 top-4 h-[44%] w-[calc(100%-2rem)] overflow-hidden rounded-2xl shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] ring-1 ring-white/20 sm:right-8 sm:top-8 sm:w-[calc(100%-4rem)] lg:bottom-10 lg:right-14 lg:top-10 lg:h-auto lg:w-[52%]'
            }
          >
            {img ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={img}
                alt={cur.title}
                draggable={false}
                className={`${wide ? 'h-full w-full object-cover' : 'h-full w-full bg-white object-contain p-3 sm:p-6'} bx-push`}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
        </motion.div>

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0b0d11]/85 via-[#0b0d11]/35 to-transparent" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#0b0d11]/90 via-[#0b0d11]/40 to-transparent" />

        {/* Words */}
        <div className="absolute inset-x-0 bottom-0 p-6 pb-16 sm:p-9 sm:pb-20 lg:p-12 lg:pb-20">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={cur.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="max-w-[40rem]"
            >
              <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.95rem] font-semibold text-white/90">
                {meta.map((m, i) => (
                  <React.Fragment key={m}>
                    {i > 0 ? <span aria-hidden="true" className="h-1 w-1 rounded-full bg-white/50" /> : null}
                    <span>{m}</span>
                  </React.Fragment>
                ))}
              </p>
              <h2 className="bx-heavy mt-3 break-words text-[2.2rem] leading-[1.03] sm:text-[3rem] lg:text-[3rem]">{name}</h2>
              {subtitle ? <p className="mt-2 text-lg font-semibold text-white/90 sm:text-xl">{subtitle}</p> : null}
              <p className="mt-3 line-clamp-3 max-w-[30rem] text-[1.02rem] leading-relaxed text-white/80">
                {cur.description.replace(/\s*\n+\s*/g, ' ')}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
                <button
                  type="button"
                  onClick={() => onOpen(cur.id)}
                  className="flex cursor-pointer items-center gap-2 rounded-full bg-white py-3.5 pl-7 pr-6 text-[0.95rem] font-bold text-[#15171c] transition-colors hover:bg-white/85"
                >
                  Open <ArrowUpRight className="h-4 w-4" aria-hidden />
                </button>
                {members.length ? (
                  <span className="rounded-full bg-white/15 py-2 pl-3 pr-4 backdrop-blur">
                    <TeamStack members={members.slice(0, 4)} label={false} size="sm" />
                  </span>
                ) : null}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Where you are, and a way to move on */}
        {count > 1 ? (
          <div className="absolute right-4 top-4 flex items-center gap-2 sm:bottom-14 sm:right-10 sm:top-auto lg:bottom-16 lg:right-14">
            <span className="rounded-xl bg-[#0b0d11]/70 px-4 py-2.5 text-sm font-semibold ring-1 ring-white/10 backdrop-blur">
              {String(safe + 1).padStart(2, '0')} <span className="text-white/50">/ {String(count).padStart(2, '0')}</span>
            </span>
            <button
              type="button"
              onClick={() => go(safe - 1)}
              aria-label="Previous"
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-[#0b0d11]/70 ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-white hover:text-[#15171c]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(safe + 1)}
              aria-label="Next"
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-[#0b0d11]/70 ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-white hover:text-[#15171c]"
            >
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        ) : null}

        {/* Segmented progress along the bottom edge */}
        {count > 1 ? (
          <div className="absolute inset-x-6 bottom-5 flex gap-2 sm:inset-x-10 lg:inset-x-14" role="group" aria-label="Choose a project">
            {list.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show ${p.title}`}
                aria-current={i === safe}
                className="relative h-1 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/20"
              >
                {i === safe ? (
                  <motion.span
                    key={`${p.id}-${paused}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: reduce || paused ? 0 : SLIDE_SECONDS, ease: 'linear' }}
                    style={{ originX: 0 }}
                    className="absolute inset-0 bg-white"
                  />
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** One shelf: a title, then a sideways row of photos with a ranking number under each. */
function Shelf({ title, projects, onOpen }: { title: string; projects: Project[]; onOpen: (id: string) => void }) {
  const scroller = React.useRef<HTMLDivElement>(null);
  if (projects.length === 0) return null;

  const nudge = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  const pad = 'max(1.25rem, calc((100% - 76rem) / 2 + 2.5rem))';

  return (
    <section aria-label={title} className="group/shelf">
      <div className="shell mb-2 flex items-center gap-4">
        <h2 className="bx-heavy text-[1.5rem] sm:text-[2rem]">{title}</h2>
        <span className="h-px flex-1 bg-gradient-to-r from-white/25 to-transparent" aria-hidden="true" />
        <span className="font-mono text-xs font-bold tracking-[0.16em] text-white/45">{String(projects.length).padStart(2, '0')}</span>
      </div>

      <div className="relative">
        <div
          ref={scroller}
          style={{ paddingInline: pad, scrollPaddingInline: pad, scrollbarWidth: 'none' }}
          className="flex snap-x gap-4 overflow-x-auto py-8 [&::-webkit-scrollbar]:hidden"
        >
          {projects.map((project, i) => {
            const [name, subtitle] = splitTitle(project.title);
            const img = projectImages(project)[0];
            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: Math.min(i, 5) * 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="shrink-0 snap-start"
              >
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`${project.title}. Open`}
                onClick={() => onOpen(project.id)}
                className="group/card relative block aspect-[5/7] w-[10.5rem] cursor-pointer overflow-hidden border-2 border-white/85 bg-[#0b0d11] text-left transition-all duration-200 hover:z-10 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_#1f63d1] focus-visible:z-10 focus-visible:-translate-x-1 focus-visible:-translate-y-1 focus-visible:shadow-[6px_6px_0_#1f63d1] focus-visible:outline-none sm:w-[12.5rem] lg:w-[13.5rem]"
              >
                {/* Photo window: flat, the picture shown whole */}
                <div className="absolute inset-x-0 top-0 h-[62%] bg-[#0b0d11]">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" draggable={false} className="h-full w-full object-contain p-2" />
                  ) : null}
                </div>

                {/* Corner index, top left: a solid block */}
                <span className="absolute left-0 top-0 flex flex-col items-center bg-[#1f63d1] px-2 py-1.5">
                  <span className="bx-heavy text-[1rem] leading-none">{i + 1}</span>
                  <span className="mt-0.5 font-mono text-[0.55rem] font-bold leading-none tracking-[0.08em]">{isStudent(project) ? 'ST' : 'IH'}</span>
                </span>

                {/* Title block: flat, ruled off from the photo */}
                <div className="absolute inset-x-0 bottom-0 h-[38%] border-t-2 border-white/85 bg-[#15171c] px-3.5 pb-3 pt-3">
                  <p className="bx-heavy line-clamp-2 text-[0.98rem] leading-[1.1]">{name}</p>
                  {subtitle ? <p className="mt-1 line-clamp-2 text-[0.72rem] leading-snug text-white/60">{subtitle}</p> : null}
                </div>

                {/* Corner index, bottom right, upside down */}
                <span aria-hidden="true" className="bx-heavy absolute bottom-2 right-2.5 rotate-180 text-[0.8rem] leading-none text-white/45">
                  {i + 1}
                </span>
              </button>
              </motion.div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => nudge(-1)}
          aria-label={`${title}: earlier`}
          className="absolute inset-y-8 left-0 hidden w-14 cursor-pointer place-items-center bg-gradient-to-r from-[#0b0d11] to-transparent opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 group-hover/shelf:opacity-100 lg:grid"
        >
          <ArrowLeft className="h-6 w-6" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => nudge(1)}
          aria-label={`${title}: later`}
          className="absolute inset-y-8 right-0 hidden w-14 cursor-pointer place-items-center bg-gradient-to-l from-[#0b0d11] to-transparent opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 group-hover/shelf:opacity-100 lg:grid"
        >
          <ArrowRight className="h-6 w-6" aria-hidden />
        </button>
      </div>
    </section>
  );
}

/** The opened project: a dark window over the page, a small photo at the side, the full write-up beside it. */
function Viewer({
  project,
  position,
  total,
  others,
  onClose,
  onStep,
  onPick,
}: {
  project: Project;
  position: number;
  total: number;
  others: Project[];
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
  onPick: (id: string) => void;
}) {
  const imgs = projectImages(project);
  const [shot, setShot] = React.useState(0);
  const [name, subtitle] = splitTitle(project.title);
  const members = project.members ?? [];
  const external = hasRealLink(project) && /^https?:\/\//i.test(project.link);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const current = imgs.length > 0 ? imgs[shot % imgs.length] : undefined;
  const paragraphs = project.description
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  React.useEffect(() => {
    setShot(0);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [project.id]);

  React.useEffect(() => {
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onStep(-1);
      if (e.key === 'ArrowRight') onStep(1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, onStep]);

  const roundBtn =
    'grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-[#0b0d11]/70 text-white ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-white hover:text-[#15171c]';

  return (
    <div
      ref={scrollRef}
      className="fixed inset-0 z-[60] overflow-y-auto px-3 py-6 sm:px-6 sm:py-10"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
    >
      <motion.button
        type="button"
        aria-label="Close project"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 cursor-default bg-black/80 backdrop-blur-sm"
      />

      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.98 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-2xl bg-[#12151c] text-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/10"
      >
        {/* Banner: the photo as a colour field */}
        <div className="relative h-56 overflow-hidden sm:h-64">
          {current ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={current} alt="" aria-hidden="true" draggable={false} className="h-full w-full scale-125 object-cover blur-2xl brightness-[0.55] saturate-150" />
          ) : (
            <div className="h-full w-full bg-[linear-gradient(135deg,#1c2433,#2a1f1b)]" />
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#12151c] via-[#12151c]/30 to-transparent" />

          <div className="absolute right-4 top-4 flex items-center gap-2">
            <span className="mr-1 font-mono text-xs font-bold tracking-[0.14em] text-white/80">
              {String(position + 1).padStart(2, '0')} <span className="text-white/45">/ {String(total).padStart(2, '0')}</span>
            </span>
            <button type="button" onClick={() => onStep(-1)} aria-label="Previous project" className={roundBtn}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
            </button>
            <button type="button" onClick={() => onStep(1)} aria-label="Next project" className={roundBtn}>
              <ArrowRight className="h-4 w-4" aria-hidden />
            </button>
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className={roundBtn}>
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>

        {/* Body: small photo at the side, the write-up beside it; both rise into the banner */}
        <div className="relative z-10 -mt-24 grid gap-8 px-5 pb-10 sm:px-10 lg:grid-cols-[15.5rem_1fr] lg:gap-10">
          <div>
            <div className="mx-auto w-44 sm:w-56 lg:w-full">
              <Stage src={current} alt={`${project.title}, photo ${(shot % Math.max(imgs.length, 1)) + 1}`} className="aspect-[4/5] w-full rounded-xl shadow-[0_24px_50px_-16px_rgba(0,0,0,0.9)] ring-1 ring-white/25" />
            </div>
            {imgs.length > 1 ? (
              <div className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start">
                {imgs.slice(0, 5).map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setShot(i)}
                    aria-label={`Show photo ${i + 1}`}
                    aria-current={i === shot % imgs.length}
                    className={`h-10 w-14 cursor-pointer overflow-hidden rounded-md transition-all ${
                      i === shot % imgs.length ? 'ring-2 ring-white' : 'opacity-55 ring-1 ring-white/25 hover:opacity-100'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.95rem] font-semibold text-white/85">
              <span>{categoryLabel(project)}</span>
              {project.period ? (
                <>
                  <span aria-hidden="true" className="h-1 w-1 rounded-full bg-white/50" />
                  <span>{project.period}</span>
                </>
              ) : null}
            </p>
            <h2 className="bx-heavy mt-3 break-words text-[2.1rem] leading-[1.04] sm:text-[2.8rem] lg:text-[3.2rem]">{name}</h2>
            {subtitle ? <p className="mt-2 text-lg font-semibold text-white/90 sm:text-xl">{subtitle}</p> : null}

            {hasRealLink(project) ? (
              <div className="mt-6">
                {external ? (
                  <a href={project.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white py-3 pl-6 pr-5 text-sm font-bold text-[#15171c] transition-colors hover:bg-white/85">
                    Visit project <ArrowUpRight className="h-4 w-4" aria-hidden />
                  </a>
                ) : (
                  <Link href={project.link} className="inline-flex items-center gap-2 rounded-full bg-white py-3 pl-6 pr-5 text-sm font-bold text-[#15171c] transition-colors hover:bg-white/85">
                    Visit project <ArrowUpRight className="h-4 w-4" aria-hidden />
                  </Link>
                )}
              </div>
            ) : null}

            <div className="mt-7 space-y-3 text-base leading-relaxed text-white/80">
              {paragraphs.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>

            {project.tags?.length ? (
              <ul className="mt-6 flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-white/30 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-white/85">
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}

            {members.length ? (
              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-white/12 pt-5">
                <TeamStack members={members} label={false} />
                <span className="text-sm text-white/65">{members.join(', ')}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* More, a short row of other projects */}
        {others.length > 0 ? (
          <div className="border-t border-white/10 px-5 pb-10 pt-7 sm:px-10">
            <h3 className="bx-heavy text-[1.3rem]">More</h3>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {others.slice(0, 4).map((o) => {
                const [oName] = splitTitle(o.title);
                return (
                  <li key={o.id}>
                    <button type="button" onClick={() => onPick(o.id)} className="group block w-full cursor-pointer text-left">
                      <div className="aspect-[16/10] overflow-hidden rounded-lg ring-1 ring-white/15 transition-all group-hover:ring-white/50">
                        <Stage src={projectImages(o)[0]} alt="" className="h-full w-full" />
                      </div>
                      <p className="mt-2 truncate text-sm font-semibold text-white/80 group-hover:text-white">{oName}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </motion.div>
    </div>
  );
}

export default function ProjectsReel({
  projects,
  team = [],
}: {
  projects: Project[];
  team?: { name: string; image: string }[];
}) {
  const all = projects.length > 0 ? projects : PLACEHOLDERS;
  const photos = React.useMemo(
    () => Object.fromEntries(team.filter((m) => m.image).map((m) => [nameKey(m.name), m.image])),
    [team],
  );

  const featured = React.useMemo(() => newestFirst(all).slice(0, 5), [all]);
  const inhouse = React.useMemo(() => all.filter((p) => !isStudent(p)), [all]);
  const students = React.useMemo(() => all.filter(isStudent), [all]);

  const router = useRouter();
  const [openId, setOpenId] = React.useState<string | null>(null);
  // Placeholders have no page of their own, so they keep the pop-up
  const openProject = React.useCallback(
    (id: string) => {
      if (OPEN_AS_PAGE && projects.length > 0) router.push(`/projects/${encodeURIComponent(id)}`);
      else setOpenId(id);
    },
    [projects.length, router],
  );
  const openIndex = openId ? all.findIndex((p) => p.id === openId) : -1;
  const close = React.useCallback(() => setOpenId(null), []);
  const step = React.useCallback(
    (dir: -1 | 1) => {
      setOpenId((current) => {
        const i = all.findIndex((p) => p.id === current);
        if (i < 0 || all.length === 0) return current;
        return all[(i + dir + all.length) % all.length].id;
      });
    },
    [all],
  );

  return (
    <TeamPhotos.Provider value={photos}>
      <Feature list={featured} paused={openId !== null} onOpen={openProject} />

      <div className="relative isolate overflow-hidden bg-[#0b0d11] pb-20 pt-2 text-white md:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            maskImage: 'linear-gradient(to bottom, transparent, #000 8%, #000 92%, transparent)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000 8%, #000 92%, transparent)',
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-[8%] -z-10 h-[30rem] w-[30rem] rounded-full bg-[#1f63d1]/20 blur-[130px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-44 bottom-[6%] -z-10 h-[30rem] w-[30rem] rounded-full bg-[#ff5a2c]/12 blur-[140px]" />

        <div className="space-y-6">
          <Shelf title="In-house" projects={inhouse} onOpen={openProject} />
          <Shelf title="Student" projects={students} onOpen={openProject} />
        </div>
      </div>

      <AnimatePresence>
        {openIndex >= 0 ? (
          <Viewer
            key="viewer"
            project={all[openIndex]}
            position={openIndex}
            total={all.length}
            others={all.filter((p) => p.id !== all[openIndex].id)}
            onClose={close}
            onStep={step}
            onPick={setOpenId}
          />
        ) : null}
      </AnimatePresence>
    </TeamPhotos.Provider>
  );
}

export { Stage, TeamPhotos, TeamStack, categoryLabel, hasRealLink, nameKey, projectImages, splitTitle };
