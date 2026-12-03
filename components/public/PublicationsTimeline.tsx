'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, useScroll, useSpring } from 'motion/react';
import { ArrowUpRight, House } from 'lucide-react';
import type { Publication } from '@/lib/types';
import { publicationFallbackImages } from './publications.config';

type PublicationYearGroup = { year: number; items: Publication[] };

function groupPublicationsByYear(publications: Publication[]): PublicationYearGroup[] {
  const byYear = new Map<number, Publication[]>();
  for (const publication of publications) {
    const bucket = byYear.get(publication.year);
    if (bucket) bucket.push(publication);
    else byYear.set(publication.year, [publication]);
  }
  return [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => ({ year, items }));
}

/** Image for a year: the photo set for that year in the admin, else a rotating fallback photo. */
function yearImage(year: number, groupIndex: number, items: Publication[], yearImages: Record<string, string>): string {
  return (
    yearImages[String(year)] ||
    items.find((item) => item.image)?.image ||
    publicationFallbackImages[groupIndex % publicationFallbackImages.length]
  );
}

export default function PublicationsTimeline({
  publications,
  yearImages = {},
  photos = [],
}: {
  publications: Publication[];
  yearImages?: Record<string, string>;
  photos?: string[];
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const nodeRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const [activeYear, setActiveYear] = React.useState(-1);

  // The year whose square marker the reader has reached is shown in colour; every other year stays grey
  React.useEffect(() => {
    const update = () => {
      const line = window.innerHeight * 0.5;
      let current = -1;
      nodeRefs.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= line) current = i;
      });
      setActiveYear(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  // The timeline line draws itself as the reader scrolls
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 75%', 'end 90%'],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  const yearGroups = React.useMemo(() => groupPublicationsByYear(publications), [publications]);

  return (
    <div className="bg-[#f3f5f9] bg-[radial-gradient(#15171c1f_1px,transparent_1px)] bg-[length:22px_22px]">
      {/* ── Hero: dark photo, heavy type, one photo breaking out of the frame ── */}
      <section aria-labelledby="publications-heading" className="-mt-16 sm:-mt-20 md:-mt-24 relative z-10 bg-[#111318] pt-16 sm:pt-20 md:pt-24 text-white lg:h-[30rem]">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          {photos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photos[0]} alt="" draggable={false} className="h-full w-full object-cover opacity-35 grayscale" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-[#111318] via-[#111318]/70 to-transparent" />
        </div>

        <div className="shell relative flex h-full flex-col justify-start gap-6 pb-14 pt-4 lg:gap-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-white/85">
            <Link href="/" aria-label="Home" className="hover:text-white">
              <House className="h-4 w-4" aria-hidden />
            </Link>
            <span aria-hidden="true" className="text-white/50">/</span>
            <span>Publications</span>
          </nav>

          <div className="max-w-3xl lg:max-w-[60%]">
            <p className="bx-heavy text-lg uppercase text-[#ff5a2c] sm:text-xl">Our publications</p>
            <h1 id="publications-heading" className="bx-heavy mt-3 text-[2.9rem] leading-[1.02] sm:text-[3.6rem] lg:text-[4.3rem]">
              The work that shaped&nbsp;us.
            </h1>
          </div>
        </div>

      </section>

      {/* ── Timeline: line down the middle, each year's photo fills its whole half ── */}
      <div ref={containerRef} className="relative pb-16 pt-16 md:pb-24 lg:pt-24">
        <div aria-hidden="true" className="absolute bottom-0 left-[1.4rem] top-[4.625rem] z-20 w-[3px] bg-slate-200 md:left-1/2 md:-translate-x-1/2 lg:top-[6.625rem]">
          <motion.div
            style={{ scaleY, originY: 0 }}
            className="absolute left-0 top-0 h-full w-full bg-gradient-to-b from-[#3b7bff] to-[#ff5a2c]"
          />
        </div>

        {yearGroups.map((group, groupIndex) => {
          const imageLeft = groupIndex % 2 === 0;
          return (
            <div key={group.year} className="relative mb-14 grid md:mb-24 md:grid-cols-2">
              {/* Square node on the line */}
              <motion.span
                ref={(el) => {
                  nodeRefs.current[groupIndex] = el;
                }}
                aria-hidden="true"
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className={`absolute left-[1.4rem] top-0 z-30 h-5 w-5 -translate-x-1/2 border-[3px] border-[#ff5a2c] transition-colors duration-500 md:left-1/2 ${activeYear === groupIndex || (groupIndex === 0 && activeYear < 0) ? 'bg-[#ff5a2c]' : 'bg-white'}`}
              />

              <YearPanel
                year={group.year}
                count={group.items.length}
                image={yearImage(group.year, groupIndex, group.items, yearImages)}
                alignEnd={imageLeft}
                className={imageLeft ? '' : 'md:order-2'}
                single={group.items.length === 1}
                active={activeYear === groupIndex || (groupIndex === 0 && activeYear < 0)}
              />

              <div className={`space-y-6 pl-12 pr-5 md:px-14 lg:px-20 pt-6 md:pt-5 ${group.items.length === 1 ? 'pb-8 md:pb-10' : 'pb-10 md:pb-12'} ${imageLeft ? '' : 'md:order-1'}`}>
                {group.items.map((publication, itemIndex) => (
                  <motion.div
                    key={publication.id}
                    className="max-w-2xl"
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-30px' }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: itemIndex * 0.06 }}
                  >
                    <PublicationCard publication={publication} index={itemIndex + 1} />
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The year's photo fills its whole half of the page, with the year set over it (it stays in view while the papers scroll). */
function YearPanel({
  single = false,
  active = false,
  year,
  count,
  image,
  alignEnd,
  className,
}: {
  single?: boolean;
  active?: boolean;
  year: number;
  count: number;
  image: string;
  alignEnd: boolean;
  className?: string;
}) {
  return (
    <div className={`group relative z-10 overflow-hidden bg-[#111318] ${single ? 'min-h-[12rem]' : 'min-h-[17rem]'} ${className ?? ''}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        loading="lazy"
        draggable={false}
        className={`absolute inset-0 h-full w-full object-cover transition-[filter,transform] duration-500 group-hover:scale-[1.03] ${active ? 'grayscale-0' : 'grayscale'}`}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#111318]/80 via-[#111318]/35 to-[#111318]/55" />

      <div className={`relative h-full px-6 ${single ? 'py-6 md:py-8' : 'py-10 md:py-12'} md:px-14 lg:px-20 ${alignEnd ? 'md:text-right' : ''}`}>
        <div className="md:sticky md:top-32">
          <p style={{ WebkitTextStroke: '3px #ffffff' }} className={`bx-heavy leading-none text-transparent ${single ? 'text-[3.4rem] sm:text-[4.6rem] lg:text-[5.6rem]' : 'text-[4.2rem] sm:text-[6rem] lg:text-[8rem]'}`}>{year}</p>
          <p className="mt-4 inline-block bg-[#ff5a2c] px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-white">
            {count} {count === 1 ? 'paper' : 'papers'}
          </p>
        </div>
      </div>
    </div>
  );
}

function PublicationCard({ publication, index }: { publication: Publication; index: number }) {
  const tags = publication.tags ?? [];
  return (
    <article className="group border-t-2 border-[#15171c] pb-2 pt-4">
      <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.18em] text-slate-500">
        {String(index).padStart(2, '0')}
        {tags.length > 0 ? <span className="text-[#1f63d1]">{'  ·  '}{tags.join('  ·  ')}</span> : null}
      </p>

      <h3 className="mt-3 text-lg font-bold leading-snug tracking-tight text-[#15171c] sm:text-xl">
        {publication.link ? (
          <a
            href={publication.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline decoration-[#ff5a2c] decoration-2 underline-offset-4 hover:underline"
          >
            {publication.title}
            <ArrowUpRight className="ml-1.5 inline-block h-4 w-4 -translate-y-0.5 text-[#ff5a2c]" aria-hidden />
          </a>
        ) : (
          publication.title
        )}
      </h3>

      <p className="mt-2.5 text-sm leading-relaxed text-[#424245]">{publication.authors}</p>

      {publication.venue ? <p className="mt-1.5 text-sm italic text-slate-500">{publication.venue}</p> : null}
    </article>
  );
}
