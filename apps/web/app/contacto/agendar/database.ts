import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';

type Statement = {
  bind(...values: (string | number)[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
};
type BookingDatabase = { prepare(sql: string): Statement };

let schemaReady: Promise<unknown> | undefined;

export async function bookingDatabase() {
  const { env } = await getCloudflareContext({ async: true });
  const db = (env as { BOOKING_DB?: BookingDatabase }).BOOKING_DB;
  if (!db) throw new Error('Booking D1 binding is missing');
  schemaReady ??= db.prepare(`
    CREATE TABLE IF NOT EXISTS bookings (
      start_at TEXT PRIMARY KEY,
      request_id TEXT UNIQUE NOT NULL,
      reference TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      topic TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run().catch((error: unknown) => { schemaReady = undefined; throw error; });
  await schemaReady;
  return db;
}
