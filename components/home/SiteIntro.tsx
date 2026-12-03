'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';

const INTRO_KEY = 'bx-site-intro';

/** The opening: the logo blooms in, rings spread out from it, then it zooms through to the page. */
function Intro({ play, onDone }: { play: boolean; onDone: () => void }) {
  React.useEffect(() => {
    if (!play) return;
    const t = window.setTimeout(onDone, 2600);
    return () => window.clearTimeout(t);
  }, [play, onDone]);

  return (
    <motion.div
      role="presentation"
      onClick={play ? onDone : undefined}
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: play ? 0.6 : 0 } }}
      className="fixed inset-0 z-[80] grid cursor-pointer place-items-center overflow-hidden bg-[#0b0d11]"
    >
      {play ? (
        <>
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0.3, opacity: 0.7 }}
            animate={{ scale: 3.2, opacity: 0 }}
            transition={{ delay: 0.55, duration: 1.7, ease: 'easeOut' }}
            className="absolute h-[22rem] w-[22rem] rounded-full border-2 border-[#3b7bff]"
          />
          <motion.span
            aria-hidden="true"
            initial={{ scale: 0.3, opacity: 0.7 }}
            animate={{ scale: 3.2, opacity: 0 }}
            transition={{ delay: 0.85, duration: 1.7, ease: 'easeOut' }}
            className="absolute h-[22rem] w-[22rem] rounded-full border-2 border-[#ff5a2c]"
          />
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{ duration: 2.5, times: [0, 0.3, 0.7, 1] }}
            className="absolute h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(59,123,255,0.32),rgba(255,90,44,0.16)_50%,transparent_70%)] blur-2xl"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <motion.img
            src="/brainx_lab_logo_solid.png"
            alt="BrainX Lab"
            draggable={false}
            initial={{ scale: 0.8, opacity: 0, filter: 'blur(14px)' }}
            animate={{
              scale: [0.8, 1, 1, 1.9],
              opacity: [0, 1, 1, 0],
              filter: ['blur(14px)', 'blur(0px)', 'blur(0px)', 'blur(6px)'],
            }}
            transition={{ duration: 2.5, times: [0, 0.32, 0.72, 1], ease: 'easeInOut' }}
            className="relative h-[min(46vw,14rem)] w-auto select-none"
          />
        </>
      ) : null}
    </motion.div>
  );
}


/** Plays once per visit, when the site first loads on the home page; not again in the same session, and not with reduced motion. */
export default function SiteIntro() {
  const [phase, setPhase] = React.useState<'check' | 'play' | 'done'>('check');

  React.useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(INTRO_KEY) === '1';
    } catch {
      /* storage unavailable: play it */
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (seen || reduced) {
      setPhase('done');
      return;
    }
    setPhase('play');
  }, []);

  React.useEffect(() => {
    if (phase === 'done') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  // Marked as seen only once it has played, so a refresh mid-animation does not skip it
  const finish = React.useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      /* ignore */
    }
    setPhase('done');
  }, []);

  return <AnimatePresence>{phase !== 'done' ? <Intro key="intro" play={phase === 'play'} onDone={finish} /> : null}</AnimatePresence>;
}
