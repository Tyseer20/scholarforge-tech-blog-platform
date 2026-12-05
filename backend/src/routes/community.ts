import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db';
import { requireAuth, type AuthedRequest } from '../auth';

const router = Router();

router.post('/:pubId/comments', requireAuth, (req: AuthedRequest, res) => {
  const pubId = String(req.params.pubId);
  const { body, parentId } = req.body ?? {};
  if (!body || !String(body).trim()) {
    res.status(400).json({ error: 'Comment body is required.' });
    return;
  }

  const pub = db.prepare('SELECT id FROM publications WHERE id = ?').get(pubId);
  if (!pub) {
    res.status(404).json({ error: 'Publication not found.' });
    return;
  }

  const id = `cmt-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(`
    INSERT INTO comments (id, publication_id, author_id, parent_id, body, upvotes_count, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `).run(id, pubId, req.user!.id, parentId ? String(parentId) : null, String(body).trim(), new Date().toISOString());

  res.status(201).json({ id, message: 'Comment posted.' });
});

router.post('/:pubId/upvote', requireAuth, (req: AuthedRequest, res) => {
  const pubId = String(req.params.pubId);
  const pub = db.prepare('SELECT id, upvotes_count FROM publications WHERE id = ?').get(pubId) as
    | { id: string; upvotes_count: number }
    | undefined;
  if (!pub) {
    res.status(404).json({ error: 'Publication not found.' });
    return;
  }

  const exists = db
    .prepare("SELECT target_id FROM reactions WHERE user_id = ? AND target_type = 'publication' AND target_id = ?")
    .get(req.user!.id, pubId);

  if (exists) {
    db.prepare("DELETE FROM reactions WHERE user_id = ? AND target_type = 'publication' AND target_id = ?").run(
      req.user!.id,
      pubId
    );
    db.prepare('UPDATE publications SET upvotes_count = MAX(0, upvotes_count - 1) WHERE id = ?').run(pubId);
    res.json({ upvoted: false, upvotesCount: Math.max(0, pub.upvotes_count - 1) });
  } else {
    db.prepare("INSERT INTO reactions (user_id, target_type, target_id, created_at) VALUES (?, 'publication', ?, ?)").run(
      req.user!.id,
      pubId,
      new Date().toISOString()
    );
    db.prepare('UPDATE publications SET upvotes_count = upvotes_count + 1 WHERE id = ?').run(pubId);
    res.json({ upvoted: true, upvotesCount: pub.upvotes_count + 1 });
  }
});

router.post('/:pubId/bookmark', requireAuth, (req: AuthedRequest, res) => {
  const pubId = String(req.params.pubId);
  const exists = db
    .prepare('SELECT publication_id FROM bookmarks WHERE user_id = ? AND publication_id = ?')
    .get(req.user!.id, pubId);

  if (exists) {
    db.prepare('DELETE FROM bookmarks WHERE user_id = ? AND publication_id = ?').run(req.user!.id, pubId);
    res.json({ bookmarked: false });
  } else {
    db.prepare('INSERT INTO bookmarks (user_id, publication_id, created_at) VALUES (?, ?, ?)').run(
      req.user!.id,
      pubId,
      new Date().toISOString()
    );
    res.json({ bookmarked: true });
  }
});

export default router;
