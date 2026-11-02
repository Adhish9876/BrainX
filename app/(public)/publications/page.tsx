import type { Metadata } from 'next';
import { BookOpen } from 'lucide-react';
import EmptyState from '@/components/public/EmptyState';
import PublicationsTimeline from '@/components/public/PublicationsTimeline';
import { getContent } from '@/lib/content';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Publications',
  description: 'Journal articles, conference papers and books from BrainX Lab.',
};

export default function PublicationsPage() {
  const { publications, site, pictures } = getContent();
  // Lab photographs for the hero; placeholders show until some are uploaded
  const photos = pictures.flatMap((group) => group.images).slice(2, 4);

  return publications.length > 0 ? (
    <PublicationsTimeline publications={publications} yearImages={site.publicationYearImages} photos={photos} />
  ) : (
    <div className="shell py-20">
      <EmptyState
        icon={<BookOpen className="h-5 w-5" aria-hidden />}
        title="Publications"
        message="Publications will be listed here."
      />
    </div>
  );
}
