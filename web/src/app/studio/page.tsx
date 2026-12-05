'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileCode2, PenSquare } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { PublicationKind } from '@/lib/types';

export default function StudioPage() {
  const router = useRouter();
  const { user, demoSwitch, apiFetch } = useAuth();
  const [kind, setKind] = useState<PublicationKind>('article');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('Engineering');
  const [tags, setTags] = useState('Distributed Systems, TypeScript');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [abstract, setAbstract] = useState('');
  const [coAuthors, setCoAuthors] = useState('');
  const [venue, setVenue] = useState('');
  const [doiOrArxiv, setDoiOrArxiv] = useState('');
  const [bibtex, setBibtex] = useState('');
  const [references, setReferences] = useState('');
  const [error, setError] = useState('');

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!user) {
      setError('Please select a Demo Author account first.');
      return;
    }
    const res = await apiFetch('/publications', {
      method: 'POST',
      body: JSON.stringify({
        kind,
        title,
        subtitle,
        category: kind === 'paper' ? 'Research' : category,
        tags,
        contentMarkdown,
        abstract: kind === 'paper' ? abstract : null,
        coAuthors: kind === 'paper' ? coAuthors : '',
        venue: kind === 'paper' ? venue : 'ScholarForge Editorial',
        doiOrArxiv: kind === 'paper' ? doiOrArxiv : null,
        bibtex: kind === 'paper' ? bibtex : null,
        references: kind === 'paper' ? references : '',
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || 'Failed to publish');
      return;
    }
    router.push(`/publications/${d.slug}`);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold text-slate-900">
            <PenSquare className="h-7 w-7 text-blue-700" />
            Editorial & Research CMS Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Publish technical blog articles, structured research papers with abstracts/BibTeX, or community RFC threads.
          </p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => demoSwitch('yusuf_systems')}
            className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Sign In as Dr. Yusuf
          </button>
        )}
      </div>

      {error && <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">{error}</div>}

      <form onSubmit={handlePublish} className="mt-6 space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap gap-2">
          {(['article', 'paper', 'discussion'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`rounded-xl px-4 py-2 text-xs font-bold uppercase ${
                kind === k ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {k === 'paper' ? 'Research Paper' : k === 'article' ? 'Tech Article' : 'Community Thread'}
            </button>
          ))}
        </div>

        <input
          required
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-base font-semibold"
        />
        <input
          placeholder="Subtitle / Summary"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className="w-full rounded-xl border border-slate-200 px-4 py-2 text-sm"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            placeholder="Category (Engineering, Research, Systems, AI & ML)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Tags (comma-separated)"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        {kind === 'paper' && (
          <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-900">
              <FileCode2 className="h-4 w-4" />
              Structured Research Paper Metadata
            </p>
            <textarea
              required
              rows={3}
              placeholder="Abstract..."
              value={abstract}
              onChange={(e) => setAbstract(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                placeholder="Co-authors (comma-separated)"
                value={coAuthors}
                onChange={(e) => setCoAuthors(e.target.value)}
                className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
              />
              <input
                placeholder="Venue / Preprint (e.g. NeurIPS 2026)"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <input
              placeholder="DOI or arXiv ID (e.g. arXiv:2606.01120)"
              value={doiOrArxiv}
              onChange={(e) => setDoiOrArxiv(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              placeholder="BibTeX entry (optional)"
              value={bibtex}
              onChange={(e) => setBibtex(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 font-mono text-xs"
            />
            <textarea
              rows={2}
              placeholder="References (one per line)"
              value={references}
              onChange={(e) => setReferences(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs"
            />
          </div>
        )}

        <textarea
          required
          rows={10}
          placeholder="Write your full article, paper sections, or technical notes (Markdown supported)..."
          value={contentMarkdown}
          onChange={(e) => setContentMarkdown(e.target.value)}
          className="w-full rounded-xl border border-slate-200 p-4 font-mono text-sm"
        />

        <button
          type="submit"
          className="w-full rounded-xl bg-blue-700 py-3 text-sm font-bold text-white hover:bg-blue-800"
        >
          Publish to ScholarForge
        </button>
      </form>
    </div>
  );
}
