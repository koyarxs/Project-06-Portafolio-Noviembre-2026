export const blogPath = '/life-and-code';
export const blogTitle = 'Life & Code';
export const blogDescription = 'Mi diario personal sobre desarrollo, aprendizaje y las cosas que disfruto fuera del código.';

export const modules = {
  diario: { label: 'Diario', description: 'Apuntes, reflexiones y momentos que vale la pena guardar.', category: 'Personal' },
  desarrollo: { label: 'Dev log', description: 'Decisiones de arquitectura, experimentos y avances de mis proyectos.', category: 'Desarrollo' },
  anime: { label: 'Anime y manga', description: 'Mi biblioteca de historias japonesas y las ideas que me dejan.', category: 'Anime y manga' },
  cine: { label: 'Cine y series', description: 'Lo que veo, lo que quiero ver y lo que recomendaría.', category: 'Cine y series' },
  gaming: { label: 'Gaming', description: 'Una bitácora de los juegos que descubro y vuelvo a jugar.', category: 'Gaming' },
  musica: { label: 'Música', description: 'Discos, playlists y bandas sonoras para volver a escuchar.', category: 'Música' },
  aprendizaje: { label: 'Aprendizaje', description: 'Objetivos, lecturas y avances que quiero documentar.', category: 'Aprendizaje' },
  galeria: { label: 'Galería', description: 'Fotografías propias y recuerdos que elijo compartir.', category: 'Fotografía' },
} as const;
export type Module = keyof typeof modules;
export const moduleKeys = Object.keys(modules) as Module[];
export const isModule = (value: string): value is Module => Object.hasOwn(modules, value);

const tracking = ['Viendo actualmente', 'Completado', 'Pendiente', 'En pausa', 'Abandonado', 'Volviendo a ver'] as const;
export const states: Partial<Record<Module, readonly string[]>> = {
  anime: [...tracking, 'Leyendo actualmente', 'Volviendo a leer'],
  cine: tracking,
  gaming: ['Jugando actualmente', 'Completado', 'Pendiente', 'En pausa', 'Abandonado', 'Volviendo a jugar'],
  aprendizaje: ['Pendiente', 'En curso', 'Completado', 'En pausa'],
};

const specifications = {
  original: { label: 'Título original', type: 'text' },
  release: { label: 'Año de estreno', type: 'number', max: 2200 },
  genre: { label: 'Géneros', type: 'text' },
  studio: { label: 'Estudio', type: 'text' },
  seasons: { label: 'Temporadas', type: 'number', max: 9999 },
  episodes: { label: 'Episodios o capítulos totales', type: 'number', max: 99999 },
  watched: { label: 'Episodio o capítulo actual', type: 'number', max: 99999 },
  rating: { label: 'Valoración sobre 10', type: 'number', max: 10 },
  ranking: { label: 'Puesto en el ranking', type: 'number', max: 9999 },
  characters: { label: 'Personajes favoritos', type: 'text' },
  arcs: { label: 'Arcos favoritos', type: 'text' },
  themes: { label: 'Openings y endings favoritos', type: 'text' },
  platform: { label: 'Plataforma', type: 'text' },
  hours: { label: 'Horas de juego', type: 'number', max: 99999 },
  achievements: { label: 'Logros', type: 'text' },
  artist: { label: 'Artista', type: 'text' },
  album: { label: 'Álbum', type: 'text' },
  project: { label: 'Proyecto público', type: 'text' },
  started: { label: 'Fecha de inicio', type: 'date' },
  finished: { label: 'Fecha de finalización', type: 'date' },
  next: { label: 'Próximo episodio o estreno', type: 'date' },
  progress: { label: 'Progreso (%)', type: 'number', max: 100 },
  collection: { label: 'Álbum de fotografías', type: 'text' },
  credit: { label: 'Crédito de las imágenes', type: 'text' },
} as const;
export type Detail = keyof typeof specifications;
export const detailSpec: Record<Detail, { label: string; type: 'text' | 'number' | 'date'; max?: number }> = specifications;
export const detailFields: Record<Module, readonly Detail[]> = {
  diario: ['credit'],
  desarrollo: ['project', 'started', 'finished', 'credit'],
  anime: ['original', 'release', 'genre', 'studio', 'seasons', 'episodes', 'watched', 'rating', 'ranking', 'characters', 'arcs', 'themes', 'started', 'finished', 'next', 'credit'],
  cine: ['original', 'release', 'genre', 'seasons', 'episodes', 'watched', 'rating', 'characters', 'started', 'finished', 'next', 'credit'],
  gaming: ['platform', 'genre', 'hours', 'achievements', 'rating', 'ranking', 'started', 'finished', 'credit'],
  musica: ['artist', 'album', 'genre', 'credit'],
  aprendizaje: ['started', 'finished', 'progress', 'credit'],
  galeria: ['collection', 'credit'],
};

export type EntryInput = {
  kind: Module; slug: string; title: string; summary: string; body: string; spoiler: string;
  category: string; tags: string[]; status: string; favorite: boolean; current: boolean;
  visibility: 'draft' | 'public' | 'private'; publishAt: string; details: Partial<Record<Detail, string>>;
  link: string; photos: string[];
};
export type Entry = EntryInput & { id: string; revision: number; updatedAt: string };
export type Discussion = {
  views: number; likes: number; liked: boolean; comments: { id: string; parent: string | null; name: string; text: string; date: string; owner: boolean }[];
};
export type Snapshot = {
  provider: 'github' | 'wakatime' | 'spotify';
  syncedAt: string;
  days?: { date: string; value: number }[];
  languages?: { name: string; seconds: number }[];
  projects?: { name: string; url: string; commits: number; capped: boolean }[];
  tracks?: { title: string; artist: string; url: string }[];
};

export const entryUrl = (entry: Pick<Entry, 'kind' | 'slug'>) => `${blogPath}/${entry.kind}/${entry.slug}`;
export const photoUrl = (id: string) => `/api/life-code/media/${id}`;
export const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const shortDate = (day: string) => new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(day));
export const slugify = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 72).replace(/-$/, '');

export function blankEntry(kind: Module = 'diario'): EntryInput {
  return { kind, slug: '', title: '', summary: '', body: '', spoiler: '', category: modules[kind].category, tags: [],
    status: '', favorite: false, current: false, visibility: 'draft', publishAt: '', details: {}, link: '', photos: [] };
}

export function httpsLink(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname.includes('.') ? url.href : '';
  } catch { return ''; }
}

export function entryInput(raw: unknown): EntryInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  const { kind, slug, title, summary, body, spoiler, category, tags, status,
    favorite, current, visibility, publishAt, details, link, photos } = data;
  if (typeof kind !== 'string' || !isModule(kind) || typeof slug !== 'string' || slug.length > 72 || !slugPattern.test(slug) ||
    typeof title !== 'string' || !title.trim() || title.length > 120 ||
    typeof summary !== 'string' || summary.length > 280 ||
    typeof body !== 'string' || body.length > 30000 ||
    typeof spoiler !== 'string' || spoiler.length > 12000 ||
    typeof category !== 'string' || !category.trim() || category.length > 45 ||
    !Array.isArray(tags) || tags.length > 10 || tags.some(tag => typeof tag !== 'string' || !tag.trim() || tag.length > 32) ||
    typeof status !== 'string' || (status && !states[kind]?.includes(status)) ||
    typeof favorite !== 'boolean' || typeof current !== 'boolean' ||
    (visibility !== 'draft' && visibility !== 'public' && visibility !== 'private') ||
    typeof publishAt !== 'string' || (publishAt && !isoTime(publishAt)) ||
    !details || typeof details !== 'object' || Array.isArray(details) ||
    typeof link !== 'string' || link.length > 500 || (link && !httpsLink(link)) ||
    !Array.isArray(photos) || photos.length > 12 || photos.some(id => typeof id !== 'string' || !idPattern.test(id))) return null;
  const cleanDetails: EntryInput['details'] = {};
  for (const [key, value] of Object.entries(details)) {
    const detail = key as Detail;
    if (!detailFields[kind].includes(detail) || typeof value !== 'string' || value.length > 240) return null;
    if (!value.trim()) continue;
    const spec = detailSpec[detail];
    if ((spec.type === 'number' && (!/^\d{1,5}$/.test(value) || Number(value) > (spec.max ?? 99999))) ||
      (spec.type === 'date' && !isoDay(value))) return null;
    cleanDetails[detail] = value.trim();
  }
  if (cleanDetails.watched && cleanDetails.episodes && Number(cleanDetails.watched) > Number(cleanDetails.episodes)) return null;
  if (cleanDetails.started && cleanDetails.finished && cleanDetails.started > cleanDetails.finished) return null;
  return { kind, slug, title: title.trim(), summary: summary.trim(), body: body.trim(), spoiler: spoiler.trim(),
    category: category.trim(), tags: [...new Set(tags.map(tag => tag.trim()))], status, favorite, current,
    visibility, publishAt, details: cleanDetails, link: link ? httpsLink(link) : '', photos: [...new Set(photos)] };
}

function isoTime(value: string) {
  const parsed = new Date(value);
  return value.length === 24 && Number.isFinite(parsed.getTime()) && parsed.toISOString() === value;
}
function isoDay(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && isoTime(`${value}T00:00:00.000Z`);
}

export const isPublic = (entry: Entry, now: string) => entry.visibility === 'public' && entry.publishAt <= now;
export const progressOf = (entry: Entry) => entry.details.progress ? Number(entry.details.progress) :
  entry.details.watched && Number(entry.details.episodes) > 0
    ? Math.floor(Number(entry.details.watched) * 100 / Number(entry.details.episodes)) : null;
