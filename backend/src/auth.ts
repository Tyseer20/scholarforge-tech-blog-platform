import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db, parseJson } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'scholarforge-dev-secret-2026';

export interface AuthorRecord {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  handle: string;
  affiliation: string;
  role: string;
  bio: string;
  expertise_json: string;
  orcid: string | null;
  avatar_initials: string;
  created_at: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(derived, 'hex'));
}

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function signToken(payload: { sub: string; email: string; role: string }): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 604800 }));
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string): { sub: string; email: string; role: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expected = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${h}.${b}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  if (s.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected))) return null;
  try {
    const pad = b.length % 4;
    const decoded = JSON.parse(
      Buffer.from(b + (pad ? '='.repeat(4 - pad) : '').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')
    );
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function serializeAuthor(a: AuthorRecord) {
  return {
    id: a.id,
    name: a.name,
    email: a.email,
    handle: a.handle,
    affiliation: a.affiliation,
    role: a.role,
    bio: a.bio,
    expertise: parseJson<string[]>(a.expertise_json, []),
    orcid: a.orcid,
    avatarInitials: a.avatar_initials,
    createdAt: a.created_at,
  };
}

export interface AuthedRequest extends Request {
  user?: Omit<AuthorRecord, 'password_hash'>;
}

export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7).trim());
    if (payload) {
      const row = db.prepare('SELECT * FROM authors WHERE id = ?').get(payload.sub) as unknown as
        | AuthorRecord
        | undefined;
      if (row) {
        const { password_hash: _, ...rest } = row;
        req.user = rest;
      }
    }
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  optionalAuth(req, res, () => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    next();
  });
}
