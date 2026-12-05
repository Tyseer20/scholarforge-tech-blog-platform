import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import type { PublicationItem } from '@/lib/types';
import {
  getAuthAuthor,
  hashNewPassword,
  readStore,
  sanitizeAuthor,
  signToken,
  verifyPassword,
  writeStore,
} from '@/lib/server-store';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function proxyIfConfigured(req: NextRequest, pathParts: string[]) {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) return null;
  const target = `${backendUrl.replace(/\/$/, '')}/api/${pathParts.join('/')}${req.nextUrl.search}`;
  const headers: Record<string, string> = {};
  const auth = req.headers.get('authorization');
  if (auth) headers['authorization'] = auth;
  const ct = req.headers.get('content-type');
  if (ct) headers['content-type'] = ct;
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.text();
  const res = await fetch(target, { method: req.method, headers, body });
  return new NextResponse(await res.text(), {
    status: res.status,
    headers: { 'content-type': res.headers.get('content-type') || 'application/json' },
  });
}

async function handle(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const proxied = await proxyIfConfigured(req, path);
  if (proxied) return proxied;

  const route = path.join('/');
  const method = req.method;
  const store = readStore();
  const user = getAuthAuthor(req.headers.get('authorization'));

  if (method === 'GET' && route === 'health') {
    return NextResponse.json({ status: 'ok', service: 'scholarforge-web-api', count: store.publications.length });
  }

  if (method === 'POST' && route === 'auth/login') {
    const body = await req.json();
    const found = store.authors.find((a) => a.email.toLowerCase() === String(body.email || '').trim().toLowerCase());
    if (!found || !verifyPassword(String(body.password || ''), found.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }
    return NextResponse.json({ token: signToken(found), user: sanitizeAuthor(found) });
  }

  if (method === 'POST' && route === 'auth/register') {
    const body = await req.json();
    if (!body.name || !body.email || !body.password) {
      return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
    }
    const email = String(body.email).trim().toLowerCase();
    if (store.authors.some((a) => a.email.toLowerCase() === email)) {
      return NextResponse.json({ error: 'Email already registered.' }, { status: 409 });
    }
    const id = `auth-${crypto.randomUUID().slice(0, 8)}`;
    const created = {
      id,
      name: String(body.name).trim(),
      email,
      passwordHash: hashNewPassword(String(body.password)),
      handle: String(body.handle || body.name).toLowerCase().replace(/[^a-z0-9]+/g, '_'),
      affiliation: String(body.affiliation || 'Independent Researcher').trim(),
      role: String(body.role || 'researcher'),
      bio: String(body.bio || 'Publishing articles & research notes on ScholarForge.').trim(),
      expertise: String(body.expertise || 'Systems,Research')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      orcid: body.orcid || null,
      avatarInitials: initials(String(body.name)),
      createdAt: new Date().toISOString(),
    };
    store.authors.push(created);
    writeStore(store);
    return NextResponse.json({ token: signToken(created), user: sanitizeAuthor(created) }, { status: 201 });
  }

  if (method === 'POST' && route === 'auth/demo-switch') {
    const body = await req.json();
    const found = (body.handle ? store.authors.find((a) => a.handle === body.handle) : store.authors[0]) || store.authors[0];
    return NextResponse.json({ token: signToken(found), user: sanitizeAuthor(found) });
  }

  if (method === 'GET' && route === 'auth/me') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    return NextResponse.json({ user });
  }

  if (method === 'GET' && route === 'publications/tags') {
    const counts = new Map<string, number>();
    store.publications.forEach((p) => p.tags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1)));
    const tags = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    return NextResponse.json({ tags });
  }

  if (method === 'GET' && route === 'publications') {
    const sp = req.nextUrl.searchParams;
    const feed = sp.get('feed') || 'latest';
    const kind = sp.get('kind') || 'all';
    const tag = (sp.get('tag') || 'all').toLowerCase();
    const q = (sp.get('q') || '').trim().toLowerCase();
    const bookmarkedOnly = sp.get('bookmarkedOnly') === 'true';

    const bmSet = new Set(user ? store.bookmarks.filter((b) => b.userId === user.id).map((b) => b.pubId) : []);
    const upSet = new Set(user ? store.upvotes.filter((u) => u.userId === user.id).map((u) => u.pubId) : []);

    let list = store.publications
      .map((p) => ({
        ...p,
        commentsCount: store.comments.filter((c) => c.publicationId === p.id).length,
        bookmarked: bmSet.has(p.id),
        upvoted: upSet.has(p.id),
      }))
      .filter((p) => {
        if (kind !== 'all' && p.kind !== kind) return false;
        if (kind === 'all' && feed === 'research' && p.kind !== 'paper') return false;
        if (kind === 'all' && feed === 'engineering' && p.category !== 'Engineering' && p.category !== 'Systems')
          return false;
        if (tag !== 'all' && !p.tags.some((t) => t.toLowerCase() === tag)) return false;
        if (q && !`${p.title} ${p.subtitle} ${p.contentMarkdown} ${p.tags.join(' ')}`.toLowerCase().includes(q))
          return false;
        if (bookmarkedOnly && !p.bookmarked) return false;
        return true;
      });

    if (feed === 'trending') {
      list = list.sort((a, b) => b.upvotesCount - a.upvotesCount);
    }
    return NextResponse.json({ publications: list });
  }

  if (method === 'POST' && route === 'publications') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    if (!body.title || !body.contentMarkdown) {
      return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 });
    }
    const kind = ['article', 'paper', 'discussion'].includes(body.kind) ? body.kind : 'article';
    const id = `pub-${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${String(body.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50)}-${crypto.randomBytes(2).toString('hex')}`;
    const words = String(body.contentMarkdown).trim().split(/\s+/).length;
    const pub: PublicationItem = {
      id,
      slug,
      kind,
      authorId: user.id,
      title: String(body.title).trim(),
      subtitle: String(body.subtitle || 'Technical publication on ScholarForge').trim(),
      category: String(body.category || (kind === 'paper' ? 'Research' : 'Engineering')).trim(),
      tags: String(body.tags || 'Engineering')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      coverImage:
        kind === 'paper'
          ? '/images/research-lab.jpg'
          : kind === 'discussion'
            ? '/images/tech-community.jpg'
            : '/images/systems-architecture.jpg',
      readingTimeMin: Math.max(2, Math.ceil(words / 180)),
      contentMarkdown: String(body.contentMarkdown).trim(),
      blocks: Array.isArray(body.blocks) ? body.blocks : [],
      abstract: body.abstract ? String(body.abstract).trim() : null,
      coAuthors: body.coAuthors
        ? String(body.coAuthors)
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [],
      venue: body.venue ? String(body.venue).trim() : null,
      publishedYear: Number(body.publishedYear) || new Date().getFullYear(),
      doiOrArxiv: body.doiOrArxiv ? String(body.doiOrArxiv).trim() : null,
      bibtex: body.bibtex ? String(body.bibtex).trim() : null,
      references: body.references
        ? String(body.references)
            .split('\n')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [],
      upvotesCount: 1,
      viewsCount: 1,
      commentsCount: 0,
      isFeatured: false,
      createdAt: new Date().toISOString(),
      author: user,
    };
    store.publications.unshift(pub);
    writeStore(store);
    return NextResponse.json({ id, slug, message: 'Publication created successfully.' }, { status: 201 });
  }

  if (path[0] === 'publications' && path.length === 2 && method === 'GET') {
    const key = path[1];
    const pub = store.publications.find((p) => p.slug === key || p.id === key);
    if (!pub) return NextResponse.json({ error: 'Publication not found.' }, { status: 404 });
    pub.viewsCount += 1;
    writeStore(store);
    const comments = store.comments.filter((c) => c.publicationId === pub.id);
    return NextResponse.json({
      publication: {
        ...pub,
        commentsCount: comments.length,
        bookmarked: user ? store.bookmarks.some((b) => b.userId === user.id && b.pubId === pub.id) : false,
        upvoted: user ? store.upvotes.some((u) => u.userId === user.id && u.pubId === pub.id) : false,
      },
      comments,
    });
  }

  if (path[0] === 'community' && path[2] === 'comments' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const body = await req.json();
    const id = `cmt-${crypto.randomUUID().slice(0, 8)}`;
    store.comments.push({
      id,
      publicationId: path[1],
      authorId: user.id,
      parentId: body.parentId || null,
      body: String(body.body || '').trim(),
      upvotesCount: 1,
      createdAt: new Date().toISOString(),
      authorName: user.name,
      authorHandle: user.handle,
      authorAffiliation: user.affiliation,
      authorInitials: user.avatarInitials,
    });
    writeStore(store);
    return NextResponse.json({ id, message: 'Comment posted.' }, { status: 201 });
  }

  if (path[0] === 'community' && path[2] === 'upvote' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const pub = store.publications.find((p) => p.id === path[1]);
    if (!pub) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
    const idx = store.upvotes.findIndex((u) => u.userId === user.id && u.pubId === pub.id);
    if (idx >= 0) {
      store.upvotes.splice(idx, 1);
      pub.upvotesCount = Math.max(0, pub.upvotesCount - 1);
      writeStore(store);
      return NextResponse.json({ upvoted: false, upvotesCount: pub.upvotesCount });
    }
    store.upvotes.push({ userId: user.id, pubId: pub.id });
    pub.upvotesCount += 1;
    writeStore(store);
    return NextResponse.json({ upvoted: true, upvotesCount: pub.upvotesCount });
  }

  if (path[0] === 'community' && path[2] === 'bookmark' && method === 'POST') {
    if (!user) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    const idx = store.bookmarks.findIndex((b) => b.userId === user.id && b.pubId === path[1]);
    if (idx >= 0) {
      store.bookmarks.splice(idx, 1);
      writeStore(store);
      return NextResponse.json({ bookmarked: false });
    }
    store.bookmarks.push({ userId: user.id, pubId: path[1] });
    writeStore(store);
    return NextResponse.json({ bookmarked: true });
  }

  if (method === 'GET' && route === 'authors') {
    const authors = store.authors.map((a) => ({
      ...sanitizeAuthor(a),
      publicationsCount: store.publications.filter((p) => p.authorId === a.id).length,
      totalUpvotes: store.publications.filter((p) => p.authorId === a.id).reduce((s, p) => s + p.upvotesCount, 0),
    }));
    return NextResponse.json({ authors });
  }

  if (path[0] === 'authors' && path.length === 2 && method === 'GET') {
    const author = store.authors.find((a) => a.id === path[1] || a.handle === path[1]);
    if (!author) return NextResponse.json({ error: 'Author not found.' }, { status: 404 });
    const pubs = store.publications.filter((p) => p.authorId === author.id);
    return NextResponse.json({ author: sanitizeAuthor(author), publications: pubs });
  }

  return NextResponse.json({ error: `Unknown route ${method} /api/${route}` }, { status: 404 });
}

export async function GET(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(req, context);
}
export async function POST(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(req, context);
}
export async function PATCH(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(req, context);
}
