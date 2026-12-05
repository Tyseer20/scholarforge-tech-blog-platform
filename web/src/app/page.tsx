'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Bookmark, BookOpen, Clock, FileText, Flame, MessageSquare, Search, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { PublicationItem } from '@/lib/types';

const FEEDS = [
  { id: 'trending', label: 'Trending', icon: Flame },
  { id: 'latest', label: 'Latest', icon: Clock },
  { id: 'research', label: 'Research Papers', icon: FileText },
  { id: 'engineering', label: 'Engineering', icon: Sparkles },
];

export default function HomePage() {
  const { user, apiFetch, demoSwitch } = useAuth();
  const [feed, setFeed] = useState('trending');
  const [tag, setTag] = useState('all');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<PublicationItem[]>([]);
  const [tags, setTags] = useState<{ name: string; count: number }[]>([]);
  const [notice, setNotice] = useState('');

  const loadFeed = useCallback(async () => {
    const params = new URLSearchParams({ feed });
    if (tag !== 'all') params.set('tag', tag);
    if (q.trim()) params.set('q', q.trim());

    const [pRes, tRes] = await Promise.all([
      apiFetch(`/publications?${params.toString()}`),
      apiFetch('/publications/tags'),
    ]);
    const [pData, tData] = await Promise.all([pRes.json(), tRes.json()]);
    setItems(pData.publications || []);
    setTags(tData.tags || []);
  }, [apiFetch, feed, tag, q]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const toggleUpvote = async (pubId: string) => {
    if (!user) return setNotice('Switch to an Author account in the header to upvote or bookmark.');
    const res = await apiFetch(`/community/${pubId}/upvote`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      setItems((prev) =>
        prev.map((p) => (p.id === pubId ? { ...p, upvoted: d.upvoted, upvotesCount: d.upvotesCount } : p))
      );
    }
  };

  const toggleBookmark = async (pubId: string) => {
    if (!user) return setNotice('Switch to an Author account in the header to save bookmarks.');
    const res = await apiFetch(`/community/${pubId}/bookmark`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      setItems((prev) => prev.map((p) => (p.id === pubId ? { ...p, bookmarked: d.bookmarked } : p)));
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Hero */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
        <div className="grid items-center lg:grid-cols-12">
          <div className="p-8 lg:col-span-7 lg:p-10">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
              <BookOpen className="h-3.5 w-3.5" />
              Global Technical CMS · Research Papers · Community
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Deep engineering writing & peer-reviewed systems research in one place.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Publish structured research papers with abstracts, preprints, and BibTeX citations alongside crisp
              technical blog posts and architectural RFC discussions.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/studio"
                className="rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Open CMS Studio
              </Link>
              <Link
                href="/papers"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Browse Research Hub
              </Link>
              {!user && (
                <button
                  type="button"
                  onClick={() => demoSwitch('yusuf_systems')}
                  className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
                >
                  Quick Demo Login (Dr. Yusuf)
                </button>
              )}
            </div>
          </div>
          <div className="h-64 lg:col-span-5 lg:h-full">
            <img src="/images/research-lab.jpg" alt="Research workspace" className="h-full w-full object-cover" />
          </div>
        </div>
      </div>

      {notice && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-900">
          {notice}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Main Feed */}
        <div className="lg:col-span-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {FEEDS.map((f) => {
                const Icon = f.icon;
                const active = feed === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFeed(f.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      active ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {f.label}
                  </button>
                );
              })}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search papers, posts..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                      {item.author.avatarInitials}
                    </span>
                    <div>
                      <span className="font-bold text-slate-900">{item.author.name}</span>
                      <span className="text-slate-500"> · {item.author.affiliation}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        item.kind === 'paper'
                          ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                          : item.kind === 'discussion'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-blue-50 text-blue-800 border border-blue-200'
                      }`}
                    >
                      {item.kind === 'paper' ? 'Research Paper' : item.kind}
                    </span>
                    <span className="text-slate-500">{item.readingTimeMin} min read</span>
                  </div>
                </div>

                <Link href={`/publications/${item.slug}`} className="mt-3 block">
                  <h2 className="text-xl font-extrabold tracking-tight text-slate-900 hover:text-blue-700">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{item.subtitle}</p>
                </Link>

                {item.abstract && (
                  <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                    <span className="font-bold text-slate-900">Abstract: </span>
                    {item.abstract}
                  </p>
                )}

                {item.doiOrArxiv && (
                  <p className="mt-2 font-mono text-[11px] font-semibold text-indigo-700">
                    {item.venue} · {item.doiOrArxiv}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTag(t === tag ? 'all' : t)}
                        className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-800"
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleUpvote(item.id)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${
                        item.upvoted
                          ? 'border-blue-300 bg-blue-50 text-blue-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                      {item.upvotesCount}
                    </button>
                    <Link
                      href={`/publications/${item.slug}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      {item.commentsCount}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(item.id)}
                      className={`rounded-lg border p-1.5 ${
                        item.bookmarked
                          ? 'border-amber-300 bg-amber-50 text-amber-700'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Topic Channels Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Topic Channels</h2>
              {tag !== 'all' && (
                <button type="button" onClick={() => setTag('all')} className="text-xs font-semibold text-blue-700">
                  Clear
                </button>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {tags.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setTag(tag === t.name ? 'all' : t.name)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    tag === t.name
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.name} ({t.count})
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <img src="/images/tech-community.jpg" alt="Tech community campus" className="h-36 w-full object-cover" />
            <div className="p-5">
              <h2 className="text-sm font-bold text-slate-900">Contribute to ScholarForge</h2>
              <p className="mt-1 text-xs text-slate-600">
                Draft long-form engineering essays or submit structured research preprints with citations and BibTeX.
              </p>
              <Link
                href="/studio"
                className="mt-3 block rounded-xl bg-slate-900 py-2 text-center text-xs font-semibold text-white hover:bg-slate-800"
              >
                Write Article or Paper
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
