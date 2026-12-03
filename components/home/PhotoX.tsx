'use client';

import { useEffect, useMemo, useState } from 'react';

/**
 * The X of BrainX on a 7 × 7 grid: one square photo along each diagonal, touching corner to corner,
 * so the photographs draw two clean crossing strokes.
 */
const GLYPH = [
  'X.....X',
  '.X...X.',
  '..X.X..',
  '...X...',
  '..X.X..',
  '.X...X.',
  'X.....X',
];
const ROWS = GLYPH.length;
const COLS = GLYPH[0].length;
const CELLS = GLYPH.flatMap((line, row) => [...line].flatMap((ch, col) => (ch === 'X' ? [{ row, col }] : [])));
/** Tiles that touch, so a photo that has to repeat never sits next to itself. */
const NEIGHBOURS = CELLS.map((a) => CELLS.flatMap((b, j) => (Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1 && (a.row !== b.row || a.col !== b.col) ? [j] : [])));

/** The next photo for a tile: moving on from `from`, skipping any its neighbours are showing. */
function nextFree(tile: number, from: number, shown: number[], count: number): number {
  for (let step = 1; step <= count; step++) {
    const candidate = (from + step) % count;
    if (!NEIGHBOURS[tile].some((j) => shown[j] === candidate)) return candidate;
  }
  return (from + 1) % count;
}

/** A starting layout with no two touching tiles on the same photo. */
function initialLayout(count: number): number[] {
  const out: number[] = [];
  CELLS.forEach((_, i) => {
    out[i] = count ? nextFree(i, (i * 5 - 1 + count) % count, out, count) : 0;
  });
  return out;
}

/**
 * The lab's photographs arranged as an X of square tiles. They stay still; pointing at a tile swaps it to the next photo.
 */
export default function PhotoX({ images }: { images: string[] }) {
  const pool = useMemo(() => {
    const unique = Array.from(new Set(images.filter(Boolean)));
    return unique.length ? unique : [];
  }, [images]);

  // Each tile starts on a different photo, spread through the set
  const [shown, setShown] = useState<number[]>(() => initialLayout(pool.length));
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    setShown(initialLayout(pool.length));
  }, [pool.length]);

  // Load every photo up front, so a swap shows the next one at once with no blank frame
  useEffect(() => {
    pool.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [pool]);

  // Pointing at a tile moves it on to the next photo, once
  const advance = (tile: number) => {
    setHovered(tile);
    if (pool.length < 2) return;
    setShown((cur) => cur.map((v, i) => (i === tile ? nextFree(i, v, cur, pool.length) : v)));
  };

  if (!pool.length) return null;

  return (
    <div
      role="img"
      aria-label="Photographs from BrainX Lab arranged in the shape of an X"
      className="grid w-full"
      style={{ aspectRatio: `${COLS} / ${ROWS}`, gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${ROWS}, minmax(0, 1fr))` }}
      onPointerLeave={() => setHovered(null)}
    >
      {CELLS.map((cell, i) => {
        const src = pool[shown[i] % pool.length];
        return (
          <div
            key={`${cell.row}-${cell.col}`}
            onPointerEnter={() => advance(i)}
            className="relative overflow-hidden bg-[#e9ecf1]"
            style={{ gridRow: cell.row + 1, gridColumn: cell.col + 1 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        );
      })}
    </div>
  );
}
