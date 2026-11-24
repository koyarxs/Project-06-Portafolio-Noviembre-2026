import { getCloudflareContext } from '@opennextjs/cloudflare';
import { NextRequest, NextResponse } from 'next/server';
import { privateHeaders, readLimited, sameOrigin, secureCookie } from '../../../lib/community-server';

export const runtime = 'nodejs';

type Totals = { total: number; likes: number; liked: number };
type Statement = {
  bind(...values: (string | number)[]): Statement;
  first<T>(): Promise<T | null>;
};
type EngagementDatabase = {
  prepare(sql: string): Statement;
  batch<T>(statements: Statement[]): Promise<{ meta: { changes: number }; results: T[] }[]>;
};

const cookieName = 'yb-engagement';
const cookieMaxAge = 31_536_000;
const browserIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
let schemaReady: Promise<unknown> | undefined;

async function database() {
  const { env } = getCloudflareContext();
  const db = (env as { ENGAGEMENT_DB?: EngagementDatabase }).ENGAGEMENT_DB;
  if (!db) throw new Error('Missing ENGAGEMENT_DB binding');
  schemaReady ??= db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS portfolio_engagement (
        browser_id TEXT PRIMARY KEY NOT NULL,
        liked INTEGER NOT NULL DEFAULT 0 CHECK (liked IN (0, 1))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS portfolio_engagement_totals (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        total INTEGER NOT NULL,
        likes INTEGER NOT NULL
      )
    `),
    db.prepare('INSERT OR IGNORE INTO portfolio_engagement_totals VALUES (1, 0, 0)'),
    db.prepare(`
      CREATE TRIGGER IF NOT EXISTS portfolio_engagement_visit
      AFTER INSERT ON portfolio_engagement BEGIN
        UPDATE portfolio_engagement_totals SET total = total + 1 WHERE id = 1;
      END
    `),
    db.prepare(`
      CREATE TRIGGER IF NOT EXISTS portfolio_engagement_vote
      AFTER UPDATE OF liked ON portfolio_engagement WHEN OLD.liked <> NEW.liked BEGIN
        UPDATE portfolio_engagement_totals SET likes = likes + NEW.liked - OLD.liked WHERE id = 1;
      END
    `),
  ]).catch((error: unknown) => {
    schemaReady = undefined;
    throw error;
  });
  await schemaReady;
  return db;
}

function browserId(request: NextRequest) {
  const value = request.cookies.get(cookieName)?.value;
  return value && browserIdPattern.test(value) ? value : null;
}

function totalsQuery(db: EngagementDatabase, id: string) {
  return db.prepare(`
    SELECT total, likes,
      COALESCE((SELECT liked FROM portfolio_engagement WHERE browser_id = ?), 0) AS liked
    FROM portfolio_engagement_totals WHERE id = 1
  `).bind(id);
}

function stats(totals: Totals) {
  return NextResponse.json({ ...totals, liked: totals.liked === 1 }, { headers: privateHeaders });
}

function error(status: number) {
  return new Response(null, { status, headers: privateHeaders });
}

export async function GET(request: NextRequest) {
  try {
    const db = await database();
    const totals = await totalsQuery(db, browserId(request) ?? '').first<Totals>();
    return totals ? stats(totals) : error(503);
  } catch {
    return error(503);
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return error(403);
  try {
    const db = await database();
    const previousId = browserId(request);
    if (previousId) {
      const known = await db.prepare('SELECT 1 FROM portfolio_engagement WHERE browser_id = ?')
        .bind(previousId).first();
      if (known) {
        const totals = await totalsQuery(db, previousId).first<Totals>();
        return totals ? stats(totals) : error(503);
      }
    }

    // Only server-issued IDs can create a row. Unknown cookies cannot claim a vote.
    const id = crypto.randomUUID();
    const [, snapshot] = await db.batch<Totals>([
      db.prepare('INSERT INTO portfolio_engagement (browser_id) VALUES (?)').bind(id),
      totalsQuery(db, id),
    ]);
    const totals = snapshot?.results[0];
    if (!totals) return error(503);
    const response = stats(totals);
    response.cookies.set(cookieName, id, {
      httpOnly: true, sameSite: 'lax', secure: secureCookie(request), maxAge: cookieMaxAge, path: '/',
    });
    return response;
  } catch {
    return error(503);
  }
}

export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) return error(403);
  const id = browserId(request);
  if (!id) return error(409);
  let input: { liked?: unknown } | null;
  try {
    input = JSON.parse(new TextDecoder().decode(await readLimited(request, 128)));
  } catch {
    return error(400);
  }
  if (typeof input?.liked !== 'boolean') return error(400);

  try {
    const db = await database();
    const [vote, snapshot] = await db.batch<Totals>([
      db.prepare('UPDATE portfolio_engagement SET liked = ? WHERE browser_id = ?').bind(Number(input.liked), id),
      totalsQuery(db, id),
    ]);
    if (!vote?.meta.changes) return error(409);
    const totals = snapshot?.results[0];
    return totals ? stats(totals) : error(503);
  } catch {
    return error(503);
  }
}
