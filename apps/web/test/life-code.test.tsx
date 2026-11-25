import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { blankEntry, entryInput, httpsLink, isPublic, progressOf, slugify } from '../lib/life-code/content';
import { initialEntries } from '../lib/life-code/seed';
import { opaqueWebpFrame, webpSize } from '../lib/life-code/webp';

test('validates entry slugs, types, schedule, allowed metadata and progress', () => {
  const anime = { ...blankEntry('anime'), title: 'Biblioteca', slug: 'biblioteca', details: { episodes: '15', watched: '3' } };
  const valid = entryInput(anime);
  assert.ok(valid);
  assert.equal(progressOf({ ...initialEntries[1], ...valid }), 20);
  assert.equal(slugify('¿Qué estoy aprendiendo?'), 'que-estoy-aprendiendo');
  assert.equal(entryInput({ ...anime, slug: '../privado' }), null);
  assert.equal(entryInput({ ...anime, publishAt: '2026-02-31T00:00:00.000Z' }), null);
  assert.equal(entryInput({ ...anime, details: { episodes: '15', watched: '16' } }), null);
  assert.equal(entryInput({ ...anime, details: { platform: 'Game Boy' } }), null);
  assert.equal(entryInput({ ...anime, status: 'Jugando actualmente' }), null);
  assert.equal(entryInput({ ...anime, photos: ['/private/photo.png'] }), null);
});

test('excludes private and scheduled records and rejects unsafe destination schemes', () => {
  const seed = initialEntries[0];
  assert.ok(isPublic(seed, '2026-11-25T00:00:00.000Z'));
  assert.ok(!isPublic(seed, '2026-11-23T00:00:00.000Z'));
  assert.ok(!isPublic({ ...seed, visibility: 'private' }, '2027-01-01T00:00:00.000Z'));
  assert.equal(httpsLink('javascript:alert(1)'), '');
  assert.equal(httpsLink('https://name:pass@example.com'), '');
  assert.equal(httpsLink('https://example.com/diario'), 'https://example.com/diario');
  assert.match(renderToStaticMarkup(<p>{'<script>alert(1)</script>'}</p>), /&lt;script&gt;/);
});

test('recognizes a single WebP frame and rejects metadata, truncation and oversized dimensions', () => {
  const photo = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
  assert.deepEqual(webpSize(photo), { width: 1, height: 1 });
  assert.equal(webpSize(photo.subarray(0, -1)), null);
  const resized = Buffer.from(photo);
  resized.writeUInt16LE(1900, 26);
  assert.equal(webpSize(resized), null);
  const withExif = Buffer.concat([photo, Buffer.from('45584946020000001122', 'hex')]);
  withExif.writeUInt32LE(withExif.length - 8, 4);
  assert.equal(webpSize(withExif), null);
  const withProfile = Buffer.concat([photo.subarray(0, 12),
    Buffer.from('565038580a0000002000000000000000000049434350020000001122', 'hex'), photo.subarray(12)]);
  withProfile.writeUInt32LE(withProfile.length - 8, 4);
  assert.equal(webpSize(withProfile), null);
  assert.deepEqual(opaqueWebpFrame(withProfile), new Uint8Array(photo));
});
