# Life & Code

Life & Code vive en `/life-and-code` dentro del mismo Worker, con navegación y pie propios. La entrada al diario está en el menú del portafolio. El panel de autor vive en `/life-and-code/panel`.

El diario muestra un aviso de mantenimiento por defecto. Durante la pausa sus rutas internas regresan al aviso, su API queda temporalmente cerrada y sus páginas salen del sitemap. Para reabrirlo, configura `LIFE_CODE_MAINTENANCE=0` en compilación y ejecución y publica una nueva versión. Las publicaciones y configuraciones se conservan.

## Contenido y publicación

- La portada reúne la última entrada del diario, las publicaciones recientes, la selección «Actualmente», la actividad sincronizada y las últimas fotos disponibles.
- El diario y el dev log admiten entradas breves, artículos, etiquetas, búsqueda, categorías y filtros por mes. El editor admite encabezados, listas, negrita, citas, enlaces HTTPS y bloques de código con resaltado.
- Las bibliotecas de anime, manga, cine y videojuegos tienen estados, favoritos, fichas, reseñas y datos de seguimiento. Anime y gaming admiten un ranking manual. Anime y cine admiten un filtro de próximas fechas. Las reseñas pueden incluir un bloque plegado de spoilers.
- En Música se pueden agregar artistas, canciones, álbumes y playlists como entradas, con enlaces al servicio autorizado. En Aprendizaje se pueden llevar objetivos por fecha, estado y porcentaje. Galería admite álbumes, pies de foto y un visor con teclado.
- Usa **Mostrar en Actualmente** para destacar un proyecto, objetivo, anime, serie o juego. Las cuatro fichas iniciales de anime solo incluyen títulos confirmados. Puedes completar sus metadatos cuando elijas qué publicar.
- **Borrador** y **Privada** se ven en el panel. **Pública** con una fecha futura se publica cuando llega el momento. **Retirar** quita la entrada, las interacciones y las fotos vinculadas de la vista pública. Los cambios de publicación afectan también al sitemap y a la URL de cada foto.

## Producción

El cambio usa la configuración de [Cloudflare Workers](cloudflare.md) del portafolio. Wrangler aprovisiona `LIFE_CODE_DB` junto al Worker existente. Las tablas del blog se inicializan al acceder por primera vez. Las tablas de agenda, contadores del portafolio y el backend NestJS se gestionan por separado. [Aprovisionamiento de recursos en Cloudflare](https://developers.cloudflare.com/changelog/post/2025-10-24-automatic-resource-provisioning/)

En **Workers & Pages → veltrix → Settings → Variables and Secrets**, crea `LIFE_CODE_ADMIN_TOKEN` como secreto, con un valor aleatorio de al menos 48 caracteres. Guarda el valor en un gestor de contraseñas. Es la clave de acceso al panel. El blog público puede servirse sin ese secreto. La clave habilita también las interacciones y se usa para derivar firmas distintas para la sesión privada y las cookies de lector. Puedes separar la rotación configurando `LIFE_CODE_VISITOR_SECRET`, también de al menos 48 caracteres.

Desde el panel puedes ocultar módulos, crear y editar entradas, moderar comentarios y reportes, revisar contadores y habilitar fuentes. Los comentarios visitantes llegan a moderación, las respuestas quedan ligadas a su entrada y las lecturas y reacciones se deduplican por navegador. El servidor valida origen, sesión, tamaño y tipo del cuerpo, y aplica límites persistentes en D1.

Las fotos se convierten a WebP en el navegador y el servidor solo acepta una imagen de hasta 900 KB y 1800 píxeles por lado sin bloques de metadatos. Carga archivos propios o autorizados e indica el crédito cuando corresponda. El archivo original permanece en tu dispositivo. El texto se renderiza como elementos de React y se rechazan los enlaces que no usan HTTPS. La edición controla versiones para evitar que una sesión sobrescriba cambios de otra.

## Fuentes externas

Las fuentes se habilitan desde **Configuración** y se actualizan con **Sincronizar**. El diario lee una copia reciente de los datos seleccionados. La sincronización se realiza desde el servidor y funciona por fuente. El contenido manual sigue disponible de forma independiente.

| Fuente | Condiciones para usarla |
| --- | --- |
| GitHub | Escribe hasta cuatro nombres de repositorios públicos de `koyarxs`. El servidor verifica propietario y visibilidad. Muestra commits de la rama principal para los repositorios seleccionados en los últimos 30 días. El resultado marca los repositorios cuya consulta alcanza el tope de 100. [GitHub REST](https://docs.github.com/en/rest/commits/commits#list-commits) |
| WakaTime | Guarda un token OAuth personal de solo lectura en `LIFE_CODE_WAKATIME_TOKEN`. Selecciona hasta cuatro proyectos cuyo total de tiempo y lenguajes quieras compartir. Se muestran sus totales agregados. [WakaTime Summaries](https://wakatime.com/developers/#summaries) |
| Spotify | Configura `LIFE_CODE_SPOTIFY_CLIENT_ID`, `LIFE_CODE_SPOTIFY_CLIENT_SECRET` y `LIFE_CODE_SPOTIFY_REFRESH_TOKEN` de una app autorizada para `user-read-recently-played`. Muestra títulos y enlaces de canciones recientes, sin horarios ni reproducción integrada. [Spotify Web API](https://developer.spotify.com/documentation/web-api/reference/get-recently-played) |

Las métricas sincronizadas se muestran por hasta 48 horas desde la última actualización, y la música reciente por hasta 24 horas. Se retira el resumen al desactivar su fuente o cambiar la selección de proyectos.

AniList se evaluó para anime y manga y requiere verificar si el diario de seguimiento encaja con sus condiciones. Jikan cerró el servicio público. TMDB exige atribución y condiciones distintas según el uso. Steam e IGDB requieren credenciales y revisar visibilidad o condiciones de uso. Los módulos correspondientes están disponibles con gestión manual. [AniList](https://docs.anilist.co/guide/terms-of-use) · [Jikan](https://github.com/jikan-me/jikan-rest/issues/613) · [TMDB](https://developer.themoviedb.org/docs/faq) · [Steam](https://partner.steamgames.com/doc/webapi/IPlayerService) · [IGDB](https://api-docs.igdb.com/)

## Verificación local

```sh
npm run lint
npm run typecheck
npm run web:test
npm run cf:build --workspace @portfolio/web
npm run cf:check --workspace @portfolio/web
npm run web:test:e2e
```

Para comprobar escrituras reales en D1, usa `wrangler dev` con un directorio de persistencia aislado y un archivo local de secretos de prueba, fuera de Git. Configura en él `LIFE_CODE_ADMIN_TOKEN` y `LIFE_CODE_MAINTENANCE=0`. En otra terminal, con el mismo valor en `LIFE_CODE_TEST_TOKEN`, ejecuta `node apps/web/test/life-code-worker.mjs http://127.0.0.1:8797`. Esta prueba solo acepta un servidor de loopback.

Con `LIFE_CODE_TEST_GITHUB=1` la prueba también consulta el repositorio público del portafolio y comprueba la sincronización en el runtime de Workers. Esta comprobación requiere acceso a Internet.
