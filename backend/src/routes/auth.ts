import crypto from 'node:crypto';
import { Router } from 'express';
import { db } from '../db';
import {
  hashPassword,
  verifyPassword,
  signToken,
  requireAuth,
  serializeAuthor,
  type AuthorRecord,
  type AuthedRequest,
} from '../auth';

const router = Router();

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

router.post('/register', (req, res) => {
  const { name, email, password, handle, affiliation, role, bio, expertise, orcid } = req.body ?? {};
  if (!name || !email || !password) {
    res.status(400).json({ error: 'Name, email, and password are required.' });
    return;
  }
  const normalized = String(email).trim().toLowerCase();
  const exists = db.prepare('SELECT id FROM authors WHERE email = ?').get(normalized);
  if (exists) {
    res.status(409).json({ error: 'Email is already registered.' });
    return;
  }

  const id = `auth-${crypto.randomUUID().slice(0, 8)}`;
  const resolvedHandle =
    (handle ? String(handle).trim() : String(name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_')) +
    `_${crypto.randomBytes(2).toString('hex')}`;
  const expArr = Array.isArray(expertise)
    ? expertise.map(String)
    : String(expertise || 'Systems,Research')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  db.prepare(`
    INSERT INTO authors (id, name, email, password_hash, handle, affiliation, role, bio, expertise_json, orcid, avatar_initials, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    String(name).trim(),
    normalized,
    hashPassword(String(password)),
    resolvedHandle,
    String(affiliation || 'Independent Researcher').trim(),
    String(role || 'researcher').trim(),
    String(bio || 'Contributing technical articles and research notes on ScholarForge.').trim(),
    JSON.stringify(expArr),
    orcid ? String(orcid).trim() : null,
    initials(String(name)),
    new Date().toISOString()
  );

  const author = db.prepare('SELECT * FROM authors WHERE id = ?').get(id) as unknown as AuthorRecord;
  const token = signToken({ sub: author.id, email: author.email, role: author.role });
  res.status(201).json({ token, user: serializeAuthor(author) });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body ?? {};
  const normalized = String(email || '').trim().toLowerCase();
  const author = db.prepare('SELECT * FROM authors WHERE email = ?').get(normalized) as unknown as
    | AuthorRecord
    | undefined;
  if (!author || !verifyPassword(String(password || ''), author.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signToken({ sub: author.id, email: author.email, role: author.role });
  res.json({ token, user: serializeAuthor(author) });
});

router.post('/demo-switch', (req, res) => {
  const { handle } = req.body ?? {};
  const author = (
    handle
      ? db.prepare('SELECT * FROM authors WHERE handle = ?').get(String(handle))
      : db.prepare('SELECT * FROM authors LIMIT 1').get()
  ) as unknown as AuthorRecord | undefined;
  if (!author) {
    res.status(404).json({ error: 'Author not found.' });
    return;
  }
  const token = signToken({ sub: author.id, email: author.email, role: author.role });
  res.json({ token, user: serializeAuthor(author) });
});

router.get('/me', requireAuth, (req: AuthedRequest, res) => {
  const full = db.prepare('SELECT * FROM authors WHERE id = ?').get(req.user!.id) as unknown as AuthorRecord;
  res.json({ user: serializeAuthor(full) });
});

export default router;
