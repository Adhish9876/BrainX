import type { Metadata } from 'next';
import Link from 'next/link';
import { House } from 'lucide-react';
import ProjectsReel from '@/components/public/ProjectsReel';
import { getContent } from '@/lib/content';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Neural interfaces, decoders and assistive systems built at BrainX Lab, by the team and by students.',
};

export default function ProjectsPage() {
  const { projects, pictures, team } = getContent();
  // Lab photographs for the hero; placeholders show until some are uploaded
  const photos = pictures.flatMap((group) => group.images).slice(6, 8);

  return (
    <div className="relative isolate bg-white">
      <section aria-labelledby="projects-heading" className="relative z-10 bg-[#111318] text-white lg:h-[24rem]">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          {photos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photos[0]} alt="" draggable={false} className="h-full w-full object-cover opacity-35 grayscale" />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-[#111318] via-[#111318]/70 to-transparent" />
        </div>

        <div className="shell relative flex h-full flex-col justify-start gap-10 pb-14 pt-8 lg:gap-14">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-white/85">
            <Link href="/" aria-label="Home" className="hover:text-white">
              <House className="h-4 w-4" aria-hidden />
            </Link>
            <span aria-hidden="true" className="text-white/50">/</span>
            <span>Projects</span>
          </nav>

          <div className="max-w-3xl lg:max-w-[60%]">
            <p className="bx-heavy text-lg uppercase text-[#ff5a2c] sm:text-xl">Our projects</p>
            <h1 id="projects-heading" className="bx-heavy mt-3 text-[2.9rem] leading-[1.02] sm:text-[3.6rem] lg:text-[4.3rem]">
              Built in the&nbsp;lab.
            </h1>
          </div>
        </div>

      </section>

      <ProjectsReel projects={projects} team={team.map((m) => ({ name: m.name, image: m.image }))} />
    </div>
  );
}
