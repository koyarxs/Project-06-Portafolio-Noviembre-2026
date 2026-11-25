export const schema = [
  `CREATE TABLE IF NOT EXISTS lc_entry (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, slug TEXT NOT NULL,
    visibility TEXT NOT NULL, publish_at TEXT NOT NULL, updated_at TEXT NOT NULL,
    revision INTEGER NOT NULL, category TEXT NOT NULL, search_key TEXT NOT NULL,
    status TEXT NOT NULL, favorite INTEGER NOT NULL, current INTEGER NOT NULL,
    content TEXT NOT NULL, UNIQUE(kind, slug)
  )`,
  'CREATE INDEX IF NOT EXISTS lc_entries_public ON lc_entry(visibility, kind, publish_at DESC)',
  'CREATE INDEX IF NOT EXISTS lc_entries_recent ON lc_entry(visibility, publish_at DESC)',
  'CREATE TABLE IF NOT EXISTS lc_hidden (kind TEXT PRIMARY KEY)',
  'CREATE TABLE IF NOT EXISTS lc_config (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
  `CREATE TABLE IF NOT EXISTS lc_media (
    id TEXT PRIMARY KEY, data BLOB NOT NULL, alt TEXT NOT NULL, caption TEXT NOT NULL, created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS lc_interaction (
    entry_id TEXT NOT NULL REFERENCES lc_entry(id), visitor_id TEXT NOT NULL,
    viewed INTEGER NOT NULL DEFAULT 0, liked INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(entry_id, visitor_id)
  )`,
  `CREATE TABLE IF NOT EXISTS lc_comment (
    id TEXT PRIMARY KEY, entry_id TEXT NOT NULL REFERENCES lc_entry(id),
    parent_id TEXT REFERENCES lc_comment(id), name TEXT NOT NULL, text TEXT NOT NULL,
    created_at TEXT NOT NULL, owner INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending'
  )`,
  'CREATE INDEX IF NOT EXISTS lc_comments_public ON lc_comment(entry_id, status, created_at)',
  `CREATE TABLE IF NOT EXISTS lc_report (
    comment_id TEXT NOT NULL REFERENCES lc_comment(id), visitor_id TEXT NOT NULL, PRIMARY KEY(comment_id, visitor_id)
  )`,
  `CREATE TABLE IF NOT EXISTS lc_rate (
    scope TEXT NOT NULL, subject TEXT NOT NULL, bucket INTEGER NOT NULL,
    count INTEGER NOT NULL, PRIMARY KEY(scope, subject)
  )`,
  'CREATE INDEX IF NOT EXISTS lc_rate_age ON lc_rate(bucket)',
];
