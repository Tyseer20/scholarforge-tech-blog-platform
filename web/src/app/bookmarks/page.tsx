'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { PublicationItem } from '@/lib/types';

export default function BookmarksPage() {
  const { user, apiFetch, demoSwitch } = useAuth();
  const [items, setItems] = useState<PublicationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    apiFetch('/publications?bookmarkedOnly=true')
      .then((r) => r.json())
      .then((d) => setItems(d.publications || []));
  }, [user, apiFetch]);

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Bookmark className="mx-auto h-10 w-10 text-blue-700" />
        <h1 className="mt-3 text-2xl font-bold text-slate-900">Your Saved Reading List</h1>
        <p className="mt-2 text-sm text-slate-600">Switch to an author account to view your bookmarked articles and papers.</p>
        <button
          type="button"
          onClick={() => demoSwitch('yusuf_systems')}
          className="mt-5 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white"
        >
          Open Demo Reading List (Dr. Yusuf)
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-extrabold text-slate-900">Saved Reading List ({items.length})</h1>
      <div className="mt-6 space-y-4">
        {items.map((p) => (
          <Link
            key={p.id}
            href={`/publications/${p.slug}`}
            className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300"
          >
            <span className="text-xs font-bold uppercase text-blue-700">{p.kind} · {p.readingTimeMin} min</span>
            <h2 className="mt-1 text-lg font-bold text-slate-900">{p.title}</h2>
            <p className="mt-1 text-sm text-slate-600">{p.subtitle}</p>
          </Link>
        ))}
        {items.length === 0 && (
          <p className="text-sm text-slate-500">No bookmarks yet. Bookmark any article or paper from the feed.</p>
        )}
      </div>
    </div>
  );
}
