import { test, expect } from '@playwright/test';

// Pruebas HTTP sobre Next de producción. La revisión visual usa el navegador de Codex.
test.beforeEach(async ({ request }) => { await request.post('http://127.0.0.1:4011/_test/mode?mode=content'); });
test('renders every route with semantic landmarks and correct metadata', async ({ request }) => {
  for (const path of ['/', '/proyectos', '/sobre-mi', '/experiencia', '/laboratorios', '/contacto']) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain('lang="es"');
    expect(html).toContain('<main');
    expect(html).toContain('<h1');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('Saltar al contenido');
    expect(html).not.toContain('DATABASE_URL');
  }
});
test('renders real response content and project-case sections, hiding unverified links', async ({ request }) => {
  const response = await request.get('/proyectos/proyecto-prueba-alfa');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('Proyecto de prueba Alfa');
  expect(html).toContain('Problema de prueba.');
  expect(html).toContain('Arquitectura de prueba.');
  expect(html).toContain('Evidencias del trabajo');
  expect(html).not.toContain('href="https://example.invalid/demo-no-verificada');
  expect(html).not.toContain('href="https://example.invalid/no-verificado');
});
test('forwards only validated filters to the backend', async ({ request }) => {
  const matching = await request.get('/proyectos?status=IN_DEVELOPMENT&technology=typescript');
  expect(await matching.text()).toContain('Proyecto de prueba Alfa');
  const empty = await request.get('/proyectos?status=COMPLETED');
  expect(await empty.text()).toContain('Sin coincidencias por ahora.');
  await request.get('/proyectos?status=INVALID&technology=bad%20slug&page=-1');
  const calls = await (await request.get('http://127.0.0.1:4011/_test/calls')).json() as string[];
  expect(calls.filter(path => path.startsWith('/api/v1/projects')).at(-1)).toBe('/api/v1/projects?page=1&limit=8');
});
test('never reveals private projects and returns a 404 with noindex', async ({ request }) => {
  const response = await request.get('/proyectos/private-project');
  expect(response.status()).toBe(404);
  const html = await response.text();
  expect(html).toContain('noindex');
  expect(html).toContain('Este camino no lleva a un proyecto público.');
});
test('distinguishes empty content from an unavailable API', async ({ request }) => {
  await request.post('http://127.0.0.1:4011/_test/mode?mode=empty');
  const empty = await request.get('/proyectos');
  expect(await empty.text()).toContain('Un espacio para el trabajo que viene.');
  for (const mode of ['unavailable', 'rate-limit', 'malformed']) {
    await request.post(`http://127.0.0.1:4011/_test/mode?mode=${mode}`);
    const response = await request.get('/proyectos');
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain('Una pausa en la conexión');
  }
});
test('publishes only API-returned slugs in the sitemap and protects local indexing', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/proyectos/proyecto-prueba-alfa');
  expect(sitemap).not.toContain('private-project');
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Disallow: /');
});

test('keeps the authorized portfolio content visible when the API is offline', async ({ request }) => {
  await request.post('http://127.0.0.1:4011/_test/mode?mode=unavailable');
  const home = await request.get('/');
  const html = await home.text();
  expect(home.status()).toBe(200);
  for (const name of ['Yerko Barrera', 'Pawly', 'Zenvik', 'FraudShield', 'Falta Uno', 'FlyMaster']) expect(html).toContain(name);
  expect(html).toContain('Avatar ilustrado de Yerko Barrera con lentes');
  expect(html).toContain('aria-label="LinkedIn"');
  expect(html).toContain('aria-label="GitHub"');
  expect(html).toContain('https://www.instagram.com/k0yarxs/');
  expect(html).not.toContain('/images/yerko-hero-v2.png');
  expect(html).toContain('https://flymaster.cl');
  expect(html).toContain('github.com/koyarxs/Project-02-FlyMaster');
  expect(html).toContain('aria-label="GitHub · FlyMaster · privado"');
  const contact = await (await request.get('/contacto')).text();
  expect(contact).toContain('https://github.com/koyarxs');
  expect(contact).toContain('linkedin.com/in/yerko-andr');
});


test('keeps visits and likes visible after removing public comments', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('aria-label="Visitas y Me gusta"');
  expect(html).toContain('Visitas al portafolio');
  expect(html).toContain('Me gusta este portafolio');
  expect(html).not.toContain('id="comentarios"');
  expect(html).not.toContain('href="/#comentarios"');
});
test('rejects cross-origin writes, unauthenticated moderation and forged sessions', async ({ request }) => {
  for (const path of ['/api/community','/api/community/uploads','/api/visitors','/api/engagement','/api/community-admin/session']) {
    const response = await request.post(path,{ headers:{ Origin:'https://untrusted.example' },data:{ action:'like',liked:true,password:'incorrect' } });
    expect(response.status()).toBe(403);
  }
  expect((await request.patch('/api/engagement', {
    headers: { Origin: 'https://untrusted.example' }, data: { liked: true },
  })).status()).toBe(403);
  expect((await request.get('/api/community-admin')).status()).toBe(403);
  expect((await request.get('/api/community-admin',{ headers:{ Cookie:'yb-owner=forged' } })).status()).toBe(403);
  const admin = await (await request.get('/admin/community')).text();
  expect(admin).toContain('noindex');
  expect(admin).not.toContain('COMMUNITY_ADMIN_TOKEN=');
});


test('accepts the actual local origin even when Next normalizes its internal URL', async ({ request }) => {
  const response = await request.post('/api/visitors',{ headers:{ Origin:'http://127.0.0.1:3101' } });
  expect(response.status()).not.toBe(403);
});

test('serves Life & Code with independent chrome, filtered entries and canonical article metadata', async ({ request }) => {
  test.skip(process.env.LIFE_CODE_MAINTENANCE !== '0', 'Run with LIFE_CODE_MAINTENANCE=0 to test the reopened blog.');
  const home = await request.get('/');
  expect(await home.text()).toContain('href="/life-and-code"');
  const blog = await request.get('/life-and-code');
  expect(blog.status()).toBe(200);
  const html = await blog.text();
  expect(html).toContain('El diario de Yerko Barrera Pantoja');
  expect(html).toContain('aria-label="Life &amp; Code"');
  expect(html).not.toMatch(/<header class="site-header[ ">]/);
  const filtered = await request.get('/life-and-code/anime?q=kimetsu');
  const catalogue = await filtered.text();
  expect(catalogue).toContain('Kimetsu no Yaiba');
  expect(catalogue).not.toContain('>Dragon Ball Z<');
  const article = await request.get('/life-and-code/diario/bienvenidos-a-life-and-code');
  expect(article.status()).toBe(200);
  expect(await article.text()).toContain('property="og:type" content="article"');
  const sitemap = await request.get('/sitemap.xml');
  expect(await sitemap.text()).toContain('/life-and-code/diario/bienvenidos-a-life-and-code');
  expect((await request.get('/life-and-code/diario/borrador-inexistente')).status()).toBe(404);
});

test('protects the Life & Code administrative endpoints and blocks cross-site writes', async ({ request }) => {
  test.skip(process.env.LIFE_CODE_MAINTENANCE !== '0', 'Run with LIFE_CODE_MAINTENANCE=0 to test the reopened blog.');
  expect((await request.get('/api/life-code/entries')).status()).toBe(403);
  expect((await request.get('/api/life-code/settings', { headers: { Cookie: 'lc-owner=forged' } })).status()).toBe(403);
  const panel = await request.get('/life-and-code/panel');
  expect(await panel.text()).toContain('noindex');
  expect((await request.post('/api/life-code/discussion', {
    headers: { Origin: 'https://untrusted.example' }, data: { operation: 'like' },
  })).status()).toBe(403);
});

test('shows branded Life & Code maintenance and pauses its deep links and API', async ({ request }) => {
  test.skip(process.env.LIFE_CODE_MAINTENANCE === '0', 'Maintenance is disabled in this run.');
  const home = await request.get('/');
  expect(await home.text()).toContain('href="/life-and-code"');
  const notice = await request.get('/life-and-code');
  expect(notice.status()).toBe(200);
  const html = await notice.text();
  expect(html).toContain('Life &amp; Code en mantenimiento');
  expect(html).toContain('veltrix-footer-logo.webp');
  expect(html).toContain('noindex');
  for (const path of ['/life-and-code/diario', '/life-and-code/diario/bienvenidos-a-life-and-code', '/life-and-code/panel']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe('/life-and-code');
  }
  expect((await request.get('/api/life-code/session')).status()).toBe(503);
  const sitemap = await request.get('/sitemap.xml');
  expect(await sitemap.text()).not.toContain('/life-and-code');
});
