'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';
import DriftWall, { type DriftWallItem } from '@/components/ui/DriftWall';
import SectionHead from './SectionHead';
import type { PictureGroup } from '@/lib/types';

const MIN_WALL_TILES = 15;

function buildWallItems(pictures: PictureGroup[]): DriftWallItem[] | undefined {
  // Ignore the two built-in placeholder demo groups unless the user renames them or adds real groups
  const realGroups = pictures.filter((group) => !/placeholder/i.test(group.name));
  const rawItems: DriftWallItem[] = [];

  for (const group of realGroups) {
    for (const image of group.images) {
      rawItems.push({
        image,
        title: group.name,
        subtitle: group.date || group.description || undefined,
      });
    }
  }

  if (rawItems.length === 0) return undefined;

  const filled: DriftWallItem[] = [...rawItems];
  while (filled.length < MIN_WALL_TILES) {
    filled.push(rawItems[filled.length % rawItems.length]);
  }
  return filled;
}

export default function LabLife({ pictures = [] }: { pictures?: PictureGroup[] }) {
  const customItems = buildWallItems(pictures);
  const sectionRef = useRef<HTMLElement>(null);

  // Smooth scroll progression: starts slowly as section enters, fully appears by ~1/3 of screen
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 92%', 'start 35%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 24,
    restDelta: 0.001,
  });

  const headerOpacity = useTransform(smoothProgress, [0.08, 0.85], [0, 1]);
  const headerY = useTransform(smoothProgress, [0.08, 0.85], [36, 0]);

  const wallOpacity = useTransform(smoothProgress, [0.2, 0.95], [0, 1]);
  const wallScale = useTransform(smoothProgress, [0.2, 0.95], [0.94, 1]);

  return (
    <section
      ref={sectionRef}
      id="gallery"
      aria-labelledby="gallery-heading"
      className="overflow-hidden bg-white pb-10 pt-12 md:pb-14 md:pt-14"
    >
      <motion.div style={{ opacity: headerOpacity, y: headerY }} className="mx-auto w-full max-w-[92rem] px-5 sm:px-8 lg:px-12">
        <SectionHead label="Gallery" id="gallery-heading" title="Life in the lab." link={{ href: '/pictures', label: 'All pictures' }} />
      </motion.div>

      {/* 3D DriftWall stage */}
      <motion.div
        style={{ opacity: wallOpacity, scale: wallScale }}
        className="relative mx-auto mt-10 h-[600px] w-full max-w-[1640px] px-2 md:h-[680px] md:px-6"
      >
        <DriftWall
          items={customItems}
          columns={5}
          tileWidth={260}
          tileHeight={172}
          gap={18}
          tilt={16}
          turn={-14}
          perspective={1200}
          depth={120}
          speed={42}
          direction="up"
          variance={0.45}
          parallax={0.6}
          lift={64}
          fade={0}
          dim={1}
          overlayColor="transparent"
        />
      </motion.div>
    </section>
  );
}
