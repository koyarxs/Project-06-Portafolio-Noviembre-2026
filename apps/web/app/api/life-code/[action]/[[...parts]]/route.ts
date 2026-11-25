import { NextRequest, NextResponse } from 'next/server';
import { equalSecret } from '../../../../../../../packages/community/src/identity';
import { privateHeaders, readLimited, sameOrigin } from '../../../../../lib/community-server';
import {
  authenticated, blogToken, canIdentify, identifyReader, ownerCookie, permitOwner, rateSubject, readerId,
} from '../../../../../lib/life-code/access';
import { entryInput, idPattern, isModule, moduleKeys } from '../../../../../lib/life-code/content';
import {
  adminEntries, archiveEntry, config, hiddenModules, lifeDatabase, publicEntryId, publicWhere,
  publishSnapshot, saveEntry, withinRate, type LifeDatabase, type MediaInfo,
} from '../../../../../lib/life-code/database';
import {
  addComment, discussion, moderate, react, recordView, report, review, totals,
} from '../../../../../lib/life-code/interactions';
import { defaultProviders, isProvider, providerOptions, syncProvider, type ProviderOptions } from '../../../../../lib/life-code/providers';
import { photoLimit, webpSize } from '../../../../../lib/life-code/webp';
import { lifeCodeInMaintenance } from '../../../../../lib/life-code/maintenance';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ action: string; parts?: string[] }> };

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: privateHeaders });
const error = (status: number, message: string) => reply({ error: message }, status);
const missing = () => error(404, 'Este contenido no está disponible.');
const denied = () => error(403, 'Esta acción requiere autorización.');
const invalid = () => error(400, 'Revisa los campos e inténtalo de nuevo.');
const throttled = () => new NextResponse(JSON.stringify({ error: 'Espera un momento antes de volver a intentar.' }), {
  status: 429, headers: { ...privateHeaders, 'Content-Type': 'application/json', 'Retry-After': '60' },
});
const unavailable = () => error(503, 'El diario no pudo conectarse en este momento.');
const isId = (value: unknown): value is string => typeof value === 'string' && idPattern.test(value);
const validRevision = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 1;

async function json(request: NextRequest, limit: number): Promise<Record<string, unknown>> {
  const parsed: unknown = JSON.parse(new TextDecoder().decode(await readLimited(request, limit)));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected object');
  return parsed as Record<string, unknown>;
}

function pageNumber(request: NextRequest) {
  const page = request.nextUrl.searchParams.get('page') ?? '';
  return /^[1-9]\d{0,2}$/.test(page) ? Number(page) : 1;
}

export async function GET(request: NextRequest, context: Context) {
  if (lifeCodeInMaintenance()) return unavailable();
  const { action, parts } = await context.params;
  const id = parts?.length === 1 ? parts[0] : undefined;
  const token = blogToken();
  const owner = authenticated(request, token);
  if (action === 'session' && !parts?.length) return reply({ authenticated: owner, configured: !!token });
  if (action !== 'media' && action !== 'discussion' && !owner) return denied();
  try {
    const db = await lifeDatabase();
    if (action === 'media' && isId(id)) return await media(db, id, owner);
    if (action === 'discussion' && isId(id)) {
      if (!await publicEntryId(db, id)) return missing();
      return reply({ ...await discussion(db, id, readerId(request, token) ?? ''), canInteract: canIdentify(token) });
    }
    if (parts?.length) return missing();
    if (action === 'entries') {
      const kind = request.nextUrl.searchParams.get('kind') ?? '';
      const records = await adminEntries(db, pageNumber(request), isModule(kind) ? kind : undefined);
      return reply({ ...records, totals: await totals(db) });
    }
    if (action === 'comments') {
      const filter = request.nextUrl.searchParams.get('status') ?? 'pending';
      return reply(await review(db, pageNumber(request), ['all', 'pending', 'approved', 'hidden', 'reported'].includes(filter) ? filter : 'pending'));
    }
    if (action === 'settings') {
      return reply({ hidden: await hiddenModules(db), providers: await config<ProviderOptions>(db, 'providers') ?? defaultProviders });
    }
    return missing();
  } catch { return unavailable(); }
}

export async function POST(request: NextRequest, context: Context) {
  if (lifeCodeInMaintenance()) return unavailable();
  const { action, parts } = await context.params;
  if (parts?.length) return missing();
  if (!sameOrigin(request)) return denied();
  const token = blogToken();
  const owner = authenticated(request, token);
  if (action === 'logout') {
    const response = reply({ ok: true });
    response.cookies.set(ownerCookie, '', { path: '/api/life-code', maxAge: 0 });
    return response;
  }
  if (action !== 'session' && action !== 'discussion' && !owner) return denied();
  try {
    const db = await lifeDatabase();
    if (action === 'media') return await upload(db, request);
    let input: Record<string, unknown>;
    try { input = await json(request, action === 'entries' ? 180_000 : action === 'discussion' ? 8000 : 4000); }
    catch { return invalid(); }
    if (action === 'session') {
      if (!token) return error(503, 'Falta configurar la clave del panel.');
      if (!await withinRate(db, 'owner-login', rateSubject(request, token), 8, 15)) return throttled();
      if (typeof input.password !== 'string' || !equalSecret(input.password, token)) return denied();
      const response = reply({ authenticated: true });
      permitOwner(response, request, token);
      return response;
    }
    if (action === 'discussion') return await interact(db, request, input, token, owner);
    if (action === 'entries') return await writeEntry(db, input);
    if (action === 'comments') {
      if (!isId(input.id) || (input.operation !== 'approve' && input.operation !== 'hide' && input.operation !== 'clear-reports')) return invalid();
      await moderate(db, input.id, input.operation);
      return reply({ ok: true });
    }
    if (action === 'settings') return await writeSettings(db, input);
    if (action === 'sync') {
      if (!isProvider(input.provider)) return invalid();
      const provider = input.provider;
      const selected = await config<ProviderOptions>(db, 'providers') ?? defaultProviders;
      if (!selected[provider]) return denied();
      if (!await withinRate(db, 'sync', provider, 1, 5)) return throttled();
      try {
        const snapshot = await syncProvider(provider, selected);
        if (!await publishSnapshot(db, snapshot, selected)) return error(409, 'La configuración cambió. Vuelve a sincronizar.');
        return reply({ syncedAt: snapshot.syncedAt });
      } catch { return error(502, 'La fuente no respondió. Revisa los permisos, las credenciales o los repositorios seleccionados.'); }
    }
    return missing();
  } catch { return unavailable(); }
}

async function writeEntry(db: LifeDatabase, input: Record<string, unknown>) {
  if (input.operation === 'archive') {
    if (!isId(input.id) || !validRevision(input.revision)) return invalid();
    return await archiveEntry(db, input.id, input.revision) ? reply({ ok: true }) :
      error(409, 'La entrada cambió en otra sesión. Vuelve a abrirla.');
  }
  const record = entryInput(input.entry);
  if (!record || (input.id !== null && (!isId(input.id) || !validRevision(input.revision)))) return invalid();
  try {
    const result = await saveEntry(db, record, input.id as string | null, Number(input.revision));
    if (result === 'media') return error(400, 'Una fotografía ya no está disponible.');
    if (result === 'conflict') return error(409, 'La entrada cambió en otra sesión. Vuelve a abrirla.');
    return reply({ ok: true });
  } catch (cause) {
    if (cause instanceof Error && /unique constraint/i.test(cause.message)) return error(409, 'Ya existe una entrada con esa dirección en la sección.');
    throw cause;
  }
}

async function writeSettings(db: LifeDatabase, input: Record<string, unknown>) {
  const options = input.providers && typeof input.providers === 'object'
    ? providerOptions(input.providers as Record<string, unknown>) : null;
  if (!options || !Array.isArray(input.hidden) ||
    input.hidden.length > moduleKeys.length || input.hidden.some(kind => typeof kind !== 'string' || !isModule(kind))) return invalid();
  const previous = await config<ProviderOptions>(db, 'providers') ?? defaultProviders;
  const changes = [
    db.prepare('DELETE FROM lc_hidden'),
    ...[...new Set<string>(input.hidden)].map(kind => db.prepare('INSERT INTO lc_hidden VALUES (?)').bind(kind)),
    db.prepare("INSERT INTO lc_config VALUES ('providers', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(options)),
  ];
  if (!options.github || options.repositories.join(',') !== previous.repositories.join(',')) {
    changes.push(db.prepare("DELETE FROM lc_config WHERE key = 'snapshot:github'"));
  }
  if (!options.wakatime || options.wakaProjects.join(',') !== (previous.wakaProjects ?? []).join(','))
    changes.push(db.prepare("DELETE FROM lc_config WHERE key = 'snapshot:wakatime'"));
  if (!options.spotify) changes.push(db.prepare("DELETE FROM lc_config WHERE key = 'snapshot:spotify'"));
  await db.batch(changes);
  return reply({ ok: true });
}

async function interact(db: LifeDatabase, request: NextRequest, input: Record<string, unknown>, token: string, owner: boolean) {
  const { entry, operation } = input;
  if (!isId(entry) || typeof operation !== 'string' || !['view', 'like', 'comment', 'report'].includes(operation)) return invalid();
  if (!canIdentify(token)) return unavailable();
  const limit = operation === 'comment' ? 4 : operation === 'view' ? 100 : 24;
  const signing = token || process.env.LIFE_CODE_VISITOR_SECRET || '';
  if (!await withinRate(db, `reader:${operation}`, rateSubject(request, signing), limit, 10)) return throttled();
  if (!await publicEntryId(db, entry)) return missing();
  const visitor = readerId(request, token) ?? crypto.randomUUID();
  if (operation === 'view') await recordView(db, entry, visitor);
  if (operation === 'like') {
    if (typeof input.liked !== 'boolean') return invalid();
    await react(db, entry, visitor, input.liked);
  }
  if (operation === 'report') {
    if (!isId(input.comment)) return invalid();
    await report(db, entry, input.comment, visitor);
  }
  if (operation === 'comment') {
    const name = owner ? 'Yerko Barrera' : typeof input.name === 'string' ? input.name.trim() : '';
    const text = typeof input.text === 'string' ? input.text.trim() : '';
    const parent = input.parent ?? null;
    if (!name || name.length > 60 || text.length < 4 || text.length > 1500 || (parent !== null && !isId(parent)) || input.website) return invalid();
    if (!await addComment(db, { entry, parent, name, text, owner })) return missing();
  }
  return identifyReader(reply({ ...await discussion(db, entry, visitor), canInteract: true }), request, token, visitor);
}

async function upload(db: LifeDatabase, request: NextRequest) {
  const key = rateSubject(request, blogToken());
  if (!await withinRate(db, 'photo-upload', key, 24, 60)) return throttled();
  try {
    const alt = decodeURIComponent(request.headers.get('x-photo-alt') ?? '').trim();
    const caption = decodeURIComponent(request.headers.get('x-photo-caption') ?? '').trim();
    if (!alt || alt.length > 180 || caption.length > 300 || request.headers.get('content-type') !== 'image/webp') return invalid();
    const data = await readLimited(request, photoLimit);
    if (!webpSize(data)) return error(400, 'Carga una imagen WebP optimizada y sin metadatos.');
    const id = crypto.randomUUID();
    await db.prepare('INSERT INTO lc_media (id, data, alt, caption, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(id, Uint8Array.from(data).buffer, alt, caption, new Date().toISOString()).run();
    return reply({ id, alt, caption }, 201);
  } catch (cause) {
    if (cause instanceof URIError || (cause instanceof Error && cause.message === 'Too large')) return invalid();
    throw cause;
  }
}

async function media(db: LifeDatabase, id: string, owner: boolean) {
  const row = await db.prepare(`SELECT media.id, media.data, media.alt, media.caption FROM lc_media media WHERE media.id = ? AND
    (? = 1 OR EXISTS (SELECT 1 FROM lc_entry entry, json_each(entry.content, '$.photos') AS photo
      WHERE ${publicWhere} AND photo.value = media.id))`)
    .bind(id, Number(owner), new Date().toISOString()).first<MediaInfo & { data: number[] | ArrayBuffer }>();
  if (!row) return missing();
  const bytes = Array.isArray(row.data) ? Uint8Array.from(row.data).buffer : row.data;
  return new Response(bytes, { headers: { ...privateHeaders, 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff' } });
}
