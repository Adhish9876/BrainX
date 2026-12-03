import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

/**
 * The site's section heading, as used across the public pages: an orange label, a heavy headline,
 * and a black block link with an orange edge.
 */
export default function SectionHead({
  label,
  title,
  id,
  link,
  tone = 'light',
}: {
  label: string;
  title: ReactNode;
  id?: string;
  link?: { href: string; label: string };
  tone?: 'light' | 'dark';
}) {
  const dark = tone === 'dark';
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b pb-6 ${dark ? 'border-white/15' : 'border-[#15171c]/15'}`}>
      <div>
        <p className={`flex items-center gap-3 text-[0.78rem] font-semibold uppercase tracking-[0.22em] ${dark ? 'text-[#9db8ff]' : 'text-[#1f63d1]'}`}>
          <span aria-hidden="true" className="h-px w-8 bg-current" />
          {label}
        </p>
        <h2 id={id} className={`bx-heavy mt-2 text-[2rem] leading-[1.05] sm:text-[2.7rem] lg:text-[3.1rem] ${dark ? 'text-white' : 'text-[#15171c]'}`}>
          {title}
        </h2>
      </div>
      {link ? (
        <Link
          href={link.href}
          className={`group mb-1 inline-flex items-center gap-2 text-[0.95rem] font-medium transition-colors ${
            dark ? 'text-white/70 hover:text-white' : 'text-[#15171c]/70 hover:text-[#15171c]'
          }`}
        >
          <span>{link.label}</span>
          <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}
