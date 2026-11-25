import type { FeaturedSlug } from './featured-project-stories';

export const projectOrigins = [
  { id: 'personal', label: 'Personal' },
  { id: 'client', label: 'Cliente' },
  { id: 'academic', label: 'Académico' },
  { id: 'collaborative', label: 'Colaborativo' },
] as const;

export type ProjectOrigin = typeof projectOrigins[number]['id'];
export const projectOriginBySlug: Record<FeaturedSlug, ProjectOrigin> = {
  pawly: 'personal', zenvik: 'personal', fraudshield: 'academic', 'falta-uno': 'collaborative',
  flymaster: 'client', 'portafolio-profesional': 'personal',
};
export const projectOriginLabels = Object.fromEntries(projectOrigins.map(({ id, label }) => [id, label])) as Record<ProjectOrigin, string>;
