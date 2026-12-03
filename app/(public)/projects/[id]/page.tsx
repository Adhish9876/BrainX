import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectDetail from '@/components/public/ProjectDetail';
import { getContent } from '@/lib/content';

export const dynamic = 'force-static';
export const dynamicParams = false;

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return getContent().projects.map((project) => ({ id: project.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const project = getContent().projects.find((p) => p.id === id);
  if (!project) return { title: 'Project' };
  return { title: project.title, description: project.description.replace(/\s+/g, ' ').slice(0, 160) };
}

export default async function ProjectPage({ params }: Props) {
  const { id } = await params;
  const { projects, team } = getContent();
  const index = projects.findIndex((p) => p.id === id);
  if (index < 0) notFound();

  const project = projects[index];
  const sameKind = (p: (typeof projects)[number]) =>
    (p.category === 'students' || p.category === 'student') === (project.category === 'students' || project.category === 'student');
  const prev = index > 0 ? projects[index - 1] : null;
  const next = index < projects.length - 1 ? projects[index + 1] : null;
  const rest = projects.filter((p) => p.id !== id && p.id !== prev?.id && p.id !== next?.id);
  // Projects of the same kind first, then the rest
  const others = [...rest.filter(sameKind), ...rest.filter((p) => !sameKind(p))];

  return (
    <ProjectDetail
      project={project}
      others={others}
      prev={prev}
      next={next}
      team={team.map((m) => ({ name: m.name, image: m.image }))}
    />
  );
}
