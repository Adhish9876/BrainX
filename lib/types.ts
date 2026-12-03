export type Publication = { id: string; title: string; authors: string; year: number; venue: string; tags: string[]; link: string; image?: string };
export type Member = { id: string; name: string; role: string; position: string; tagline?: string; description: string; image: string; link: string; tags: string[] };
export type Research = { id: string; title: string; description: string; tags: string[]; image?: string };
export type ProjectCategory = 'inhouse' | 'students';
export type Project = Research & { image: string; images?: string[]; members?: string[]; link: string; category?: 'inhouse' | 'students' | 'student'; period?: string; electrode?: string };
/** The fixed kinds of news; each decides the drawn cover a news item gets on the site. */
export const NEWS_TYPES = ['journal', 'conference', 'grant', 'award', 'event', 'update'] as const;
export type NewsType = (typeof NEWS_TYPES)[number];
export const NEWS_TYPE_LABELS: Record<NewsType, string> = {
  journal: 'Journal article',
  conference: 'Conference paper',
  grant: 'Grant',
  award: 'Award',
  event: 'Event / Talk',
  update: 'Update',
};
export type News = { id: string; title: string; date: string; description: string; tags: string[]; link: string; image?: string; type?: NewsType | '' };
export type Event = News & { image: string; time: string; venue: string; showOnHome?: boolean };
export type PictureGroup = { id: string; name: string; date: string; description: string; thumbnail: string; images: string[]; tags?: string[]; showOnHome?: boolean };
export type Partner = { name: string; logo: string; product: string; productName: string; description: string; link: string };
export type Site = { name: string; institution: string; tagline: string; about: string; focus: string; email: string; phone: string; address: string; logo: string; grantAmount?: number; partners?: Partner[]; publicationYearImages?: Record<string, string> };
export type Content = { site: Site; publications: Publication[]; team: Member[]; research: Research[]; projects: Project[]; news: News[]; events: Event[]; pictures: PictureGroup[] };
export type Collection = Exclude<keyof Content, 'site'>;
