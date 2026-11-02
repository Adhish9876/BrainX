'use client';

import { useState, useRef, useEffect, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'motion/react';
import { ArrowUpRight } from '@phosphor-icons/react';
import Reveal from './Reveal';

type Pillar = {
  id: string;
  number: string;
  title: string;
  image: string;
  shortSummary: string;
  position: 'tl' | 'tr' | 'bl' | 'br';
};

const PILLARS: Pillar[] = [
  {
    id: 'bci',
    number: '01',
    title: 'Brain–Computer Interfaces',
    image: '/assets/1st-Photoroom.png',
    shortSummary:
      'Decoding imagined speech and motor intent to control external assistive devices.',
    position: 'tl',
  },
  {
    id: 'eeg-signal-processing',
    number: '02',
    title: 'EEG Signal Processing',
    image: '/assets/2nd-Photoroom.png',
    shortSummary:
      'Multi-channel noise cleaning, CSP-TP feature extraction, and time-frequency decomposition.',
    position: 'tr',
  },
  {
    id: 'affective-computing',
    number: '03',
    title: 'Affective Computing',
    image: '/assets/3rd-Photoroom.png',
    shortSummary:
      'Decoding emotional intelligence, personality traits, and stress from biosignals.',
    position: 'bl',
  },
  {
    id: 'machine-learning',
    number: '04',
    title: 'Machine Learning',
    image: '/assets/4th-Photoroom.png',
    shortSummary:
      'Subject-independent deep neural networks and transfer learning for neural prediction.',
    position: 'br',
  },
];

const EASE_SLOW = [0.12, 1, 0.2, 1] as const;

const titleVariants = {
  hidden: {
    opacity: 0,
    y: 44,
    transition: { duration: 1.2, ease: EASE_SLOW },
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 2.4, ease: EASE_SLOW },
  },
};

const brainVariants = {
  hidden: {
    opacity: 0,
    scale: 0.84,
    y: 56,
    transition: { duration: 1.2, ease: EASE_SLOW },
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 2.5, ease: EASE_SLOW },
  },
};

const linesVariants = {
  hidden: {
    opacity: 0,
    transition: { duration: 1.0, ease: EASE_SLOW },
  },
  visible: {
    opacity: 0.45,
    transition: { duration: 2.5, ease: EASE_SLOW },
  },
};

const nodeVariants = {
  tl: {
    hidden: {
      opacity: 0,
      x: -44,
      y: 64,
      transition: { duration: 1.2, ease: EASE_SLOW },
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: { duration: 2.5, ease: EASE_SLOW },
    },
  },
  tr: {
    hidden: {
      opacity: 0,
      x: 44,
      y: 64,
      transition: { duration: 1.2, ease: EASE_SLOW },
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: { duration: 2.5, ease: EASE_SLOW },
    },
  },
  bl: {
    hidden: {
      opacity: 0,
      x: -44,
      y: 76,
      transition: { duration: 1.2, ease: EASE_SLOW },
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: { duration: 2.5, ease: EASE_SLOW },
    },
  },
  br: {
    hidden: {
      opacity: 0,
      x: 44,
      y: 76,
      transition: { duration: 1.2, ease: EASE_SLOW },
    },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: { duration: 2.5, ease: EASE_SLOW },
    },
  },
};

/** The width the board's drawings were laid out for; beside the updates panel it is scaled down from this */
const BOARD_DESIGN_W = 1240;

export default function WhatWeDo({ aside }: { aside?: ReactNode }) {
  const [hoveredPillar, setHoveredPillar] = useState<Pillar | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const boardBox = useRef<HTMLDivElement>(null);
  const [boardScale, setBoardScale] = useState(0.7);
  useEffect(() => {
    const el = boardBox.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoardScale(el.clientWidth / BOARD_DESIGN_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const containerRef = useRef<HTMLElement>(null);

  // Track when the section crosses a clear scroll threshold
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'start start'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (latest > 0.28 && !isUnlocked) {
      setIsUnlocked(true);
    } else if (latest <= 0.18 && isUnlocked) {
      setIsUnlocked(false);
    }
  });

  const animState = isUnlocked ? 'visible' : 'hidden';

  return (
    <section
      ref={containerRef}
      id="what-we-do"
      aria-labelledby="what-heading"
      className="relative isolate flex min-h-0 flex-col items-center justify-center overflow-hidden bg-[#f3f5f9] bg-[radial-gradient(#15171c1f_1px,transparent_1px)] bg-[length:22px_22px] py-12 lg:min-h-[92svh] lg:py-16"
    >
      <div className="mb-8 flex w-full max-w-[84rem] items-end justify-between gap-4 border-b-2 border-[#15171c] px-4 pb-4 sm:px-8 lg:mb-10 lg:px-12">
        <div>
          <p className="bx-heavy text-base uppercase text-[#1f63d1] sm:text-lg">What we study</p>
          <p className="bx-heavy mt-1 text-[1.7rem] leading-[1.05] text-[#15171c] sm:text-[2.6rem]">Our research domains</p>
        </div>
        <Link
          href="/research"
          className="group mb-1 hidden items-center gap-5 border-l-[5px] border-[#ff5a2c] bg-[#15171c] py-3 pl-4 pr-4 text-white transition-colors hover:bg-[#ff5a2c] sm:flex"
        >
          <span className="bx-heavy text-xs uppercase">All research</span>
          <ArrowUpRight weight="bold" className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      

      <div className={`w-full mx-auto px-4 sm:px-8 lg:px-12 ${aside ? 'lg:grid lg:max-w-[108rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-stretch lg:gap-8 xl:gap-12' : 'flex items-center justify-center'}`}>
        {/* ── DESKTOP WHITEBOARD CANVAS (Slightly smaller with generous framing) ── */}
        {/* With the updates panel beside it, the whole board is scaled down as one piece (its drawings keep their proportions) */}
        <div
          ref={boardBox}
          className={aside ? 'hidden self-start lg:block relative w-full aspect-[1672/941]' : 'contents'}
          style={aside ? { maxWidth: 'min(100%, calc(78svh * 1672 / 941))' } : undefined}
        >
        <div
          style={aside ? { width: BOARD_DESIGN_W, transform: `scale(${boardScale})`, transformOrigin: '0 0' } : { maxWidth: 'min(86vw, calc(82svh * 1672 / 941))' }}
          className={`hidden lg:block aspect-[1672/941] select-none ${aside ? 'absolute left-0 top-0' : 'relative mx-auto w-full'}`}
        >
          {/* Whiteboard background image in exact native aspect ratio */}
          {/* Solid white backing: the board photo is semi-transparent, so on the black page it would turn grey */}
          <div aria-hidden="true" className="absolute inset-x-[2.2%] top-[2.6%] bottom-[5%] rounded-[0.4rem] bg-white" />
          <Image
            src="/Board.png"
            alt=""
            fill
            priority
            sizes="90vw"
            className="pointer-events-none object-contain drop-shadow-[0_26px_34px_rgba(21,23,28,0.28)]"
          />

          {/* Inner whiteboard drawing surface (avoids silver frame & bottom marker tray) */}
          <div className="absolute inset-x-[4.5%] top-[2.5%] bottom-[8.5%]">
            {/* Title inside top of whiteboard */}
            <div className="flex flex-col items-center text-center">
              <h2 id="what-heading" className="sr-only">
                Our Research Domains
              </h2>
              <motion.div
                initial="hidden"
                animate={animState}
                variants={titleVariants}
              >
                <img
                  src="/research_domain_clean.png"
                  alt="Our Research Domains"
                  className="h-[2.9rem] w-auto object-contain xl:h-[3.4rem]"
                />
              </motion.div>
            </div>

            {/* Diagram area below title */}
            <div className="relative -mt-3 h-[calc(100%-3.2rem)] w-full">
              {/* Connecting Curved Guide Lines - Threshold Triggered */}
              <motion.svg
                initial="hidden"
                animate={animState}
                variants={linesVariants}
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 1000 560"
                fill="none"
                preserveAspectRatio="none"
              >
                {/* Top-Left: BCI */}
                <path
                  d="M 255 150 C 335 190, 420 235, 460 260"
                  stroke="#0284c7"
                  strokeWidth="2.4"
                  strokeDasharray="5 5"
                />
                {/* Top-Right: EEG */}
                <path
                  d="M 745 150 C 665 190, 580 235, 540 260"
                  stroke="#059669"
                  strokeWidth="2.4"
                  strokeDasharray="5 5"
                />
                {/* Bottom-Left: Affective */}
                <path
                  d="M 255 410 C 335 370, 420 325, 460 300"
                  stroke="#d97706"
                  strokeWidth="2.4"
                  strokeDasharray="5 5"
                />
                {/* Bottom-Right: ML */}
                <path
                  d="M 745 410 C 665 370, 580 325, 540 300"
                  stroke="#7c3aed"
                  strokeWidth="2.4"
                  strokeDasharray="5 5"
                />
              </motion.svg>

              {/* Central Brain Core with Dynamic Thought Bubble emerging directly from it */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
                {/* Thought Bubble: positioned in the open upper-right area above brain */}
                <AnimatePresence>
                  {hoveredPillar && (
                    <motion.div
                      key={hoveredPillar.id}
                      initial={{ opacity: 0, scale: 0.8, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.8, y: 8 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                      className="pointer-events-none absolute top-12 left-[75%] -translate-x-1/2 -translate-y-full z-50 w-[190px] h-[190px] xl:w-[208px] xl:h-[208px] filter drop-shadow-[0_16px_36px_rgba(0,0,0,0.18)]"
                    >
                      <div className="relative w-full h-full">
                        <Image
                          src="/assets/bubble-clean.png"
                          alt="Thought Bubble"
                          fill
                          sizes="300px"
                          className="object-contain"
                          priority
                        />

                        <div className="absolute inset-x-9 top-6 bottom-[4.3rem] flex flex-col items-center justify-center text-center">
                          <h4 className="font-sans text-[0.66rem] font-bold leading-tight text-black max-w-[118px]">
                            {hoveredPillar.title}
                          </h4>

                          <p className="mt-0.5 font-sans text-[0.52rem] font-medium leading-snug text-black/90 max-w-[108px]">
                            {hoveredPillar.shortSummary}
                          </p>

                          <span className="mt-1 inline-flex items-center gap-1 font-mono text-[0.48rem] font-bold text-black/80">
                            <span>Click node to view</span>
                            <ArrowUpRight weight="bold" className="h-1.5 w-1.5" />
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Central Brain Illustration - Threshold Triggered */}
                <motion.div
                  initial="hidden"
                  animate={animState}
                  variants={brainVariants}
                  className="flex flex-col items-center"
                >
                  <div className="relative w-[15rem] h-[12rem] xl:w-[17.5rem] xl:h-[14rem] 2xl:w-[19rem] 2xl:h-[15.2rem] filter drop-shadow-[0_12px_28px_rgba(0,0,0,0.06)]">
                    <Image
                      src="/assets/main-Photoroom.png"
                      alt="Brain Core"
                      fill
                      sizes="(min-width:1024px) 20vw, 60vw"
                      className="object-contain"
                      priority
                    />
                  </div>

                  <span className="mt-1 text-center font-mono text-[0.66rem] xl:text-[0.72rem] font-semibold tracking-widest text-muted/75 uppercase">
                    Neural Processing Core
                  </span>
                </motion.div>
              </div>

              {/* 1. TOP-LEFT: Brain–Computer Interfaces */}
              <div className="absolute left-[2.5%] top-[0%] z-30">
                <NodeItem
                  pillar={PILLARS[0]}
                  onHover={() => setHoveredPillar(PILLARS[0])}
                  onLeave={() => setHoveredPillar(null)}
                  animState={animState}
                  variants={nodeVariants.tl}
                />
              </div>

              {/* 2. TOP-RIGHT: EEG Signal Processing */}
              <div className="absolute right-[2.5%] top-[0%] z-30">
                <NodeItem
                  pillar={PILLARS[1]}
                  onHover={() => setHoveredPillar(PILLARS[1])}
                  onLeave={() => setHoveredPillar(null)}
                  animState={animState}
                  variants={nodeVariants.tr}
                />
              </div>

              {/* 3. BOTTOM-LEFT: Affective Computing */}
              <div className="absolute left-[2.5%] bottom-[0.5%] z-30">
                <NodeItem
                  pillar={PILLARS[2]}
                  onHover={() => setHoveredPillar(PILLARS[2])}
                  onLeave={() => setHoveredPillar(null)}
                  animState={animState}
                  variants={nodeVariants.bl}
                />
              </div>

              {/* 4. BOTTOM-RIGHT: Machine Learning */}
              <div className="absolute right-[2.5%] bottom-[0.5%] z-30">
                <NodeItem
                  pillar={PILLARS[3]}
                  onHover={() => setHoveredPillar(PILLARS[3])}
                  onLeave={() => setHoveredPillar(null)}
                  animState={animState}
                  variants={nodeVariants.br}
                />
              </div>
            </div>
          </div>
        </div>

        </div>

        {aside ? <div className="hidden lg:flex lg:flex-col lg:justify-end">{aside}</div> : null}

        {/* ── MOBILE / TABLET VIEW ── */}
        <div className="lg:hidden w-full max-w-[76rem] mx-auto px-4 sm:px-6">
          <div className="flex flex-col items-center text-center pb-4">
            <img
              src="/research_domain_clean.png"
              alt="Our Research Domains"
              className="h-9 w-auto object-contain sm:h-11"
            />
          </div>

          <div className="mt-4 space-y-5 sm:mt-6 sm:space-y-7">
            <Reveal>
              <div className="flex flex-col items-center text-center">
                <div className="relative w-40 h-32 sm:w-56 sm:h-44">
                  <Image
                    src="/assets/main-Photoroom.png"
                    alt="Brain Core"
                    fill
                    sizes="(min-width:1024px) 20vw, 60vw"
                    className="object-contain"
                    priority
                  />
                </div>
                <p className="mt-1 font-mono text-[0.7rem] sm:text-xs uppercase tracking-wider text-muted">
                  Neural Processing Core
                </p>
              </div>
            </Reveal>

            <div className="grid gap-3.5 sm:gap-5 sm:grid-cols-2">
              {PILLARS.map((pillar, i) => (
                <Reveal key={pillar.id} delay={i * 0.08}>
                  <Link
                    href="/research"
                    className="group block rounded-2xl border border-ink/10 bg-white/90 p-3.5 sm:p-5 shadow-xs transition-all hover:border-ink/30 hover:shadow-md"
                  >
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="relative h-14 w-20 sm:h-20 sm:w-28 shrink-0">
                        <Image
                          src={pillar.image}
                          alt={pillar.title}
                          fill
                          sizes="(min-width:1024px) 22vw, 60vw"
                          className="object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-mono text-[0.62rem] font-semibold text-muted uppercase">
                          Domain {pillar.number}
                        </span>
                        <h3 className="mt-0.5 text-xs sm:text-sm font-semibold text-ink group-hover:text-navy-700">
                          {pillar.title}
                        </h3>
                        <ArrowUpRight weight="bold" className="mt-1 h-3.5 w-3.5 text-ink/30" />
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-muted line-clamp-2 sm:line-clamp-none">
                      {pillar.shortSummary}
                    </p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Individual Drawing Node */
function NodeItem({
  pillar,
  onHover,
  onLeave,
  animState,
  variants,
}: {
  pillar: Pillar;
  onHover: () => void;
  onLeave: () => void;
  animState: 'hidden' | 'visible';
  variants: any;
}) {
  return (
    <motion.div
      initial="hidden"
      animate={animState}
      variants={variants}
      className="relative will-change-transform"
    >
      <Link
        href="/research"
        onMouseEnter={onHover}
        onMouseLeave={onLeave}
        className="group block cursor-pointer transition-transform duration-300 hover:scale-105 active:scale-95"
      >
        {/* Standalone illustration sized to fit cleanly inside the whiteboard */}
        <div className="relative w-[17rem] h-[11.8rem] xl:w-[20rem] xl:h-[13.9rem] 2xl:w-[22rem] 2xl:h-[15.4rem] filter drop-shadow-[0_8px_20px_rgba(0,0,0,0.06)]">
          <Image
            src={pillar.image}
            alt={pillar.title}
            fill
            sizes="(min-width:1024px) 22vw, 60vw"
            className="object-contain transition-opacity duration-200 group-hover:opacity-95"
          />
        </div>

        {/* Click indicator */}
        <div className="mt-1 text-center">
          <span className="inline-flex items-center gap-1 font-mono text-[0.68rem] xl:text-[0.74rem] font-semibold uppercase tracking-wider text-muted/80 group-hover:text-ink transition-colors">
            <span>Explore {pillar.title}</span>
            <ArrowUpRight weight="bold" className="h-3 w-3" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

