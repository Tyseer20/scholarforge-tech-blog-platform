'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, BookOpen, FileCode2, MessageSquare } from 'lucide-react';
import type { PublicationItem } from '@/lib/types';

export default function PapersHubPage() {
  const [papers, setPapers] = useState<PublicationItem[]>([]);

  useEffect(() => {
    fetch('/api/publications?kind=paper')
      .then((r) => r.json())
      .then((d) => setPapers(d.publications || []));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-indigo-200 bg-white p-8 shadow-xs sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
            <FileCode2 className="h-3.5 w-3.5" />
            Research Papers & Technical Notes Hub
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900">Peer-Reviewed Systems & AI Preprints</h1>
          <p className="mt-1 text-sm text-slate-600">
            Structured abstracts, co-author affiliations, DOI/arXiv identifiers, BibTeX export, and reproducible sections.
          </p>
        </div>
        <Link href="/studio" className="shrink-0 rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-800">
          Submit Research Paper
        </Link>
      </div>

      <div className="mt-8 space-y-5">
        {papers.map((p) => (
          <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono font-bold text-indigo-700">{p.venue || 'Preprint'} · {p.doiOrArxiv}</span>
              <span className="text-slate-500">{p.publishedYear} · {p.readingTimeMin} min read</span>
            </div>
            <Link href={`/publications/${p.slug}`} className="mt-2 block text-xl font-extrabold text-slate-900 hover:text-blue-700">
              {p.title}
            </Link>
            <p className="mt-1 text-xs font-semibold text-slate-600">
              Authors: {p.coAuthors.length ? p.coAuthors.join(', ') : p.author.name}
            </p>
            {p.abstract && (
              <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                <span className="font-bold text-slate-900">Abstract: </span>
                {p.abstract}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <span key={t} className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                    {t}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1"><ArrowUp className="h-3.5 w-3.5" /> {p.upvotesCount}</span>
                <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {p.commentsCount}</span>
                <Link href={`/publications/${p.slug}`} className="inline-flex items-center gap-1 text-indigo-700 hover:underline">
                  <BookOpen className="h-3.5 w-3.5" /> Read Paper →
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
