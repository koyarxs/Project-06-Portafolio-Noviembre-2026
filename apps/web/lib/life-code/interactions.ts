import 'server-only';
import type { Discussion } from './content';
import { publicWhere, type LifeDatabase } from './database';

export async function discussion(db: LifeDatabase, entry: string, visitor: string): Promise<Discussion> {
  const totals = await db.prepare(`SELECT COALESCE(SUM(viewed), 0) AS views, COALESCE(SUM(liked), 0) AS likes,
    COALESCE(MAX(CASE WHEN visitor_id = ? THEN liked END), 0) AS liked FROM lc_interaction WHERE entry_id = ?`)
    .bind(visitor, entry).first<{ views: number; likes: number; liked: number }>();
  const { results } = await db.prepare(`SELECT c.id, c.parent_id AS parent, c.name, c.text, c.created_at AS date, c.owner
    FROM lc_comment c LEFT JOIN lc_comment parent ON parent.id = c.parent_id
    WHERE c.entry_id = ? AND c.status = 'approved' AND (c.parent_id IS NULL OR parent.status = 'approved')
    ORDER BY c.created_at DESC, c.id LIMIT 150`).bind(entry).all<Discussion['comments'][number]>();
  return { views: totals?.views ?? 0, likes: totals?.likes ?? 0, liked: !!totals?.liked,
    comments: results.map(comment => ({ ...comment, owner: !!comment.owner })) };
}

export async function recordView(db: LifeDatabase, entry: string, visitor: string) {
  await db.prepare(`INSERT INTO lc_interaction (entry_id, visitor_id, viewed) VALUES (?, ?, 1)
    ON CONFLICT(entry_id, visitor_id) DO UPDATE SET viewed = 1 WHERE lc_interaction.viewed = 0`).bind(entry, visitor).run();
}

export async function react(db: LifeDatabase, entry: string, visitor: string, liked: boolean) {
  await db.prepare(`INSERT INTO lc_interaction (entry_id, visitor_id, liked) VALUES (?, ?, ?)
    ON CONFLICT(entry_id, visitor_id) DO UPDATE SET liked = excluded.liked WHERE lc_interaction.liked <> excluded.liked`)
    .bind(entry, visitor, Number(liked)).run();
}

export async function addComment(db: LifeDatabase, input: { entry: string; parent: string | null; name: string; text: string; owner: boolean }) {
  const { entry, parent, name, text, owner } = input;
  const now = new Date().toISOString();
  const { meta } = await db.prepare(`INSERT INTO lc_comment (id, entry_id, parent_id, name, text, created_at, owner, status)
    SELECT ?, entry.id, ?, ?, ?, ?, ?, ? FROM lc_entry entry WHERE entry.id = ? AND ${publicWhere}
    AND (? IS NULL OR EXISTS (SELECT 1 FROM lc_comment WHERE id = ? AND entry_id = entry.id AND parent_id IS NULL AND status = 'approved'))`)
    .bind(crypto.randomUUID(), parent, name, text, now, Number(owner), owner ? 'approved' : 'pending',
      entry, now, parent, parent).run();
  return !!meta.changes;
}

export async function report(db: LifeDatabase, entry: string, comment: string, visitor: string) {
  await db.prepare(`INSERT OR IGNORE INTO lc_report (comment_id, visitor_id)
    SELECT id, ? FROM lc_comment WHERE id = ? AND entry_id = ? AND status = 'approved'`).bind(visitor, comment, entry).run();
}

export async function moderate(db: LifeDatabase, id: string, status: 'approve' | 'hide' | 'clear-reports') {
  if (status === 'clear-reports') {
    await db.prepare('DELETE FROM lc_report WHERE comment_id = ?').bind(id).run();
  } else {
    await db.prepare('UPDATE lc_comment SET status = ? WHERE id = ?').bind(status === 'approve' ? 'approved' : 'hidden', id).run();
  }
}

export type CommentReview = {
  id: string; entry: string; entryId: string; name: string; text: string; date: string; status: string; reports: number;
};

export async function review(db: LifeDatabase, page: number, filter: string) {
  const { results } = await db.prepare(`SELECT c.id, entry.id AS entryId, json_extract(entry.content, '$.title') AS entry,
    c.name, c.text, c.created_at AS date, c.status, (SELECT COUNT(*) FROM lc_report WHERE comment_id = c.id) AS reports
    FROM lc_comment c JOIN lc_entry entry ON entry.id = c.entry_id WHERE entry.visibility <> 'archived'
    AND CASE ? WHEN 'reported' THEN EXISTS (SELECT 1 FROM lc_report WHERE comment_id = c.id)
      WHEN 'all' THEN 1 ELSE c.status = ? END
    ORDER BY c.created_at DESC LIMIT 25 OFFSET ?`).bind(filter, filter, (page - 1) * 24).all<CommentReview>();
  return { comments: results.slice(0, 24), more: results.length > 24 };
}

export async function totals(db: LifeDatabase) {
  const now = new Date().toISOString();
  return db.prepare(`SELECT
    (SELECT COUNT(*) FROM lc_entry entry WHERE ${publicWhere}) AS published,
    (SELECT COALESCE(SUM(viewed), 0) FROM lc_interaction) AS views,
    (SELECT COALESCE(SUM(liked), 0) FROM lc_interaction) AS likes,
    (SELECT COUNT(*) FROM lc_comment WHERE status = 'pending') AS pending`).bind(now)
    .first<{ published: number; views: number; likes: number; pending: number }>();
}
