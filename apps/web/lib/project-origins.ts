import type { FeaturedSlug } from './featured-project-stories';

export const projectOrigins = [
  { id: 'personal', label: 'Personal', color: 'violet', icon: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 8 0 0 1 16 0' },
  { id: 'client', label: 'Cliente', color: 'teal', icon: 'M3 8h18v12H3zM8 8V4h8v4M3 12h18m-11 0v2h4v-2' },
  { id: 'academic', label: 'Académico', color: 'blue', icon: 'm2 9 10-5 10 5-10 5-10-5Zm4 2v5c4 3 8 3 12 0v-5' },
  { id: 'collaborative', label: 'Colaborativo', color: 'amber', icon: 'M8 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM2 20v-3a6 6 0 0 1 12 0v3m2-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 5v1' },
] as const;

export type ProjectOrigin = typeof projectOrigins[number]['id'];
export const projectOriginBySlug: Record<FeaturedSlug, ProjectOrigin> = {
  pawly: 'personal', zenvik: 'personal', fraudshield: 'academic', 'falta-uno': 'collaborative',
  flymaster: 'client', 'portafolio-profesional': 'personal',
};
export const projectOriginLabels = Object.fromEntries(projectOrigins.map(({ id, label }) => [id, label])) as Record<ProjectOrigin, string>;
