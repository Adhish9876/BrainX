import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, House, Mail } from 'lucide-react';
import Reveal from '@/components/home/Reveal';
import TeamRoster from '@/components/public/TeamRoster';
import { getContent, groupTeamByRole } from '@/lib/content';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: 'Team',
  description: 'The people of BrainX Lab, IIITDM Kancheepuram.',
};

/** Card size steps down the hierarchy: PI largest, then staff and scholars, masters, bachelors, alumni. */
const SIZE_BY_ROLE: Record<string, 'xl' | 'lg' | 'md' | 'sm' | 'xs'> = {
  'Principal Investigator': 'xl',
  'Project Staff & Research Scholar': 'lg',
  'Masters Student': 'md',
  'Bachelors Students': 'sm',
  Alumni: 'xs',
};

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export default function TeamPage() {
  const { team, site, pictures } = getContent();
  // Lab photographs for the hero; placeholders show until some are uploaded
  const photos = pictures.flatMap((group) => group.images).slice(4, 6);
  const principal = team.find((member) => member.role === 'Principal Investigator');
  const rawGroups = groupTeamByRole(team.filter((member) => member.id !== principal?.id));

  // Project Staff and Research Scholar are presented together as one section
  const COMBINED_ROLES = ['Project Staff', 'Research Scholar'];
  // A person listed under both roles (same name) is shown once, with their details combined
  const combinedMembers = COMBINED_ROLES.flatMap(
    (role) => rawGroups.find((group) => group.role === role)?.members ?? [],
  ).reduce<typeof team>((merged, member) => {
    const existing = merged.find((m) => m.name.trim().toLowerCase() === member.name.trim().toLowerCase());
    if (!existing) return [...merged, { ...member }];
    const join = (x: string, y: string, sep: string) =>
      [x, y].filter((v, i, arr) => v && arr.indexOf(v) === i).join(sep);
    existing.position = join(existing.position, member.position, ' · ');
    existing.tagline = join(existing.tagline ?? '', member.tagline ?? '', ' · ');
    // Join both bios and drop any sentence that appears in both records
    const seen = new Set<string>();
    existing.description = [existing.description, member.description]
      .join(' ')
      .split(/(?<=[.;])\s+/)
      .filter((sentence) => {
        const key = sentence.trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .join(' ');
    existing.image = existing.image || member.image;
    existing.link = existing.link || member.link;
    return merged;
  }, []);
  const firstCombinedIndex = rawGroups.findIndex((group) => COMBINED_ROLES.includes(group.role));
  const groups = rawGroups
    .filter((group) => !COMBINED_ROLES.includes(group.role))
    .map((group) => ({ ...group }));
  if (combinedMembers.length > 0) {
    groups.splice(Math.max(0, firstCombinedIndex), 0, {
      role: 'Project Staff & Research Scholar',
      members: combinedMembers,
    });
  }

  // Fixed section order, so Alumni always come last regardless of where they sit in the data
  const ROLE_ORDER = ['Project Staff & Research Scholar', 'Masters Student', 'Bachelors Students', 'Alumni'];
  groups.sort((a, b) => {
    const rank = (role: string) => {
      const i = ROLE_ORDER.indexOf(role);
      return i === -1 ? ROLE_ORDER.length - 1.5 : i;
    };
    return rank(a.role) - rank(b.role);
  });

  const sections = [
    ...(principal ? [{ role: 'Principal Investigator', members: [principal] }] : []),
    ...groups,
  ];

  return (
    <div className="relative isolate bg-white">
      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section aria-labelledby="team-heading" className="-mt-16 sm:-mt-20 md:-mt-24 relative z-10 bg-[#111318] pt-16 sm:pt-20 md:pt-24 text-white lg:h-[30rem]">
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
            <span>Team</span>
          </nav>

          <div className="max-w-3xl lg:max-w-[60%]">
            <p className="bx-heavy text-lg uppercase text-[#ff5a2c] sm:text-xl">Our team</p>
            <h1 id="team-heading" className="bx-heavy mt-3 text-[2.9rem] leading-[1.02] sm:text-[3.6rem] lg:text-[4.3rem]">
              The people behind the brain&nbsp;research.
            </h1>
          </div>
        </div>

      </section>

      <TeamRoster sections={sections} />

      <div className="pb-20">
        {/* ── JOIN THE LAB ───────────────────────────────────────────────── */}
        {site.email ? (
          <Reveal className="shell mt-16">
            <section aria-labelledby="join-title" className="bg-[#1f63d1] px-6 py-12 text-white sm:px-12 sm:py-16">
              <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <h2 id="join-title" className="bx-heavy text-[1.9rem] leading-[1.1] sm:text-[2.6rem]">
                    Interested in working with us?
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-white/80">
                    We welcome students and collaborators curious about brain–computer interfaces and
                    affective computing. Say hello.
                  </p>
                </div>
                <a
                  href={`mailto:${site.email}`}
                  className="group flex shrink-0 items-center gap-6 border-l-[5px] border-[#ff5a2c] bg-white py-4 pl-6 pr-6 text-[#15171c] transition-colors hover:bg-[#15171c] hover:text-white"
                >
                  <Mail className="h-5 w-5" aria-hidden />
                  <span className="bx-heavy text-base uppercase">Get in touch</span>
                  <ArrowRight className="h-5 w-5" aria-hidden />
                </a>
              </div>
            </section>
          </Reveal>
        ) : null}
      </div>
    </div>
  );
}
