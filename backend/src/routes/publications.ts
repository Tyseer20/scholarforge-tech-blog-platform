import crypto from 'node:crypto';
import { Router } from 'express';
import { db, parseJson } from '../db';
import { optionalAuth, requireAuth, type AuthedRequest } from '../auth';

const router = Router();

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 56);
  return `${base || 'post'}-${crypto.randomBytes(2).toString('hex')}`;
}

function estimateReadingTime(markdown: string): number {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 180));
}

function formatPub(row: Record<string, unknown>, bookmarkedIds: Set<string>, upvotedIds: Set<string>) {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    authorId: row.author_id,
    title: row.title,
    subtitle: row.subtitle,
    category: row.category,
    tags: parseJson<string[]>(row.tags_json, []),
    coverImage: row.cover_image,
    readingTimeMin: row.reading_time_min,
    contentMarkdown: row.content_markdown,
    blocks: parseJson<unknown[]>(row.blocks_json, []),
    abstract: row.abstract,
    coAuthors: parseJson<string[]>(row.co_authors_json, []),
    venue: row.venue,
    publishedYear: row.published_year,
    doiOrArxiv: row.doi_or_arxiv,
    bibtex: row.bibtex,
    references: parseJson<string[]>(row.references_json, []),
    upvotesCount: row.upvotes_count,
    viewsCount: row.views_count,
    commentsCount: row.comments_count ?? 0,
    isFeatured: Boolean(row.is_featured),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    bookmarked: bookmarkedIds.has(String(row.id)),
    upvoted: upvotedIds.has(String(row.id)),
    author: {
      id: row.author_id,
      name: row.author_name,
      handle: row.author_handle,
      affiliation: row.author_affiliation,
      role: row.author_role,
      avatarInitials: row.author_initials,
      orcid: row.author_orcid,
    },
  };
}

router.get('/', optionalAuth, (req: AuthedRequest, res) => {
  const { feed, kind, tag, q, bookmarkedOnly, authorId } = req.query;
  const conditions: string[] = ["p.status = 'published'"];
  const params: string[] = [];

  if (kind && kind !== 'all') {
    conditions.push('p.kind = ?');
    params.push(String(kind));
  } else if (feed === 'research') {
    conditions.push("p.kind = 'paper'");
  } else if (feed === 'engineering') {
    conditions.push("(p.category = 'Engineering' OR p.category = 'Systems')");
  }

  if (tag && tag !== 'all') {
    conditions.push('LOWER(p.tags_json) LIKE ?');
    params.push(`%${String(tag).toLowerCase()}%`);
  }

  if (authorId) {
    conditions.push('p.author_id = ?');
    params.push(String(authorId));
  }

  if (q && String(q).trim()) {
    const term = `%${String(q).trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(p.title) LIKE ? OR LOWER(p.subtitle) LIKE ? OR LOWER(p.content_markdown) LIKE ? OR LOWER(p.tags_json) LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  const orderBy =
    feed === 'trending'
      ? 'p.upvotes_count DESC, p.views_count DESC'
      : 'p.created_at DESC';

  const rows = db
    .prepare(
      `
      SELECT p.*,
        a.name AS author_name, a.handle AS author_handle, a.affiliation AS author_affiliation,
        a.role AS author_role, a.avatar_initials AS author_initials, a.orcid AS author_orcid,
        (SELECT COUNT(*) FROM comments c WHERE c.publication_id = p.id) AS comments_count
      FROM publications p
      JOIN authors a ON a.id = p.author_id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderBy}
    `
    )
    .all(...params) as Record<string, unknown>[];

  const bookmarkedIds = new Set<string>();
  const upvotedIds = new Set<string>();
  if (req.user) {
    const bm = db.prepare('SELECT publication_id FROM bookmarks WHERE user_id = ?').all(req.user.id) as {
      publication_id: string;
    }[];
    bm.forEach((b) => bookmarkedIds.add(b.publication_id));

    const rx = db
      .prepare("SELECT target_id FROM reactions WHERE user_id = ? AND target_type = 'publication'")
      .all(req.user.id) as { target_id: string }[];
    rx.forEach((r) => upvotedIds.add(r.target_id));
  }

  let items = rows.map((r) => formatPub(r, bookmarkedIds, upvotedIds));
  if (bookmarkedOnly === 'true') {
    items = items.filter((item) => item.bookmarked);
  }

  res.json({ publications: items });
});

router.get('/tags', (_req, res) => {
  const rows = db.prepare("SELECT tags_json FROM publications WHERE status = 'published'").all() as {
    tags_json: string;
  }[];
  const counts = new Map<string, number>();
  for (const r of rows) {
    for (const tag of parseJson<string[]>(r.tags_json, [])) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  const tags = Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
  res.json({ tags });
});

router.get('/:slugOrId', optionalAuth, (req: AuthedRequest, res) => {
  const key = String(req.params.slugOrId);
  const row = db
    .prepare(
      `
      SELECT p.*,
        a.name AS author_name, a.handle AS author_handle, a.affiliation AS author_affiliation,
        a.role AS author_role, a.avatar_initials AS author_initials, a.orcid AS author_orcid,
        (SELECT COUNT(*) FROM comments c WHERE c.publication_id = p.id) AS comments_count
      FROM publications p
      JOIN authors a ON a.id = p.author_id
      WHERE p.slug = ? OR p.id = ?
    `
    )
    .get(key, key) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Publication not found.' });
    return;
  }

  db.prepare('UPDATE publications SET views_count = views_count + 1 WHERE id = ?').run(String(row.id));

  const bookmarkedIds = new Set<string>();
  const upvotedIds = new Set<string>();
  if (req.user) {
    const bm = db
      .prepare('SELECT publication_id FROM bookmarks WHERE user_id = ? AND publication_id = ?')
      .get(req.user.id, String(row.id));
    if (bm) bookmarkedIds.add(String(row.id));
    const rx = db
      .prepare("SELECT target_id FROM reactions WHERE user_id = ? AND target_type = 'publication' AND target_id = ?")
      .get(req.user.id, String(row.id));
    if (rx) upvotedIds.add(String(row.id));
  }

  const comments = db
    .prepare(
      `
      SELECT c.*, a.name AS author_name, a.handle AS author_handle, a.affiliation AS author_affiliation, a.avatar_initials
      FROM comments c
      JOIN authors a ON a.id = c.author_id
      WHERE c.publication_id = ?
      ORDER BY c.created_at ASC
    `
    )
    .all(String(row.id)) as Record<string, unknown>[];

  res.json({
    publication: formatPub(row, bookmarkedIds, upvotedIds),
    comments: comments.map((c) => ({
      id: c.id,
      publicationId: c.publication_id,
      authorId: c.author_id,
      parentId: c.parent_id,
      body: c.body,
      upvotesCount: c.upvotes_count,
      createdAt: c.created_at,
      authorName: c.author_name,
      authorHandle: c.author_handle,
      authorAffiliation: c.author_affiliation,
      authorInitials: c.avatar_initials,
    })),
  });
});

router.post('/', requireAuth, (req: AuthedRequest, res) => {
  const {
    kind,
    title,
    subtitle,
    category,
    tags,
    contentMarkdown,
    blocks,
    abstract,
    coAuthors,
    venue,
    publishedYear,
    doiOrArxiv,
    bibtex,
    references,
    coverImage,
  } = req.body ?? {};

  if (!title || !contentMarkdown) {
    res.status(400).json({ error: 'Title and article/paper body are required.' });
    return;
  }

  const resolvedKind = ['article', 'paper', 'discussion'].includes(String(kind)) ? String(kind) : 'article';
  const id = `pub-${crypto.randomUUID().slice(0, 8)}`;
  const slug = slugify(String(title));
  const now = new Date().toISOString();
  const tagList = Array.isArray(tags)
    ? tags.map(String)
    : String(tags || 'Engineering')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  const coAuthorList = Array.isArray(coAuthors)
    ? coAuthors.map(String)
    : String(coAuthors || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  const refList = Array.isArray(references)
    ? references.map(String)
    : String(references || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

  const defaultCover =
    resolvedKind === 'paper'
      ? '/images/research-lab.jpg'
      : resolvedKind === 'discussion'
        ? '/images/tech-community.jpg'
        : '/images/systems-architecture.jpg';

  db.prepare(`
    INSERT INTO publications (
      id, slug, kind, author_id, title, subtitle, category, tags_json, cover_image,
      reading_time_min, content_markdown, blocks_json, abstract, co_authors_json,
      venue, published_year, doi_or_arxiv, bibtex, references_json,
      upvotes_count, views_count, is_featured, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 0, 'published', ?, ?)
  `).run(
    id,
    slug,
    resolvedKind,
    req.user!.id,
    String(title).trim(),
    String(subtitle || 'Technical publication on ScholarForge').trim(),
    String(category || (resolvedKind === 'paper' ? 'Research' : 'Engineering')).trim(),
    JSON.stringify(tagList),
    coverImage ? String(coverImage) : defaultCover,
    estimateReadingTime(String(contentMarkdown)),
    String(contentMarkdown).trim(),
    JSON.stringify(Array.isArray(blocks) ? blocks : []),
    abstract ? String(abstract).trim() : null,
    JSON.stringify(coAuthorList),
    venue ? String(venue).trim() : null,
    publishedYear ? Number(publishedYear) : new Date().getFullYear(),
    doiOrArxiv ? String(doiOrArxiv).trim() : null,
    bibtex ? String(bibtex).trim() : null,
    JSON.stringify(refList),
    now,
    now
  );

  res.status(201).json({ id, slug, message: 'Publication created successfully.' });
});

router.patch('/:id', requireAuth, (req: AuthedRequest, res) => {
  const pubId = String(req.params.id);
  const existing = db.prepare('SELECT * FROM publications WHERE id = ?').get(pubId) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Publication not found.' });
    return;
  }
  const { title, subtitle, category, tags, contentMarkdown, abstract, venue, doiOrArxiv } = req.body ?? {};
  const nextMd = contentMarkdown ? String(contentMarkdown).trim() : String(existing.content_markdown);
  const nextTags = Array.isArray(tags)
    ? JSON.stringify(tags)
    : typeof tags === 'string'
      ? JSON.stringify(
          tags
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        )
      : String(existing.tags_json);

  db.prepare(`
    UPDATE publications
    SET title = ?, subtitle = ?, category = ?, tags_json = ?, content_markdown = ?, reading_time_min = ?, abstract = ?, venue = ?, doi_or_arxiv = ?, updated_at = ?
    WHERE id = ?
  `).run(
    title ? String(title).trim() : String(existing.title),
    subtitle ? String(subtitle).trim() : String(existing.subtitle),
    category ? String(category).trim() : String(existing.category),
    nextTags,
    nextMd,
    estimateReadingTime(nextMd),
    abstract !== undefined ? abstract : existing.abstract,
    venue !== undefined ? venue : existing.venue,
    doiOrArxiv !== undefined ? doiOrArxiv : existing.doi_or_arxiv,
    new Date().toISOString(),
    pubId
  );

  res.json({ id: pubId, message: 'Publication updated.' });
});

export default router;
