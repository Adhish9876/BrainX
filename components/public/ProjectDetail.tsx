'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { Project } from '@/lib/types';
import { Stage, TeamPhotos, TeamStack, categoryLabel, hasRealLink, nameKey, projectImages, splitTitle } from './ProjectsReel';

const href = (id: string) => `/projects/${encodeURIComponent(id)}`;

/** One project on its own page: a small photo at the side, the full write-up beside it. */
export default function ProjectDetail({
  project,
  others,
  prev,
  next,
  team,
}: {
  project: Project;
  others: Project[];
  prev: Project | null;
  next: Project | null;
  team: { name: string; image: string }[];
}) {
  const imgs = projectImages(project);
  const [shot, setShot] = React.useState(0);
  const current = imgs.length > 0 ? imgs[shot % imgs.length] : undefined;
  const [name, subtitle] = splitTitle(project.title);
  const members = project.members ?? [];
  const external = hasRealLink(project) && /^https?:\/\//i.test(project.link);
  const paragraphs = project.description
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const photos = React.useMemo(
    () => Object.fromEntries(team.filter((m) => m.image).map((m) => [nameKey(m.name), m.image])),
    [team],
  );

  const pill =
    'inline-flex items-center gap-2 rounded-full bg-white py-3 pl-6 pr-5 text-sm font-bold text-[#15171c] transition-colors hover:bg-white/85';

  return (
    <TeamPhotos.Provider value={photos}>
      <div className="relative isolate -mt-16 overflow-hidden bg-[#0b0d11] pb-24 pt-16 text-white sm:-mt-20 sm:pt-20 md:-mt-24 md:pt-24">
        {/* The photo as a colour field behind the top of the page */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] [-webkit-mask-image:linear-gradient(to_bottom,#000_30%,transparent)] [mask-image:linear-gradient(to_bottom,#000_30%,transparent)]"
        >
          {current ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={current} alt="" draggable={false} className="h-full w-full scale-125 object-cover blur-3xl brightness-[0.5] saturate-150" />
          ) : null}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-44 top-[40%] -z-10 h-[30rem] w-[30rem] rounded-full bg-[#ff5a2c]/10 blur-[140px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-[60%] -z-10 h-[30rem] w-[30rem] rounded-full bg-[#1f63d1]/20 blur-[130px]" />

        <motion.div
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="shell"
        >
          <Link
            href="/projects"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0b0d11]/60 py-2 pl-3 pr-4 text-sm font-semibold ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-white hover:text-[#15171c]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> Projects
          </Link>

          <div className="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-[17rem_1fr] lg:gap-14">
            {/* Small photo, with the others as thumbnails */}
            <div>
              <div className="mx-auto w-48 sm:w-60 lg:w-full">
                <Stage
                  src={current}
                  alt={`${project.title}, photo ${(shot % Math.max(imgs.length, 1)) + 1}`}
                  className="aspect-[4/5] w-full rounded-xl shadow-[0_24px_50px_-16px_rgba(0,0,0,0.9)] ring-1 ring-white/25"
                />
              </div>
              {imgs.length > 1 ? (
                <div className="mt-3 flex flex-wrap justify-center gap-2 lg:justify-start">
                  {imgs.slice(0, 6).map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setShot(i)}
                      aria-label={`Show photo ${i + 1}`}
                      aria-current={i === shot % imgs.length}
                      className={`h-11 w-16 cursor-pointer overflow-hidden rounded-md transition-all ${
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

            {/* The write-up */}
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
              <h1 className="bx-heavy mt-3 break-words text-[2.3rem] leading-[1.03] sm:text-[3.2rem] lg:text-[3.8rem]">{name}</h1>
              {subtitle ? <p className="mt-3 text-lg font-semibold text-white/90 sm:text-2xl">{subtitle}</p> : null}

              {hasRealLink(project) ? (
                <div className="mt-6">
                  {external ? (
                    <a href={project.link} target="_blank" rel="noopener noreferrer" className={pill}>
                      Visit project <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </a>
                  ) : (
                    <Link href={project.link} className={pill}>
                      Visit project <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </Link>
                  )}
                </div>
              ) : null}

              <div className="mt-8 max-w-3xl space-y-4 text-[1.05rem] leading-relaxed text-white/80">
                {paragraphs.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>

              {project.tags?.length ? (
                <ul className="mt-7 flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <li key={tag} className="rounded-full border border-white/30 px-3.5 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.08em] text-white/85">
                      {tag}
                    </li>
                  ))}
                </ul>
              ) : null}

              {members.length ? (
                <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-white/12 pt-6">
                  <TeamStack members={members} label={false} />
                  <span className="text-sm text-white/65">{members.join(', ')}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Previous and next */}
          {prev || next ? (
            <div className="mt-20 grid gap-4 border-t border-white/12 pt-8 sm:grid-cols-2">
              {prev ? (
                <Link href={href(prev.id)} className="group flex items-center gap-4 rounded-xl p-3 transition-colors hover:bg-white/[0.06]">
                  <ArrowLeft className="h-5 w-5 shrink-0 text-white/60 transition-transform group-hover:-translate-x-1" aria-hidden />
                  <span className="min-w-0">
                    <span className="block font-mono text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/45">Previous</span>
                    <span className="bx-heavy block truncate text-[1.15rem]">{splitTitle(prev.title)[0]}</span>
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {next ? (
                <Link href={href(next.id)} className="group flex items-center justify-end gap-4 rounded-xl p-3 text-right transition-colors hover:bg-white/[0.06]">
                  <span className="min-w-0">
                    <span className="block font-mono text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/45">Next</span>
                    <span className="bx-heavy block truncate text-[1.15rem]">{splitTitle(next.title)[0]}</span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 text-white/60 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              ) : null}
            </div>
          ) : null}

          {/* More */}
          {others.length > 0 ? (
            <div className="mt-12">
              <h2 className="bx-heavy text-[1.4rem] sm:text-[1.9rem]">More</h2>
              <ul className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
                {others.slice(0, 4).map((o) => (
                  <li key={o.id}>
                    <Link href={href(o.id)} className="group block">
                      <div className="aspect-[16/10] overflow-hidden rounded-xl ring-1 ring-white/15 transition-all duration-300 group-hover:scale-[1.03] group-hover:ring-white/50">
                        <Stage src={projectImages(o)[0]} alt="" className="h-full w-full" />
                      </div>
                      <p className="mt-2.5 truncate text-sm font-semibold text-white/80 group-hover:text-white">{splitTitle(o.title)[0]}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </motion.div>
      </div>
    </TeamPhotos.Provider>
  );
}
