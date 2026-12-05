'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, MessageSquare, Users } from 'lucide-react';
import type { AuthorProfile, PublicationItem } from '@/lib/types';

export default function CommunityPage() {
  const [discussions, setDiscussions] = useState<PublicationItem[]>([]);
  const [authors, setAuthors] = useState<AuthorProfile[]>([]);

  useEffect(() => {
    Promise.all([
      fetch('/api/publications?kind=discussion').then((r) => r.json()),
      fetch('/api/authors').then((r) => r.json()),
    ]).then(([dData, aData]) => {
      setDiscussions(dData.publications || []);
      setAuthors(aData.authors || []);
    });
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Tech Community & RFC Discussions</h1>
              <p className="mt-1 text-sm text-slate-600">Architectural debates, artifact standards, and peer notes.</p>
            </div>
            <Link href="/studio" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
              Start Discussion
            </Link>
          </div>

          {discussions.map((d) => (
            <Link
              key={d.id}
              href={`/publications/${d.slug}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300"
            >
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                {d.category} Thread
              </span>
              <h2 className="mt-2 text-lg font-bold text-slate-900">{d.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{d.subtitle}</p>
              <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                <span>By {d.author.name}</span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" /> {d.commentsCount} replies
                </span>
                <span>{d.upvotesCount} upvotes</span>
              </div>
            </Link>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Users className="h-5 w-5 text-blue-700" />
            Researchers & Contributing Authors
          </h2>
          {authors.map((a) => (
            <div key={a.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">
                  {a.avatarInitials}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{a.name}</h3>
                  <p className="text-xs text-slate-500">@{a.handle} · {a.affiliation}</p>
                </div>
              </div>
              {a.bio && <p className="mt-3 text-xs leading-relaxed text-slate-600">{a.bio}</p>}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(a.expertise || []).map((e) => (
                  <span key={e} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {e}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-4 border-t border-slate-100 pt-2.5 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-blue-700" /> {a.publicationsCount || 0} publications
                </span>
                <span>{a.totalUpvotes || 0} upvotes</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
