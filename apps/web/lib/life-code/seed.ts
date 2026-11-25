import { blankEntry, type Entry } from './content';

const opened = '2026-11-24T12:00:00.000Z';

export const initialEntries: readonly Entry[] = [
  {
    ...blankEntry(), id: '9d3eb341-d523-4b86-b551-55cae0b4ac38', revision: 1, slug: 'bienvenidos-a-life-and-code',
    title: 'Un espacio para lo que aprendo y lo que disfruto',
    summary: 'Abro este diario para compartir avances, ideas y las historias que me acompañan fuera del código.',
    body: 'Soy Yerko Barrera Pantoja. Creé YB Veltrix Solutions para empezar a construir por mi cuenta. En el portafolio comparto qué hago y cómo llegué hasta aquí. En este espacio quiero escribir sobre lo que voy aprendiendo en el camino.\n\nQuiero dejar por escrito decisiones de mis proyectos, ideas que todavía estoy probando y lo que cambiaría si volviera a empezar. También me interesa hablar de anime, videojuegos y esas historias a las que uno vuelve por algún motivo.\n\nVoy a ir llenando este diario con tiempo. La idea es que cada entrada tenga algo que me interese contar y que valga la pena leer.',
    tags: ['Life & Code'], visibility: 'public', publishAt: opened, updatedAt: opened,
  },
  ...([
    ['89fe45a3-d20a-42d7-9b23-8c8620001701', 'one-piece', 'One Piece'],
    ['89fe45a3-d20a-42d7-9b23-8c8620001702', 'dragon-ball-z', 'Dragon Ball Z'],
    ['89fe45a3-d20a-42d7-9b23-8c8620001703', 'kimetsu-no-yaiba', 'Kimetsu no Yaiba'],
    ['89fe45a3-d20a-42d7-9b23-8c8620001704', 'monster', 'Monster'],
  ] as const).map(([id, slug, title]): Entry => ({
    ...blankEntry('anime'), id, slug, title, summary: 'Incluido en mi biblioteca personal de anime.',
    tags: ['Anime'], visibility: 'public', publishAt: opened, updatedAt: opened, revision: 1,
  })),
  {
    ...blankEntry('desarrollo'), id: '2aec6826-33f5-4987-8ec8-b37106d84346', revision: 1,
    slug: 'construyendo-life-and-code', title: 'Construyendo Life & Code',
    summary: 'Estoy incorporando un espacio personal al portafolio para reunir lo que aprendo, lo que construyo y lo que disfruto en mi tiempo libre.',
    body: 'Para esta primera versión decidí darle al diario su propia navegación. Quería que al entrar se sintiera como otro espacio, con un recorrido distinto al de mis proyectos y mi trayectoria.\n\nEl diario se ejecuta en el mismo Worker que el portafolio. Guardé las publicaciones y sus interacciones en una base D1 propia para que los cambios del diario no dependan de la base de la agenda. Puedo escribir un borrador, revisarlo y decidir cuándo hacerlo público.',
    tags: ['Next.js', 'Cloudflare'], current: true, visibility: 'public', publishAt: opened, updatedAt: opened,
  },
  {
    ...blankEntry('aprendizaje'), id: 'f0fff392-6213-4f05-90e5-804cb8416bac', revision: 1,
    slug: 'ingles-americano', title: 'Inglés americano',
    summary: 'Mantengo un nivel intermedio B1 en inglés hablado y escrito, y nivel 20 en Duolingo.',
    body: 'Quiero seguir mejorando mi inglés para leer documentación con más soltura y poder conversar sobre mis proyectos con personas de otros países.',
    tags: ['Inglés', 'Duolingo'], status: 'En curso', current: true, visibility: 'public', publishAt: opened, updatedAt: opened,
  },
];
