import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:8797');
const password = process.env.LIFE_CODE_TEST_TOKEN;
if (origin.protocol !== 'http:' || origin.hostname !== '127.0.0.1' || !origin.port ||
  origin.username || origin.password || !password || password.length < 48) {
  throw new Error('Use the loopback Worker preview and set LIFE_CODE_TEST_TOKEN to its isolated test secret.');
}

async function call(path, { status = 200, cookie, data, body, headers, crossSite } = {}) {
  const response = await fetch(new URL(path, origin), {
    method: data === undefined && body === undefined ? 'GET' : 'POST',
    redirect: 'manual',
    headers: {
      ...(data !== undefined && { 'Content-Type': 'application/json' }),
      ...(data !== undefined || body !== undefined ? { Origin: crossSite ? 'https://untrusted.local' : origin.origin } : {}),
      ...(cookie && { Cookie: cookie }), ...headers,
    },
    body: data === undefined ? body : JSON.stringify(data),
    signal: AbortSignal.timeout(25000),
  });
  assert.equal(response.status, status, `${path}: expected ${status}, received ${response.status}`);
  return response;
}
const api = (action, input) => call(`/api/life-code/${action}`, input);
const setCookie = (response) => response.headers.get('set-cookie')?.split(';')[0];
const read = async (path, input) => (await api(path, input)).json();
const post = (action, data, cookie, status = 200) => api(action, { data, status, cookie });

const landing = await (await call('/life-and-code')).text();
assert.match(landing, /El diario de Yerko Barrera Pantoja/);
assert.doesNotMatch(landing, /<header class="site-header[ ">]/);
assert.equal((await call('/life-and-code/opengraph-image')).headers.get('content-type'), 'image/png');
const catalogue = await (await call('/life-and-code/anime?q=monster')).text();
assert.match(catalogue, /Monster/);
assert.doesNotMatch(catalogue, />Dragon Ball Z</);
await api('entries', { status: 403 });
await api('settings', { status: 403, cookie: 'lc-owner=forged' });
await api('session', { status: 403, data: { password }, crossSite: true });
await post('session', { password: 'incorrect' }, undefined, 403);
const login = await post('session', { password });
const owner = setCookie(login);
assert.match(owner ?? '', /^lc-owner=/);
assert.match(login.headers.get('set-cookie') ?? '', /HttpOnly/i);
assert.equal(login.headers.get('cache-control'), 'private, no-store');

const photo = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
const withExif = Buffer.concat([photo, Buffer.from('45584946020000001122', 'hex')]);
withExif.writeUInt32LE(withExif.length - 8, 4);
const photoHeaders = { 'Content-Type': 'image/webp', 'x-photo-alt': 'Foto de prueba' };
await api('media', { status: 400, cookie: owner, body: withExif, headers: photoHeaders });
const image = await read('media', { status: 201, cookie: owner, body: photo, headers: photoHeaders });
await api(`media/${image.id}`, { status: 404 });
const slug = `prueba-local-${randomUUID().slice(0, 8)}`;
const page = `/life-and-code/diario/${slug}`;
const input = {
  kind: 'diario', slug, title: `Prueba aislada ${slug}`, summary: 'Descripción de prueba',
  body: 'Texto de prueba con <script>alert(1)</script>.', spoiler: '', category: 'Pruebas', tags: ['Local'],
  status: '', favorite: false, current: true, visibility: 'draft', publishAt: '', details: {},
  link: '', photos: [image.id],
};
await post('entries', { id: null, revision: 0, entry: input }, owner);
const entry = (await read('entries?kind=diario', { cookie: owner })).entries.find(item => item.slug === slug);
assert.ok(entry);
await call(page, { status: 404 });
const originalSettings = await read('settings', { cookie: owner });
let revision = entry.revision;
async function save(values) {
  await post('entries', { id: entry.id, revision, entry: { ...input, ...values } }, owner);
  revision++;
}

try {
  await save({ visibility: 'public', publishAt: new Date(Date.now() + 86400000).toISOString() });
  await call(page, { status: 404 });
  await api(`media/${image.id}`, { status: 404 });
  assert.ok(!(await (await call('/sitemap.xml')).text()).includes(slug));
  await save({ visibility: 'public' });
  const html = await (await call(page)).text();
  assert.match(html, /property="og:type" content="article"/);
  assert.ok(html.match(/<meta property="og:image" content="([^"]+)"/)?.[1].endsWith(`/api/life-code/media/${image.id}`));
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.equal((await api(`media/${image.id}`)).headers.get('content-type'), 'image/webp');
  assert.ok((await (await call('/sitemap.xml')).text()).includes(slug));
  await post('entries', { id: entry.id, revision: revision - 1, entry: input }, owner, 409);

  const interact = (operation, fields, cookie) => post('discussion', { operation, entry: entry.id, ...fields }, cookie);
  const view = await interact('view');
  const visitor = setCookie(view);
  assert.match(visitor ?? '', /^lc-reader=/);
  assert.equal((await view.json()).views, 1);
  assert.equal((await (await interact('view', {}, visitor)).json()).views, 1);
  assert.equal((await (await interact('like', { liked: true }, visitor)).json()).likes, 1);
  assert.equal((await (await interact('like', { liked: true }, visitor)).json()).likes, 1);
  assert.equal((await (await interact('like', { liked: false }, visitor)).json()).likes, 0);
  assert.equal((await (await interact('comment', { name: 'Lector de prueba', text: 'Comentario pendiente' }, visitor)).json()).comments.length, 0);
  const pending = (await read('comments?status=pending', { cookie: owner })).comments.find(item => item.entryId === entry.id);
  assert.ok(pending);
  await post('comments', { id: pending.id, operation: 'approve' }, owner);
  assert.equal((await read(`discussion/${entry.id}`)).comments.length, 1);
  await interact('comment', { parent: pending.id, text: 'Respuesta firmada por el autor' }, owner);
  assert.equal((await read(`discussion/${entry.id}`)).comments.filter(item => item.owner).length, 1);
  await interact('report', { comment: pending.id }, visitor);
  await interact('report', { comment: pending.id }, visitor);
  assert.equal((await read('comments?status=reported', { cookie: owner })).comments.find(item => item.id === pending.id).reports, 1);
  await post('comments', { id: pending.id, operation: 'hide' }, owner);
  assert.equal((await read(`discussion/${entry.id}`)).comments.length, 0);
  await post('settings', { ...originalSettings, hidden: [...new Set([...originalSettings.hidden, 'diario'])] }, owner);
  await call(page, { status: 404 });
  await api(`media/${image.id}`, { status: 404 });
  await post('settings', originalSettings, owner);
  await save({ visibility: 'private' });
  await api(`discussion/${entry.id}`, { status: 404 });
  await api(`media/${image.id}`, { status: 404 });
} finally {
  await post('settings', originalSettings, owner);
  await post('entries', { operation: 'archive', id: entry.id, revision }, owner);
}
await call(page, { status: 404 });
await api(`media/${image.id}`, { status: 404 });
if (process.env.LIFE_CODE_TEST_GITHUB === '1') {
  try {
    await post('settings', { ...originalSettings, providers: { ...originalSettings.providers, github: true,
      repositories: ['Project-06-Portafolio-Noviembre-2026'] } }, owner);
    await post('sync', { provider: 'github' }, owner);
    assert.match(await (await call('/life-and-code/desarrollo')).text(), /Actividad en proyectos seleccionados/);
    console.log('GitHub live sync: verified against the public portfolio repository in isolated D1.');
  } finally {
    await post('settings', originalSettings, owner);
  }
}
await post('logout', {}, owner);
console.log('Life & Code Worker: authentication, editor revisions, publication schedule, private media, views, reactions, moderation, visibility, SEO and archive passed.');
