'use client';

import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, X } from 'lucide-react';
import type { Member } from '@/lib/types';
import { initialsOf } from './Monogram';

type Section = { role: string; members: Member[] };

/** Portrait size in rem for each step down the hierarchy. */
const SIZE: Record<string, number> = {
  'Principal Investigator': 34,
  'Project Staff & Research Scholar': 22,
  'Masters Student': 18,
  'Bachelors Students': 13,
  Alumni: 9,
};
const PER_ROW = 4;
/** These levels open a pop-up instead of expanding in place, so a full row of four never has to re-flow. */
const MODAL_ROLES = new Set(['Bachelors Students', 'Alumni']);
const EASE = [0.22, 1, 0.36, 1] as const;

function Face({ member, alt = '', initials = 'text-[2rem]' }: { member: Member; alt?: string; initials?: string }) {
  return member.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={member.image} alt={alt} draggable={false} className="h-full w-full object-cover" />
  ) : (
    <div className="grid h-full w-full place-items-center bg-[#1f63d1] text-white">
      <span className={`bx-heavy leading-none ${initials}`}>{initialsOf(member.name)}</span>
    </div>
  );
}

type Row = { role: string; members: Member[]; size: number; label?: string };

/** Each role becomes one or more centred rows; a role with many people wraps into rows that shrink a little each time. */
function buildRows(sections: Section[]): Row[] {
  const rows: Row[] = [];
  for (const section of sections) {
    const base = SIZE[section.role] ?? 8;
    for (let i = 0; i < section.members.length; i += PER_ROW) {
      const rowIndex = i / PER_ROW;
      rows.push({
        role: section.role,
        members: section.members.slice(i, i + PER_ROW),
        size: Math.max(5, base * Math.pow(0.88, rowIndex)),
        label: rowIndex === 0 ? section.role : undefined,
      });
    }
  }
  return rows;
}

function useWide(): boolean {
  const [wide, setWide] = React.useState(true);
  React.useEffect(() => {
    const mq = window.matchMedia('(min-width: 640px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

/** Text that comes in word by word, each word fading up out of a blur, once its panel has opened. */
function MagicText({ text, delay = 0.45, className = '' }: { text: string; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const perWord = Math.min(0.035, 3.4 / Math.max(words.length, 1));
  return (
    <p className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <motion.span
            key={`${word}-${i}`}
            initial={reduce ? false : { opacity: 0, filter: 'blur(7px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            transition={{ duration: 0.55, delay: reduce ? 0 : delay + i * perWord, ease: 'easeOut' }}
            className="inline-block whitespace-pre"
          >
            {word}{' '}
          </motion.span>
        ))}
      </span>
    </p>
  );
}

/** The description that opens beside (or, on a phone, under) the portrait. */
function Description({ member, role, onClose, wide }: { member: Member; role: string; onClose: () => void; wide: boolean }) {
  const paragraphs = (member.description || '')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const external = /^https?:\/\//i.test(member.link || '');

  return (
    <motion.div
      initial={wide ? { width: 0, opacity: 0 } : { height: 0, opacity: 0 }}
      animate={wide ? { width: 'min(40rem, 46vw)', opacity: 1 } : { height: 'auto', opacity: 1 }}
      exit={wide ? { width: 0, opacity: 0 } : { height: 0, opacity: 0 }}
      transition={{ duration: 0.8, ease: EASE }}
      className="shrink-0 overflow-hidden [contain:layout_paint]"
    >
      <div className="w-[min(36rem,86vw)] pb-2 pt-1 text-left sm:ml-12">
        <div className="flex items-start justify-between gap-4">
          <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.2em] text-[#6b9bff]">{role}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close description"
            className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 cursor-pointer place-items-center border border-white/40 text-white transition-colors hover:bg-white hover:text-[#15171c]"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {member.position || member.tagline ? (
          <MagicText
            delay={0.6}
            text={[member.position, member.tagline].filter(Boolean).join('  ·  ')}
            className="mt-3 text-base font-semibold text-white"
          />
        ) : null}
        {paragraphs.length > 0 ? (
          <div className="mt-4 space-y-3">
            {paragraphs.map((line, i) => (
              <MagicText
                key={i}
                delay={0.85 + i * 0.4}
                text={line}
                className="text-[0.95rem] leading-relaxed text-white/75"
              />
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-white/50">Profile coming soon.</p>
        )}
        {member.tags?.length ? (
          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.15 + paragraphs.length * 0.4 }}
            className="mt-4 flex flex-wrap gap-2"
          >
            {member.tags.map((tag) => (
              <li key={tag} className="border border-white/35 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.08em] text-white/80">
                {tag}
              </li>
            ))}
          </motion.ul>
        ) : null}
        {member.link ? (
          <a
            href={member.link}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="group mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-white hover:text-[#6b9bff]"
          >
            <span className="border-b-2 border-[#ff5a2c] pb-0.5">Profile</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </a>
        ) : null}
      </div>
    </motion.div>
  );
}

export default function TeamRoster({ sections }: { sections: Section[] }) {
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [modal, setModal] = React.useState<{ member: Member; role: string } | null>(null);
  const triggerRef = React.useRef<HTMLElement | null>(null);
  const rows = React.useMemo(() => buildRows(sections), [sections]);
  const wide = useWide();

  return (
    <section aria-label="Team" className="relative isolate overflow-hidden bg-[#111318] py-16 text-white md:py-24">
      {/* Depth: a faint dot grid and soft blue light drifting down the page, so it is not a flat black */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          maskImage: 'linear-gradient(to bottom, transparent, #000 6%, #000 94%, transparent)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000 6%, #000 94%, transparent)',
        }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-[8%] -z-10 h-[34rem] w-[34rem] rounded-full bg-[#1f63d1]/25 blur-[130px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-44 top-[34%] -z-10 h-[34rem] w-[34rem] rounded-full bg-[#ff5a2c]/20 blur-[140px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 bottom-[10%] -z-10 h-[30rem] w-[30rem] rounded-full bg-[#ff5a2c]/15 blur-[130px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-[2%] -z-10 h-[30rem] w-[30rem] rounded-full bg-[#1f63d1]/20 blur-[130px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-36 bottom-[2%] -z-10 h-[30rem] w-[30rem] rounded-full bg-[#1f63d1]/20 blur-[130px]" />
      <div className="shell flex flex-col items-center gap-16 md:gap-24">
        {rows.map((row, rIndex) => {
          const isLead = row.role === 'Principal Investigator';
          const asModal = MODAL_ROLES.has(row.role);
          const n = row.members.length;
          // Four to a row always fit: a portrait is never wider than its share of the row
          const share = `max(7rem, calc((min(100vw, 76rem) - 6rem - ${(n - 1) * 2.5}rem) / ${n}))`;
          const portraitW = `min(${row.size}rem, ${share})`;
          return (
            <div
              key={`${row.role}-${rIndex}`}
              className={`flex w-full flex-col items-center ${row.label ? 'border-t border-white/15 pt-6' : ''}`}
            >
              {row.label ? (
                <p
                  className="bx-heavy mb-10 self-start text-[1rem] uppercase leading-none tracking-[0.04em] text-white/60 sm:text-[1.25rem]"
                >
                  {row.label}
                </p>
              ) : null}
              <ul className="flex flex-wrap items-start justify-center gap-x-8 gap-y-12 sm:gap-x-10">
                {row.members.map((member, i) => {
                  const isOpen = !asModal && openId === member.id;
                  return (
                    <motion.li
                      key={member.id}
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, margin: '-40px' }}
                      transition={{ duration: 0.5, delay: i * 0.07, ease: EASE }}
                      className="flex flex-col items-center sm:flex-row sm:items-start"
                    >
                      <button
                        type="button"
                        {...(asModal ? { 'aria-haspopup': 'dialog' as const } : { 'aria-expanded': isOpen })}
                        aria-label={`${member.name}, ${row.role}. ${asModal ? 'Open profile' : isOpen ? 'Hide description' : 'Show description'}`}
                        onClick={(event) => {
                          if (asModal) {
                            triggerRef.current = event.currentTarget;
                            setModal({ member, role: row.role });
                          } else {
                            setOpenId(isOpen ? null : member.id);
                          }
                        }}
                        className="group block cursor-pointer text-center focus-visible:outline-none"
                        style={{ width: portraitW }}
                      >
                        <div
                          className={`mx-auto aspect-square overflow-hidden bg-[#1c2230] shadow-[0_24px_50px_-18px_rgba(0,0,0,0.8)] ring-1 ring-white/15 transition-transform duration-300 group-hover:-translate-y-1 group-focus-visible:-translate-y-1 ${
                            isOpen ? 'ring-[3px] ring-[#ff5a2c] ring-offset-4 ring-offset-[#111318]' : ''
                          }`}
                          style={{ width: portraitW, borderRadius: `${Math.max(1, row.size * 0.1)}rem` }}
                        >
                          <div
                            className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                          >
                            <Face member={member} initials={isLead ? 'text-[9rem]' : row.size > 14 ? 'text-[7rem]' : 'text-[4rem]'} />
                          </div>
                        </div>
                        <p
                          className={`mx-[-0.5rem] mt-5 text-balance font-bold leading-snug tracking-[-0.01em] ${
                            isLead ? 'text-[2.2rem] sm:text-[3rem]' : row.size > 14 ? 'text-[1.7rem]' : row.size > 12.5 ? 'text-[0.98rem]' : 'text-[0.95rem]'
                          }`}
                        >
                          {member.name}
                        </p>
                        {isLead && (member.position || member.tagline) && !isOpen ? (
                          <p className="mx-auto mt-2 max-w-sm text-[0.95rem] text-white/75">
                            {[member.position, member.tagline].filter(Boolean).join('  ·  ')}
                          </p>
                        ) : null}
                        {!isOpen ? (
                          <span className="mt-2 inline-block font-mono text-[0.7rem] font-bold uppercase tracking-[0.18em] text-white/55 group-hover:text-white">
                            {asModal ? 'View profile' : 'Discover'}
                          </span>
                        ) : null}
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen ? (
                          <Description key="d" member={member} role={row.role} wide={wide} onClose={() => setOpenId(null)} />
                        ) : null}
                      </AnimatePresence>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Pop-up profile for the larger levels */}
      <Dialog.Root open={modal !== null} onOpenChange={(v) => !v && setModal(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[#0b0d11]/85 backdrop-blur-sm data-[state=open]:animate-overlay-in" />
          <Dialog.Content
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              triggerRef.current?.focus();
            }}
            className="fixed left-1/2 top-1/2 z-50 grid max-h-[calc(100svh-2rem)] w-[min(54rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-white text-[#15171c] shadow-[0_40px_90px_-30px_rgba(0,0,0,0.8)] focus:outline-none data-[state=open]:animate-content-in md:grid-cols-[minmax(0,17rem)_1fr] md:grid-rows-1"
          >
            {modal ? (
              <>
                <Dialog.Title className="sr-only">{modal.member.name}</Dialog.Title>
                <Dialog.Description className="sr-only">{modal.role}</Dialog.Description>
                <div className="h-56 bg-[#111318] md:h-auto">
                  <Face member={modal.member} alt={modal.member.name} initials="text-[5rem]" />
                </div>
                <div className="min-h-0 overflow-y-auto p-6 sm:p-9">
                  <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#1f63d1]">{modal.role}</p>
                  <p className="bx-heavy mt-3 text-[1.6rem] leading-[1.08] sm:text-[2.1rem]">{modal.member.name}</p>
                  {modal.member.position || modal.member.tagline ? (
                    <p className="mt-2 text-base font-semibold text-[#424245]">
                      {[modal.member.position, modal.member.tagline].filter(Boolean).join('  ·  ')}
                    </p>
                  ) : null}
                  {(modal.member.description || '').trim() ? (
                    <div className="mt-5 space-y-3 text-[0.95rem] leading-relaxed text-[#424245]">
                      {modal.member.description
                        .split(/\n+/)
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                    </div>
                  ) : null}
                  {modal.member.tags?.length ? (
                    <ul className="mt-5 flex flex-wrap gap-2">
                      {modal.member.tags.map((tag) => (
                        <li key={tag} className="border border-[#15171c]/50 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.08em]">
                          {tag}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {modal.member.link ? (
                    <a
                      href={modal.member.link}
                      {...(/^https?:\/\//i.test(modal.member.link) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                      className="group mt-6 inline-flex items-center gap-1.5 text-sm font-bold hover:text-[#1f63d1]"
                    >
                      <span className="border-b-2 border-[#1f63d1] pb-0.5">Profile</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </a>
                  ) : null}
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close"
                    className="absolute right-3 top-3 grid h-10 w-10 cursor-pointer place-items-center border-2 border-[#15171c] bg-white text-[#15171c] transition-colors hover:bg-[#15171c] hover:text-white"
                  >
                    <X className="h-5 w-5" aria-hidden />
                  </button>
                </Dialog.Close>
              </>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
