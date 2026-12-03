import type { Metadata } from 'next';
import Link from 'next/link';
import { House } from 'lucide-react';
import EegCap3D from '@/components/public/EegCap3D';
import { getContent } from '@/lib/content';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Neural interfaces, decoders and assistive systems built at BrainX Lab, explored on an EEG cap.',
};

export default function ProjectsPage() {
  const { projects, team } = getContent();
  return (
    <div className="relative isolate -mb-12 bg-[#e2e4e9] text-[#0b0d11]">
      <section aria-labelledby="threed-heading" className="relative z-10 -mt-16 bg-[#111318] pt-16 text-white sm:-mt-20 sm:pt-20 md:-mt-24 md:pt-24">
        <div className="shell flex flex-col gap-6 pb-14 pt-4 lg:gap-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-white/85">
            <Link href="/" aria-label="Home" className="hover:text-white">
              <House className="h-4 w-4" aria-hidden />
            </Link>
            <span aria-hidden="true" className="text-white/50">/</span>
            <span>Projects</span>
          </nav>
          <div className="max-w-3xl">
            <p className="bx-heavy text-lg uppercase text-[#ff5a2c] sm:text-xl">Projects</p>
            <h1 id="threed-heading" className="bx-heavy mt-3 text-[2.4rem] leading-[1.02] sm:text-[3.6rem] lg:text-[4.3rem]">
              Our projects.
            </h1>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden pb-20 pt-16 md:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage: 'radial-gradient(rgba(11,13,17,0.10) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            maskImage: 'linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent)',
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-[10%] -z-10 h-[32rem] w-[32rem] rounded-full bg-[#1f63d1]/15 blur-[130px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-44 bottom-[8%] -z-10 h-[32rem] w-[32rem] rounded-full bg-[#ff5a2c]/10 blur-[140px]" />
        <div className="shell">
          <EegCap3D projects={projects} team={team.map((m) => ({ name: m.name, image: m.image }))} />
        </div>
      </section>
    </div>
  );
}
