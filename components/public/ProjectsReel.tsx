'use client';

import * as React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, LayoutGrid, List, Search, X } from 'lucide-react';
import type { Project } from '@/lib/types';

type Filter = 'all' | 'inhouse' | 'students';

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

const SHAPE = 'aspect-[4/3]';

/** Grid view: photo first, staggered heights. The title sits quietly under the photo. */
function GridCard({ project, index, onOpen }: { project: Project; index: number; onOpen: () => void }) {
  const [name, subtitle] = splitTitle(project.title);
  const imgs = projectImages(project);
  const members = project.members ?? [];

  return (
    <motion.li
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="min-w-0"
    >
      <button type="button" onClick={onOpen} aria-haspopup="dialog" className="group block w-full cursor-pointer text-left focus-visible:outline-none">
        <div className={`relative overflow-hidden ${SHAPE}`}>
          <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.05] group-focus-visible:scale-[1.05]">
            <Stage src={imgs[0]} alt="" className="h-full w-full" />
          </div>
          <span className="absolute left-0 top-0 bg-[#15171c] px-3 py-1.5 font-mono text-xs font-bold tracking-[0.16em] text-white">
            {String(index + 1).padStart(2, '0')}
          </span>
          {/* On hover a bar slides up over the photo */}
          <span className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between bg-[#15171c] px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-white transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0">
            Open project <ArrowUpRight className="h-4 w-4" aria-hidden />
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="bx-heavy text-[1.35rem] leading-[1.1] text-[#15171c] decoration-[#1f63d1] decoration-[3px] underline-offset-[6px] group-hover:underline">
              {name}
            </h3>
            {subtitle ? <p className="mt-1.5 text-sm text-[#424245]">{subtitle}</p> : null}
            <p className="mt-2 font-mono text-[0.68rem] font-bold uppercase tracking-[0.14em] text-slate-500">
              {[categoryLabel(project), project.period].filter(Boolean).join(' · ')}
            </p>
          </div>
          {members.length ? (
            <div className="shrink-0 pt-1">
              <TeamStack members={members.slice(0, 3)} label={false} size="sm" />
            </div>
          ) : null}
        </div>
      </button>
    </motion.li>
  );
}

/** List view: one line per project; the photo follows the cursor. */
function ListView({ list, onOpen }: { list: Project[]; onOpen: (id: string) => void }) {
  const [hover, setHover] = React.useState<number | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 260, damping: 30 });
  const sy = useSpring(my, { stiffness: 260, damping: 30 });
  const preview = hover !== null ? projectImages(list[hover])[0] : undefined;

  return (
    <div
      onMouseMove={(e) => {
        mx.set(e.clientX);
        my.set(e.clientY);
      }}
    >
      <ol className="border-t-2 border-[#15171c]">
        {list.map((project, i) => {
          const [name, subtitle] = splitTitle(project.title);
          return (
            <li key={project.id} className="border-b border-[#15171c]/25">
              <button
                type="button"
                onClick={() => onOpen(project.id)}
                aria-haspopup="dialog"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="group grid w-full cursor-pointer grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-6 text-left transition-all duration-300 hover:bg-[#15171c] hover:px-5 hover:text-white md:grid-cols-[4rem_1fr_16rem_3rem]"
              >
                <span className="font-mono text-sm font-bold text-[#1f63d1]">{String(i + 1).padStart(2, '0')}</span>
                <span className="min-w-0">
                  <span className="bx-heavy block truncate text-[1.4rem] sm:text-[2.2rem]">{name}</span>
                  {subtitle ? <span className="mt-1 block truncate text-sm text-slate-500 group-hover:text-white/70">{subtitle}</span> : null}
                </span>
                <span className="hidden font-mono text-xs font-bold uppercase tracking-[0.14em] text-slate-500 group-hover:text-white/70 md:block">
                  {[categoryLabel(project), project.period].filter(Boolean).join(' · ')}
                </span>
                <ArrowUpRight className="h-6 w-6 justify-self-end transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#6b9bff]" aria-hidden />
              </button>
            </li>
          );
        })}
      </ol>

      <AnimatePresence>
        {preview ? (
          <motion.div
            key={preview}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            style={{ x: sx, y: sy }}
            className="pointer-events-none fixed left-0 top-0 z-50 hidden lg:block"
          >
            <div className="-translate-y-1/2 translate-x-10 border-2 border-[#15171c] shadow-[8px_8px_0_#111318]">
              <Stage src={preview} alt="" className="h-48 w-72" />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** The opened project: the card's photo grows into the left half, the full write-up fills the right. */
function Viewer({
  project,
  position,
  total,
  onClose,
  onStep,
}: {
  project: Project;
  position: number;
  total: number;
  onClose: () => void;
  onStep: (dir: -1 | 1) => void;
}) {
  const imgs = projectImages(project);
  const [shot, setShot] = React.useState(0);
  const [name, subtitle] = splitTitle(project.title);
  const members = project.members ?? [];
  const external = hasRealLink(project) && /^https?:\/\//i.test(project.link);
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => setShot(0), [project.id]);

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

  const button = (
    <span className="flex items-center gap-6 border-l-[5px] border-[#1f63d1] bg-[#15171c] py-3.5 pl-5 pr-5 text-white transition-colors group-hover:bg-[#1f63d1]">
      <span className="bx-heavy text-sm uppercase">View project</span>
      <ArrowUpRight className="h-5 w-5" aria-hidden />
    </span>
  );

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-3 sm:p-8" role="dialog" aria-modal="true" aria-label={project.title}>
      <motion.button
        type="button"
        aria-label="Close project"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 cursor-default bg-[#0b0d11]/80 backdrop-blur-sm"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.3 }}
        className="relative grid max-h-[calc(100svh-1.5rem)] w-full max-w-6xl grid-rows-[minmax(0,40%)_minmax(0,1fr)] overflow-hidden border-2 border-[#15171c] bg-white shadow-[12px_12px_0_#1f63d1] sm:max-h-[calc(100svh-4rem)] lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1"
      >
        <div className="relative min-h-0">
          <motion.div layoutId={`media-${project.id}`} className="h-full w-full">
            <Stage src={imgs[shot % Math.max(imgs.length, 1)]} alt={`${project.title}, photo ${(shot % Math.max(imgs.length, 1)) + 1}`} className="h-full w-full" />
          </motion.div>
          {imgs.length > 1 ? (
            <div className="absolute bottom-3 left-3 flex gap-2">
              {imgs.slice(0, 5).map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setShot(i)}
                  aria-label={`Show photo ${i + 1}`}
                  aria-current={i === shot % imgs.length}
                  className={`h-11 w-16 cursor-pointer overflow-hidden border-2 transition-all ${
                    i === shot % imgs.length ? 'border-[#1f63d1]' : 'border-white/70 opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="flex items-center justify-between gap-3 border-b-2 border-[#15171c] px-5 py-3 sm:px-8">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#15171c]">
              {String(position + 1).padStart(2, '0')} <span className="text-slate-400">/ {String(total).padStart(2, '0')}</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => onStep(-1)} aria-label="Previous project" className="grid h-9 w-9 cursor-pointer place-items-center border-2 border-[#15171c] transition-colors hover:bg-[#15171c] hover:text-white">
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </button>
              <button type="button" onClick={() => onStep(1)} aria-label="Next project" className="grid h-9 w-9 cursor-pointer place-items-center border-2 border-[#15171c] transition-colors hover:bg-[#15171c] hover:text-white">
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 cursor-pointer place-items-center border-2 border-[#15171c] bg-[#15171c] text-white transition-colors hover:border-[#1f63d1] hover:bg-[#1f63d1]">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
            <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#1f63d1]">
              {[categoryLabel(project), project.period].filter(Boolean).join('  ·  ')}
            </p>
            <h2 className="bx-heavy mt-3 text-[1.8rem] leading-[1.05] text-[#15171c] sm:text-[2.4rem]">{name}</h2>
            {subtitle ? <p className="mt-2 text-lg font-semibold text-[#15171c]">{subtitle}</p> : null}

            <div className="mt-5 space-y-3 text-base leading-relaxed text-[#424245]">
              {project.description
                .split(/\n+/)
                .map((line) => line.trim())
                .filter(Boolean)
                .map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
            </div>

            {project.tags?.length ? (
              <ul className="mt-5 flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <li key={tag} className="border border-[#15171c] px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#15171c]">
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}

            {members.length ? (
              <div className="mt-6">
                <TeamStack members={members} />
              </div>
            ) : null}

            {hasRealLink(project) ? (
              <div className="mt-7">
                {external ? (
                  <a href={project.link} target="_blank" rel="noopener noreferrer" className="group inline-block">
                    {button}
                  </a>
                ) : (
                  <Link href={project.link} className="group inline-block">
                    {button}
                  </Link>
                )}
              </div>
            ) : null}
          </div>
        </div>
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

  const [filter, setFilter] = React.useState<Filter>('all');
  const [query, setQuery] = React.useState('');
  const [view, setView] = React.useState<'grid' | 'list'>('grid');
  const [openId, setOpenId] = React.useState<string | null>(null);

  const list = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((p) => {
      if (filter === 'students' && !isStudent(p)) return false;
      if (filter === 'inhouse' && isStudent(p)) return false;
      if (!q) return true;
      return [p.title, p.description, ...(p.tags ?? []), ...(p.members ?? [])].join(' ').toLowerCase().includes(q);
    });
  }, [all, filter, query]);
  const counts = {
    all: all.length,
    inhouse: all.filter((p) => !isStudent(p)).length,
    students: all.filter(isStudent).length,
  };

  const openIndex = openId ? list.findIndex((p) => p.id === openId) : -1;
  const close = React.useCallback(() => setOpenId(null), []);
  const step = React.useCallback(
    (dir: -1 | 1) => {
      setOpenId((current) => {
        const i = list.findIndex((p) => p.id === current);
        if (i < 0 || list.length === 0) return current;
        return list[(i + dir + list.length) % list.length].id;
      });
    },
    [list],
  );

  const tabs: [Filter, string][] = [
    ['all', 'All'],
    ['inhouse', 'In-house'],
    ['students', 'Student'],
  ];

  return (
    <TeamPhotos.Provider value={photos}>
      {/* Controls */}
      <div className="border-b border-[#15171c]/15 bg-white">
        <div className="shell pb-5 pt-6 lg:pt-16">
          <div className="flex flex-wrap items-center gap-3">
            <span className="mr-1 font-mono text-[0.7rem] font-bold uppercase tracking-[0.18em] text-slate-500">Show</span>
            {tabs.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                disabled={counts[key] === 0}
                className={`cursor-pointer border-2 border-[#15171c] px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  filter === key ? 'bg-[#15171c] text-white' : 'bg-white text-[#15171c] hover:bg-[#15171c] hover:text-white'
                }`}
              >
                {label} <span className="opacity-60">{counts[key]}</span>
              </button>
            ))}

            <label className="relative ml-auto w-full sm:w-56">
              <span className="sr-only">Search projects</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects"
                className="w-full border-2 border-[#15171c] bg-white py-2 pl-9 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-[#1f63d1]"
              />
            </label>

            {/* Grid / list switch */}
            <div className="flex border-2 border-[#15171c]" role="group" aria-label="View">
              {(
                [
                  ['grid', LayoutGrid, 'Grid view'],
                  ['list', List, 'List view'],
                ] as const
              ).map(([key, Icon, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setView(key)}
                  aria-pressed={view === key}
                  aria-label={label}
                  className={`grid h-[2.4rem] w-10 cursor-pointer place-items-center transition-colors ${
                    view === key ? 'bg-[#15171c] text-white' : 'bg-white text-[#15171c] hover:bg-[#15171c] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <section aria-label="Projects" className="bg-white py-12 md:py-16">
        <div className="shell">
          <p className="mb-8 font-mono text-xs font-bold uppercase tracking-[0.16em] text-slate-500" aria-live="polite">
            {list.length} {list.length === 1 ? 'project' : 'projects'}
          </p>

          {list.length === 0 ? (
            <div className="border-2 border-dashed border-[#15171c]/40 p-10 text-center">
              <p className="bx-heavy text-xl text-[#15171c]">Nothing matches that.</p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setQuery('');
                }}
                className="mt-4 cursor-pointer border-2 border-[#15171c] px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] hover:bg-[#15171c] hover:text-white"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
              >
                {view === 'grid' ? (
                  <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                    {list.map((project, i) => (
                      <GridCard key={project.id} project={project} index={i} onOpen={() => setOpenId(project.id)} />
                    ))}
                  </ul>
                ) : (
                  <ListView list={list} onOpen={setOpenId} />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </section>

      <AnimatePresence>
        {openIndex >= 0 ? (
          <Viewer
            key="viewer"
            project={list[openIndex]}
            position={openIndex}
            total={list.length}
            onClose={close}
            onStep={step}
          />
        ) : null}
      </AnimatePresence>
    </TeamPhotos.Provider>
  );
}
