import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { House } from 'lucide-react';
import EventsDispatch from '@/components/public/EventsDispatch';
import { getContent } from '@/lib/content';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Events & News',
  description: 'Events, talks and news from BrainX Lab.',
};

export default function EventsPage() {
  const { events, news, pictures } = getContent();
  // Lab photographs for the hero; placeholders show until some are uploaded
  const photos = pictures.flatMap((group) => group.images).slice(8, 10);
  const buildDay = new Date().toISOString().slice(0, 10);

  return (
    <div className="relative isolate bg-white">
      <section aria-labelledby="events-heading" className="-mt-16 sm:-mt-20 md:-mt-24 relative z-10 bg-[#111318] pt-16 sm:pt-20 md:pt-24 text-white lg:h-[30rem]">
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
            <span>Events &amp; News</span>
          </nav>

          <div className="max-w-3xl lg:max-w-[60%]">
            <p className="bx-heavy text-lg uppercase text-[#ff5a2c] sm:text-xl">Events &amp; news</p>
            <h1 id="events-heading" className="bx-heavy mt-3 text-[2.9rem] leading-[1.02] sm:text-[3.6rem] lg:text-[4.3rem]">
              What&apos;s happening at&nbsp;BrainX.
            </h1>
          </div>
        </div>

      </section>

      <Suspense fallback={<div className="h-96 bg-[#111318]" aria-hidden />}>
        <EventsDispatch events={events} news={news} buildDay={buildDay} />
      </Suspense>
    </div>
  );
}
