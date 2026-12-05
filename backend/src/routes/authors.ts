import { Router } from 'express';
import { db, parseJson } from '../db';
import { serializeAuthor, type AuthorRecord } from '../auth';

const router = Router();

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM authors ORDER BY created_at ASC').all() as unknown as AuthorRecord[];
  const authors = rows.map((a) => {
    const stats = db
      .prepare('SELECT COUNT(*) as pubs, COALESCE(SUM(upvotes_count), 0) as upvotes FROM publications WHERE author_id = ?')
      .get(a.id) as { pubs: number; upvotes: number };
    return {
      ...serializeAuthor(a),
      publicationsCount: stats.pubs,
      totalUpvotes: stats.upvotes,
    };
  });
  res.json({ authors });
});

router.get('/:id', (req, res) => {
  const idOrHandle = String(req.params.id);
  const author = db
    .prepare('SELECT * FROM authors WHERE id = ? OR handle = ?')
    .get(idOrHandle, idOrHandle) as unknown as AuthorRecord | undefined;
  if (!author) {
    res.status(404).json({ error: 'Author not found.' });
    return;
  }
  const pubs = db
    .prepare('SELECT id, slug, kind, title, subtitle, category, tags_json, reading_time_min, upvotes_count, venue, published_year, created_at FROM publications WHERE author_id = ? ORDER BY created_at DESC')
    .all(author.id) as Record<string, unknown>[];

  res.json({
    author: serializeAuthor(author),
    publications: pubs.map((p) => ({
      id: p.id,
      slug: p.slug,
      kind: p.kind,
      title: p.title,
      subtitle: p.subtitle,
      category: p.category,
      tags: parseJson<string[]>(p.tags_json, []),
      readingTimeMin: p.reading_time_min,
      upvotesCount: p.upvotes_count,
      venue: p.venue,
      publishedYear: p.published_year,
      createdAt: p.created_at,
    })),
  });
});

export default router;
