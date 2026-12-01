# Portafolio en Cloudflare Workers

El workspace `apps/web` se empaqueta con OpenNext 1.20.17 y Wrangler 4.165.0. El rango de OpenNext incluye Next.js 16.4.6 y Wrangler 4.165.0. El adaptador conserva App Router, componentes de servidor, rutas API, metadatos y páginas prerenderizadas. Node.js 24 ejecuta la compilación. En producción, el frontend usa el runtime de Workers con `nodejs_compat`. [Compatibilidad oficial de OpenNext](https://opennext.js.org/cloudflare)

## Infraestructura

| Componente | Destino | Requisitos |
| --- | --- | --- |
| Inicio, servicios, trayectoria, fichas destacadas, imágenes y fuentes | Worker y Workers Static Assets | El caché de páginas prerenderizadas forma parte del build. Las imágenes del Worker se sirven como archivos originales. |
| Catálogo conectado, laboratorios, sitemap y proxies de interacción | Worker | URL HTTPS de la API. Los proxies de la comunidad requieren firma compartida. |
| NestJS, Prisma, PostgreSQL y procesamiento de archivos con sharp | Servicio Node.js independiente y PostgreSQL | Node.js 24, API accesible por HTTPS, base persistente con TLS y volumen persistente para adjuntos si se habilitan. Docker Compose ofrece PostgreSQL solo en localhost para desarrollo. |

Workers Free tiene 100.000 solicitudes diarias y 10 ms de CPU por solicitud. Esta configuración usa el almacenamiento de recursos estáticos de Workers; prescinde de R2 y Cloudflare Images. Mide el arranque y la CPU de las rutas SSR en el primer despliegue autorizado. El plan de Workers cubre el frontend. Para la API y PostgreSQL revisa las cuotas, el costo de un servicio Node siempre activo, el almacenamiento y los respaldos. El disco persistente de adjuntos y la salida de datos pueden tener costo. Un servicio que entra en reposo puede superar los tiempos de espera del proxy. [Límites de Workers](https://developers.cloudflare.com/workers/platform/limits/)

## Compilación y pruebas locales

Desde la raíz del repositorio, con Node.js 24:

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run db:generate
npm run typecheck
npm run lint
npm run web:test
npm run test:unit
npm run api:build
npm run cf:build --workspace @portfolio/web
npm run cf:check --workspace @portfolio/web
npm run cf:preview --workspace @portfolio/web
```

`cf:check` prepara la caché estática local y usa el modo `--dry-run` de Wrangler. La vista previa sirve el Worker local y se abre en la dirección que muestra Wrangler. Usa `apps/web/.dev.vars` para valores de ejecución de prueba del Worker y `apps/web/.env.local` para `next dev`. `cf:build` vacía el módulo que OpenNext genera con datos de los archivos dotenv del monorepo y del workspace. `cf:check` y `cf:deploy` comprueban ese módulo antes de continuar. Usa los scripts del workspace al preparar el artefacto. Las pruebas HTTP existentes arrancan `next start` con una API de fixtures y se ejecutan con `npm run web:test:e2e` después de compilar. Para integración real contra una base aislada en Windows con PostgreSQL 18 instalado, ejecuta `npm run community:test:isolated` y luego `node scripts/community-test-db.mjs --stop`. [Variables locales y de producción en OpenNext](https://opennext.js.org/cloudflare/howtos/env-vars)

## Workers Builds con GitHub

En **Workers & Pages → veltrix → Settings → Builds**, revisa la conexión existente con `koyarxs/Project-06-Portafolio-Noviembre-2026`.

| Campo | Valor |
| --- | --- |
| Tipo de proyecto | **Worker** |
| Nombre | `veltrix` |
| Rama de producción | `main` |
| Root directory | `/` |
| Build command | `npm run cf:build --workspace @portfolio/web` |
| Deploy command | `npm run cf:deploy --workspace @portfolio/web` |
| Preview builds | Desactivadas inicialmente. Si se habilitan, usa un backend y secretos separados de producción. |
| Build variables | `NODE_VERSION=24.22.0` y `SITE_URL` con el origen HTTPS asignado al Worker o el dominio final |
| Instalación | Automática desde la raíz, con las dependencias de desarrollo. Elimina `SKIP_DEPENDENCY_INSTALL` si estaba configurada para el flujo anterior. |
| API token del build | Token de Workers Builds con acceso de edición a D1 si debe aprovisionar `BOOKING_DB` y `ENGAGEMENT_DB`. |

El nombre del panel debe coincidir con `apps/web/wrangler.jsonc`. npm ejecuta cada script dentro del workspace web, donde OpenNext y Wrangler encuentran esa configuración. `cf:build` genera el artefacto y `cf:deploy` publica ese mismo artefacto después de validar el origen canónico. Los cambios enviados a `main` activan Workers Builds. Revisa **Deployments → View Build History**, selecciona el build del commit nuevo y usa **Retry build** si hace falta. [Configuración de Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Historial y reintentos](https://developers.cloudflare.com/workers/ci-cd/builds/troubleshoot/)

Si el primer despliegue falla al crear las bases D1, revisa los permisos del token seleccionado en **Settings → Builds → API token**. El token automático documentado por Cloudflare no incluye edición de D1. Agrega **Account → D1 → Edit** en la cuenta del Worker y reintenta el build. [Aprovisionamiento automático de D1](https://developers.cloudflare.com/changelog/post/2025-10-24-automatic-resource-provisioning/)

Si el dashboard exige encontrar Wrangler en el directorio raíz configurado antes de invocar los scripts, selecciona `apps/web` en ese mismo Worker, fija `SKIP_DEPENDENCY_INSTALL=1`, usa `npm ci --prefix ../.. --include=dev && npm run cf:build` para compilar y `npm run cf:deploy` para desplegar. El lockfile se sigue leyendo desde la raíz del repositorio. [Monorepos en Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/)

## Variables y secretos de producción

Configura los valores de ejecución en **Settings → Variables and Secrets** del Worker. `keep_vars` conserva las variables del panel durante el despliegue.

El frontend no exige variables `NEXT_PUBLIC_*`. `SITE_URL` es un origen público y configura los metadatos canónicos. La URL del backend se configura del lado del servidor. Las claves de firma y administración se guardan como secretos de ejecución.

| Nombre | Dónde y valor |
| --- | --- |
| `SITE_URL` | Origen canónico `https://veltrix.bpyerko.workers.dev`. En ejecución lo declara `apps/web/wrangler.jsonc`. En Workers Builds, conserva el mismo valor como variable de compilación para metadatos, robots y sitemap. |
| `PORTFOLIO_API_URL` | Variable de ejecución del Worker. Base HTTPS pública de NestJS, con sufijo `/api/v1`. |
| `TAWK_DIRECT_CHAT_URL` | Opcional. Variable de build y ejecución si se habilita el enlace de atención humana. |
| `IMAGE_HOSTS`, `VERIFIED_DEMO_URLS`, `VERIFIED_DEPLOYMENT_URLS` | Opcionales. Hosts de medios en el build y listas de URLs aprobadas en ejecución. |
| `COMMUNITY_SIGNING_SECRET` | Secreto de ejecución del Worker y de NestJS. Genera al menos 48 caracteres aleatorios y usa el mismo valor en ambos servicios. |
| `COMMUNITY_ADMIN_TOKEN` | Secreto de ejecución opcional del Worker y de NestJS. Usa el mismo valor aleatorio, distinto de la clave de firma, con al menos 48 caracteres. Sin valor, la administración permanece deshabilitada. |
| `DATABASE_URL` | Secreto exclusivo de NestJS y del proceso de migración. Usa la configuración TLS del proveedor y un usuario de base de datos con los permisos requeridos. |
| `NODE_ENV`, `API_HOST`, `API_PORT`, `CORS_ORIGINS`, `COMMUNITY_UPLOAD_DIR` | Configuración de NestJS. Usa `production`, la interfaz y puerto asignados por el proveedor, el origen HTTPS exacto del frontend y, si se usan adjuntos, una ruta absoluta sobre almacenamiento persistente. |

El servicio Node puede instalarse con `npm ci --include=dev`, generar Prisma con `npm run db:generate`, compilar con `npm run api:build` e iniciar con `npm run api:start`, desde la raíz. Aplica `npm run db:deploy` como un paso separado y autorizado sobre la base de destino tras verificar respaldos y conexión. Las migraciones no se ejecutan durante el build del Worker. Conserva los secretos en los paneles de cada servicio, fuera de Git y de variables `NEXT_PUBLIC_*`.

## Preparar el servicio de API

Para un alojamiento que reciba contenedores, usa la raíz como contexto y `apps/api/Dockerfile` como Dockerfile. El objetivo predeterminado instala con `npm ci --omit=dev` y ejecuta la API como usuario `node`. La imagen separada `migrations` contiene la CLI de Prisma. Ambas se construyen sin acceso a la base de destino. La imagen de API arranca en `0.0.0.0` y usa `API_PORT`, luego `PORT` del proveedor o `3001`. El estado de disponibilidad consulta PostgreSQL por `/api/v1/health/ready`.

```powershell
docker build -f apps/api/Dockerfile -t portfolio-api:production .
docker build -f apps/api/Dockerfile --target migrations -t portfolio-api:migrations .
```

Configura `DATABASE_URL` en el gestor de secretos del proveedor para la API y sus migraciones. La tarea de migración admite eventualmente una conexión directa separada que tenga permiso de DDL. Programa la tarea de migración como paso único antes de arrancar el servicio de una primera instalación. El runtime recibe también `CORS_ORIGINS` con el origen HTTPS del Worker y `COMMUNITY_SIGNING_SECRET` con la misma clave que el Worker. Si se habilitan adjuntos, monta almacenamiento persistente con permisos de escritura para el usuario del contenedor en `/var/lib/portfolio/uploads`. Publica la API detrás de HTTPS. [Prisma Migrate en producción](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production)

`cf:deploy` exige que `SITE_URL` sea un origen HTTPS y que coincida con el sitemap declarado por los metadatos del build. Así se bloquea la publicación accidental de un artefacto compilado con localhost o con un dominio anterior. Define la URL canónica en Workers Builds y en las variables de ejecución. Verifica primero la disponibilidad de NestJS y PostgreSQL, luego configura el Worker con la URL HTTPS de la API y la firma compartida.

## Diagnóstico y seguridad

### Contadores públicos de visitas y Me gusta

La barra del portafolio consulta `/api/engagement`. El Worker usa `ENGAGEMENT_DB`, una base Cloudflare D1 independiente que Wrangler aprovisiona durante el despliegue. La primera consulta crea las tablas. No se necesitan variables de entorno ni secretos adicionales para los contadores.

Confirma que `ENGAGEMENT_DB` aparezca en **Workers & Pages → veltrix → Bindings**. `GET /api/engagement` devuelve los totales sin registrar una visita. Abre el portafolio en un perfil de navegador limpio, recarga y comprueba que se registre una sola visita. Activa y quita el corazón para verificar el total compartido y la persistencia al recargar.

La cookie del sitio identifica al navegador de forma anónima. Los recuentos representan navegadores, con un voto activo por navegador. La base D1 comienza a contar a partir de la publicación. Los datos anteriores de NestJS y PostgreSQL permanecen en su origen.

### Agenda de reuniones en Conversemos

La ruta /contacto/agendar guarda las reservas en D1. Wrangler aprovisiona BOOKING_DB y la aplicación crea la tabla al abrir la agenda. El horario inicial es lunes a viernes de 10:00 a 17:00 en Santiago de Chile, en bloques de 30 minutos, con 24 horas de aviso y hasta 21 días de anticipación. Ajusta apps/web/app/contacto/agendar/schedule.ts si tus horas son distintas. D1 impide reservas duplicadas por hora. Al confirmar, se genera un comprobante PDF con el logotipo de Veltrix y los datos de la reunión. El mismo archivo se puede descargar y se adjunta al correo cuando Resend está configurado.

Para enviar los comprobantes por correo, configura RESEND_API_KEY como secreto y BOOKING_EMAIL_FROM como variable con un remitente verificado. Usa BOOKING_NOTIFY_EMAIL si se requiere que el titular reciba una copia. Sin correo configurado, la reserva sigue guardada y se puede descargar el comprobante. Verifica una reserva y la recepción del correo antes de abrir la agenda al público.

### Correo y Turnstile en el formulario de contacto

El formulario de `/contacto` envía las consultas a `bpyerko@gmail.com`. Configura `RESEND_API_KEY` como secreto y `CONTACT_EMAIL_FROM` con un remitente verificado en Resend. Si ya existe `BOOKING_EMAIL_FROM`, el formulario puede usar ese remitente. Cuando el visitante incluye su correo, se utiliza para responder a la consulta. Después de publicar, comprueba un envío y su llegada al buzón.

En **Turnstile → Add widget**, elige el modo **Managed** y autoriza `veltrix.bpyerko.workers.dev`. En **Workers & Pages → veltrix → Settings → Runtime variables and secrets**, guarda la clave pública como variable `TURNSTILE_SITE_KEY` y la clave privada como secreto `TURNSTILE_SECRET_KEY`. Conserva `SITE_URL` con el origen público del Worker. Cuando el par está configurado, el servidor verifica el token, el hostname y la acción `contact_draft` antes de enviar el correo. Las claves oficiales de prueba solo se activan con `TURNSTILE_TEST_MODE=1` en `next dev`, con `SITE_URL` local y sin claves reales.

### Vista previa de LinkedIn

- En la comprobación pública, la portada, `/robots.txt` y `/opengraph-image` respondieron 200 con GET y HEAD tanto con un agente de navegador como con `LinkedInBot`. El HTML llegó sin redirecciones, con metadatos sociales en el `<head>`. DNS devolvió registros A y AAAA y TLS se verificó por IPv4. La conexión directa IPv6 quedó sin verificar desde la red de prueba. Estos resultados no reproducen la solicitud desde la infraestructura de LinkedIn.
- Tras publicar, comprueba que la portada y `/images/veltrix-social-card.jpg` respondan 200 en el host canónico, también con el agente de LinkedIn. La imagen nueva es JPEG de 1200 × 630. En [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/), introduce `https://veltrix.bpyerko.workers.dev/`, selecciona **Inspect** y verifica el título, la descripción y la imagen antes de añadir el enlace a **Destacados**.
- Si Post Inspector sigue indicando un error de conexión, abre **Workers & Pages → veltrix → Logs → Live** antes de repetir la inspección y anota la hora exacta. Correlaciona el host, el método y la ruta en el registro. Si existe un evento de bloqueo, identifica la acción y el ID de la regla en **Security Events** cuando el host y el plan permitan esa vista. Ajusta solo la regla confirmada para el tráfico público necesario y usa una señal verificada del rastreador. El encabezado User-Agent es falsificable. Si la solicitud no aparece en el Worker, revisa la ruta, Access y los eventos de borde disponibles con Cloudflare. Si el Worker devuelve 200 y LinkedIn sigue informando un fallo, conserva la hora y los identificadores disponibles para solicitar revisión a LinkedIn. [Registros en tiempo real de Workers](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

- `POST /api/visitors` y `GET /api/community` firman la identidad del navegador y consultan NestJS. Devuelven 503 ante firma ausente en producción, errores de transporte, respuestas upstream incompatibles o indisponibilidad de PostgreSQL. En la configuración local inicial, no había servicios escuchando en los puertos 3001 y 55432. Comprueba primero `/api/v1/health` y `/api/v1/health/ready` de la API. Si ambos funcionan, revisa la URL del Worker y confirma que las claves coincidan sin imprimirlas.
- NestJS aplica validación DTO, límites de cuerpo y de solicitudes, Helmet y CORS con orígenes explícitos. Las operaciones inspeccionadas de SQL usan Prisma y consultas etiquetadas parametrizadas. El BFF limita el tamaño del cuerpo, comprueba el origen para escrituras y firma cookies HttpOnly, Secure en HTTPS y SameSite. CORS permite el tráfico servidor a servidor sin cabecera `Origin`.
- El límite de intentos de administración es por proceso o instancia. Si habilitas el panel, protege `/admin/community` y `/api/community-admin` con una política de acceso en todos los hostnames que lo exponen. Verifica los límites de Nest detrás del proxy del proveedor y comprueba que el tráfico del Worker no consuma una sola cuota compartida por todos los visitantes.
- Antes de activar la integración, verifica el dominio canónico, la salud de PostgreSQL, las respuestas reales de visitas y comunidad, el almacenamiento de adjuntos si se usa y el acceso al panel si se habilita.

## Validación local

- Typecheck, ESLint, compilación de NestJS, 27 pruebas unitarias, 10 pruebas HTTP de Playwright y 32 pruebas de integración con PostgreSQL aislado aprobados.
- La compilación estándar y la de OpenNext usan Webpack. Turbopack falló en Windows al procesar el CSS de Newsreader; `next dev` sigue usando su configuración habitual.
- OpenNext y Wrangler ejecutaron el Worker local. Se verificaron 16 rutas, un 404, estados 503 sin conexión y respuestas 200 de visitas y comunidad con NestJS y PostgreSQL de prueba. Chrome cargó imágenes y fuentes en escritorio y móvil y reprodujo el video de FlyMaster. El servidor local devolvió el archivo completo para una solicitud de rango. Queda por verificar el comportamiento de rangos en Cloudflare.
- La instalación desde el lockfile, el build de OpenNext y la validación seca pasaron también desde una copia limpia sin archivos dotenv locales. Wrangler reportó aproximadamente 7,8 MiB sin comprimir y 234 archivos estáticos.
- Se probaron las imágenes Docker de migración y producción con PostgreSQL 18 aislado. Se aplicaron las cuatro migraciones y se verificaron disponibilidad, catálogo, CORS, el puerto del proveedor y que la API puede escribir adjuntos como usuario sin privilegios.
- La auditoría de npm con `--omit=dev` no reportó vulnerabilidades. Se fijó Effect 3.22.1 dentro de la rama mayor que usa Prisma 7. La auditoría completa conserva avisos moderados en la cadena de `glob` y `minimatch` de OpenNext, usada durante la compilación. La corrección automática propuesta por npm cambia OpenNext a una versión incompatible con la integración.
- El artefacto validado no contiene los valores locales de conexión PostgreSQL, firma ni administración comprobados. Quedan pendientes la publicación autorizada, la configuración de los servicios de producción y la validación de los límites de CPU con tráfico real.

## Archivos de esta preparación

| Área | Archivos |
| --- | --- |
| Compilación y despliegue | `apps/web/package.json`, `apps/web/next.config.ts`, `apps/web/open-next.config.ts`, `apps/web/wrangler.jsonc`, `apps/web/scripts/build-worker-next.mjs`, `apps/web/scripts/worker-env.mjs` |
| Dependencias y exclusiones | `package.json`, `package-lock.json`, `.gitignore`, `eslint.config.mjs` |
| Imágenes y cabeceras | `apps/web/components/public-work.tsx`, `apps/web/components/public-work.module.css`, `apps/web/public/_headers` |
| Documentación | `README.md`, `docs/cloudflare.md`, `apps/web/.env.example` |
| API para producción | `.dockerignore`, `apps/api/Dockerfile`, `apps/api/src/config/environment.ts`, `apps/api/test/unit.test.ts` |
