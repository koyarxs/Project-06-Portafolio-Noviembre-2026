import { notFound, redirect } from 'next/navigation';
import { featuredProjects } from '../../../../components/public-work';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return featuredProjects.map(({ slug }) => ({ slug }));
}

async function getFeaturedProject(params: Props['params']) {
  const { slug } = await params;
  const project = featuredProjects.find(item => item.slug === slug);
  if (!project) notFound();
  return project;
}

export default async function Page({ params }: Props) {
  const project = await getFeaturedProject(params);
  redirect(project.private && project.site ? project.site : project.href);
}
