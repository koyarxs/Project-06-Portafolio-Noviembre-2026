import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { moduleKeys, type Entry, type EntryInput, type Module, type Snapshot } from './content';
import { schema } from './schema';
import { initialEntries } from './seed';

type SqlValue = string | number | null | ArrayBuffer;
export interface Statement {
  bind(...values: SqlValue[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface LifeDatabase {
  prepare(query: string): Statement;
  batch(statements: Statement[]): Promise<unknown>;
}
type StoredEntry = { id: string; content: string; revision: number; updated_at: string; visibility: EntryInput['visibility']; publish_at: string };
type Row = { id: string };
export type MediaInfo = { id: string; alt: string; caption: string };
let ready: Promise<void> | undefined;

function binding() {
  const { env } = getCloudflareContext();
  return (env as { LIFE_CODE_DB?: LifeDatabase }).LIFE_CODE_DB;
}

export async function lifeDatabase() {
  const db = binding();
  if (!db) throw new Error('LIFE_CODE_DB binding is missing');
  ready ??= prepareDatabase(db).catch((error: unknown) => { ready = undefined; throw error; });
  await ready;
  return db;
}

async function prepareDatabase(db: LifeDatabase) {
  await db.batch(schema.map(sql => db.prepare(sql)));
  await db.batch(initialEntries.map(entry => insertEntry(db, entry.id, entry, entry.updatedAt, true)));
}

const normalized = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const searchKey = (entry: EntryInput) => normalized([entry.title, entry.summary, entry.body, entry.category, ...entry.tags,
  ...Object.values(entry.details)].join(' '));
function values(entry: EntryInput, now: string) {
  return [entry.kind, entry.slug, entry.visibility, entry.publishAt || now, now, entry.category, searchKey(entry),
    entry.status, Number(entry.favorite), Number(entry.current), JSON.stringify(entry)] as const;
}

function insertEntry(db: LifeDatabase, id: string, input: EntryInput, now: string, seed = false) {
  return db.prepare(`INSERT ${seed ? 'OR IGNORE' : ''} INTO lc_entry
    (id, kind, slug, visibility, publish_at, updated_at, category, search_key, status, favorite, current, content, revision)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`).bind(id, ...values(input, now));
}

function read(row: StoredEntry): Entry {
  return { ...JSON.parse(row.content) as EntryInput, id: row.id, revision: row.revision,
    visibility: row.visibility, publishAt: row.publish_at, updatedAt: row.updated_at };
}
const columns = 'entry.id, entry.content, entry.revision, entry.updated_at, entry.visibility, entry.publish_at';
export const publicWhere = `entry.visibility = 'public' AND entry.publish_at <= ?
  AND NOT EXISTS (SELECT 1 FROM lc_hidden WHERE kind = entry.kind)`;
export type Filters = { kind?: Module; category?: string; q?: string; month?: string; state?: string; favorite?: boolean;
  page?: number; limit?: number; current?: boolean; topic?: string; order?: 'ranking' | 'next' | 'timeline' };

export async function listPublic(filters: Filters = {}) {
  const db = await publicDatabase();
  const take = filters.limit ?? 16;
  const offset = ((filters.page ?? 1) - 1) * take;
  const clauses = [publicWhere];
  const now = new Date().toISOString();
  const args: SqlValue[] = [now];
  if (filters.kind) { clauses.push('entry.kind = ?'); args.push(filters.kind); }
  if (filters.category) { clauses.push('entry.category = ?'); args.push(filters.category); }
  if (filters.q) { clauses.push('instr(entry.search_key, ?) > 0'); args.push(normalized(filters.q)); }
  if (filters.month) { clauses.push('substr(entry.publish_at, 1, 7) = ?'); args.push(filters.month); }
  if (filters.state) { clauses.push('entry.status = ?'); args.push(filters.state); }
  if (filters.favorite) clauses.push('entry.favorite = 1');
  if (filters.current) clauses.push('entry.current = 1');
  const topicField = filters.kind === 'galeria' ? 'collection' : 'genre';
  if (filters.topic) { clauses.push(`json_extract(entry.content, '$.details.${topicField}') = ?`); args.push(filters.topic); }
  const detail = filters.order === 'ranking' ? 'ranking' : filters.order === 'next' ? 'next' : filters.order === 'timeline' ? 'started' : '';
  const orderDate = detail ? `json_extract(entry.content, '$.details.${detail}')` : '';
  if (filters.order === 'next') { clauses.push(`${orderDate} >= ?`); args.push(now.slice(0, 10)); }
  if (filters.order === 'ranking') clauses.push(`${orderDate} IS NOT NULL`);
  const sort = filters.order === 'ranking' ? `CAST(${orderDate} AS INTEGER) ASC,` :
    filters.order === 'next' ? `${orderDate} ASC,` : filters.order === 'timeline' ? `${orderDate} DESC,` : '';
  if (!db) {
    const entries = initialEntries.filter(entry => entry.publishAt <= now &&
      (!filters.kind || entry.kind === filters.kind) && (!filters.category || entry.category === filters.category) &&
      (!filters.q || searchKey(entry).includes(normalized(filters.q))) &&
      (!filters.month || entry.publishAt.startsWith(filters.month)) && (!filters.state || entry.status === filters.state) &&
      (!filters.favorite || entry.favorite) && (!filters.current || entry.current) &&
      (!filters.topic || entry.details[topicField] === filters.topic) &&
      (filters.order !== 'ranking' || entry.details.ranking) && (filters.order !== 'next' || (entry.details.next ?? '') >= now.slice(0, 10)));
    return { entries: entries.slice(offset, offset + take), more: entries.length > offset + take };
  }
  const { results } = await db.prepare(`SELECT ${columns} FROM lc_entry entry
    WHERE ${clauses.join(' AND ')} ORDER BY ${sort} entry.publish_at DESC, entry.updated_at DESC, entry.id
    LIMIT ? OFFSET ?`).bind(...args, take + 1, offset).all<StoredEntry>();
  return { entries: results.slice(0, take).map(read), more: results.length > take };
}

async function publicDatabase() {
  let db: LifeDatabase | undefined;
  try { db = binding(); } catch { /* Next.js build and standalone mode have no Worker bindings. */ }
  return db ? lifeDatabase() : undefined;
}

export async function publicEntry(kind: Module, slug: string) {
  const db = await publicDatabase();
  const now = new Date().toISOString();
  if (!db) return initialEntries.find(entry => entry.kind === kind && entry.slug === slug && entry.publishAt <= now) ?? null;
  const row = await db.prepare(`SELECT ${columns} FROM lc_entry entry WHERE ${publicWhere}
    AND entry.kind = ? AND entry.slug = ?`).bind(now, kind, slug).first<StoredEntry>();
  return row ? read(row) : null;
}

export async function publicEntryId(db: LifeDatabase, id: string, now = new Date().toISOString()) {
  return db.prepare(`SELECT entry.id FROM lc_entry entry WHERE ${publicWhere} AND entry.id = ?`).bind(now, id).first<Row>();
}

export async function publicCategories(kind: Module) {
  const db = await publicDatabase();
  if (!db) return [...new Set(initialEntries.filter(entry => entry.kind === kind).map(entry => entry.category))];
  const { results } = await db.prepare(`SELECT DISTINCT category FROM lc_entry entry WHERE ${publicWhere}
    AND entry.kind = ? ORDER BY category LIMIT 80`).bind(new Date().toISOString(), kind).all<{ category: string }>();
  return results.map(row => row.category);
}

export async function publicTopics(kind: Module) {
  const db = await publicDatabase();
  if (!db) return [];
  const field = kind === 'galeria' ? 'collection' : 'genre';
  const { results } = await db.prepare(`SELECT DISTINCT json_extract(entry.content, '$.details.${field}') AS topic
    FROM lc_entry entry WHERE ${publicWhere} AND entry.kind = ? AND topic IS NOT NULL
    ORDER BY topic LIMIT 80`).bind(new Date().toISOString(), kind).all<{ topic: string }>();
  return results.map(row => row.topic);
}

export async function lifeSitemap() {
  const db = await publicDatabase();
  const now = new Date().toISOString();
  if (!db) return { kinds: moduleKeys, entries: initialEntries.filter(entry => entry.publishAt <= now) };
  const hidden = await hiddenModules(db);
  const { results } = await db.prepare(`SELECT kind, slug, updated_at AS updatedAt FROM lc_entry entry WHERE ${publicWhere}
    ORDER BY entry.updated_at DESC LIMIT 1500`).bind(now).all<Pick<Entry, 'kind' | 'slug' | 'updatedAt'>>();
  return { kinds: moduleKeys.filter(kind => !hidden.includes(kind)), entries: results };
}

export async function hiddenModules(db?: LifeDatabase) {
  const connection = db ?? await publicDatabase();
  if (!connection) return [];
  const { results } = await connection.prepare('SELECT kind FROM lc_hidden').all<{ kind: Module }>();
  return results.map(row => row.kind);
}

export async function adminEntries(db: LifeDatabase, page: number, kind?: Module) {
  const { results } = await db.prepare(`SELECT ${columns} FROM lc_entry entry WHERE entry.visibility <> 'archived'
    ${kind ? 'AND entry.kind = ?' : ''} ORDER BY entry.updated_at DESC LIMIT 25 OFFSET ?`)
    .bind(...(kind ? [kind] : []), (page - 1) * 24).all<StoredEntry>();
  return { entries: results.slice(0, 24).map(read), more: results.length > 24 };
}

export async function saveEntry(db: LifeDatabase, input: EntryInput, id: string | null, revision: number) {
  const now = new Date().toISOString();
  if (input.photos.length) {
    const { results } = await db.prepare(`SELECT id FROM lc_media WHERE id IN (${input.photos.map(() => '?').join(',')})`)
      .bind(...input.photos).all<Row>();
    if (results.length !== input.photos.length) return 'media';
  }
  if (!id) { await insertEntry(db, crypto.randomUUID(), input, now).run(); return 'saved'; }
  const { meta } = await db.prepare(`UPDATE lc_entry SET kind = ?, slug = ?, visibility = ?, publish_at = ?,
    updated_at = ?, category = ?, search_key = ?, status = ?, favorite = ?, current = ?, content = ?, revision = revision + 1
    WHERE id = ? AND revision = ? AND visibility <> 'archived'`).bind(...values(input, now), id, revision).run();
  return meta.changes ? 'saved' : 'conflict';
}

export async function archiveEntry(db: LifeDatabase, id: string, revision: number) {
  const { meta } = await db.prepare(`UPDATE lc_entry SET visibility = 'archived', revision = revision + 1, updated_at = ?
    WHERE id = ? AND revision = ? AND visibility <> 'archived'`).bind(new Date().toISOString(), id, revision).run();
  return !!meta.changes;
}

export async function photosFor(entry: Entry) {
  if (!entry.photos.length) return [];
  const db = await publicDatabase();
  if (!db) return [];
  const { results } = await db.prepare(`SELECT id, alt, caption FROM lc_media
    WHERE id IN (${entry.photos.map(() => '?').join(',')})`).bind(...entry.photos).all<MediaInfo>();
  const positions = new Map(entry.photos.map((id, index) => [id, index]));
  return results.sort((a, b) => positions.get(a.id)! - positions.get(b.id)!);
}

export async function config<T>(db: LifeDatabase, key: string): Promise<T | null> {
  const row = await db.prepare('SELECT value FROM lc_config WHERE key = ?').bind(key).first<{ value: string }>();
  return row ? JSON.parse(row.value) as T : null;
}

export async function publishSnapshot(db: LifeDatabase, snapshot: Snapshot, settings: unknown) {
  const result = await db.prepare(`INSERT INTO lc_config SELECT ?, ?
    WHERE EXISTS (SELECT 1 FROM lc_config WHERE key = 'providers' AND value = ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .bind(`snapshot:${snapshot.provider}`, JSON.stringify(snapshot), JSON.stringify(settings)).run();
  return result.meta.changes > 0;
}

export async function snapshots() {
  const db = await publicDatabase();
  if (!db) return [];
  const enabled = await config<Record<string, boolean>>(db, 'providers') ?? {};
  const { results } = await db.prepare("SELECT key, value FROM lc_config WHERE key LIKE 'snapshot:%'").all<{ key: string; value: string }>();
  return results.filter(row => enabled[row.key.slice(9)]).map(row => JSON.parse(row.value) as Snapshot)
    .filter(snapshot => Date.now() - Date.parse(snapshot.syncedAt) < (snapshot.provider === 'spotify' ? 1 : 2) * 86400000);
}

export async function withinRate(db: LifeDatabase, scope: string, subject: string, limit: number, minutes: number) {
  const bucket = Math.floor(Date.now() / 60000);
  const row = await db.prepare(`INSERT INTO lc_rate VALUES (?, ?, ?, 1)
    ON CONFLICT(scope, subject) DO UPDATE SET count = CASE WHEN bucket <= ? THEN 1 ELSE count + 1 END,
    bucket = CASE WHEN bucket <= ? THEN excluded.bucket ELSE bucket END RETURNING count`)
    .bind(scope, subject, bucket, bucket - minutes, bucket - minutes).first<{ count: number }>();
  if (Math.random() < 0.01) await db.prepare('DELETE FROM lc_rate WHERE bucket < ?').bind(bucket - 1440).run();
  return !!row && row.count <= limit;
}
