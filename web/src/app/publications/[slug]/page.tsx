'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowUp, Bookmark, Check, Copy, FileCode2, MessageSquare, Send } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import type { CommentItem, PublicationItem } from '@/lib/types';

export default function PublicationDetailPage() {
  const params = useParams<{ slug: string }>();
  const { user, apiFetch } = useAuth();
  const [pub, setPub] = useState<PublicationItem | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentBody, setCommentBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [copiedBib, setCopiedBib] = useState(false);
  const [notice, setNotice] = useState('');

  const loadPub = useCallback(async () => {
    const res = await apiFetch(`/publications/${params.slug}`);
    if (res.ok) {
      const d = await res.json();
      setPub(d.publication);
      setComments(d.comments || []);
    }
  }, [apiFetch, params.slug]);

  useEffect(() => {
    loadPub();
  }, [loadPub]);

  const handleUpvote = async () => {
    if (!pub || !user) return setNotice('Switch to an Author in the top bar to upvote.');
    const res = await apiFetch(`/community/${pub.id}/upvote`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      setPub({ ...pub, upvoted: d.upvoted, upvotesCount: d.upvotesCount });
    }
  };

  const handleBookmark = async () => {
    if (!pub || !user) return setNotice('Switch to an Author in the top bar to bookmark.');
    const res = await apiFetch(`/community/${pub.id}/bookmark`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      setPub({ ...pub, bookmarked: d.bookmarked });
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pub) return;
    if (!user) return setNotice('Switch to an Author in the top bar to join the discussion.');
    const res = await apiFetch(`/community/${pub.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body: commentBody, parentId: replyTo }),
    });
    if (res.ok) {
      setCommentBody('');
      setReplyTo(null);
      loadPub();
    }
  };

  const copyBibtex = () => {
    if (!pub?.bibtex) return;
    navigator.clipboard.writeText(pub.bibtex);
    setCopiedBib(true);
    setTimeout(() => setCopiedBib(false), 2000);
  };

  if (!pub) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-500">Loading publication...</div>;
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" />
        Back to Feed
      </Link>

      <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 font-bold uppercase text-blue-800">
            <FileCode2 className="h-3.5 w-3.5" />
            {pub.kind === 'paper' ? 'Research Paper' : pub.kind} · {pub.category}
          </span>
          <span className="text-slate-500">
            {pub.readingTimeMin} min read · {pub.viewsCount.toLocaleString()} views
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{pub.title}</h1>
        <p className="mt-2 text-base text-slate-600 sm:text-lg">{pub.subtitle}</p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-y border-slate-100 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
              {pub.author.avatarInitials}
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">{pub.author.name}</p>
              <p className="text-xs text-slate-500">
                {pub.author.affiliation} {pub.author.orcid ? `· ORCID ${pub.author.orcid}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUpvote}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                pub.upvoted ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-700'
              }`}
            >
              <ArrowUp className="h-4 w-4" />
              Upvote ({pub.upvotesCount})
            </button>
            <button
              type="button"
              onClick={handleBookmark}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
                pub.bookmarked ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-slate-200 text-slate-700'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              {pub.bookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>
        </div>

        {notice && <div className="mt-4 rounded-xl bg-blue-50 p-3 text-xs font-semibold text-blue-800">{notice}</div>}

        <img src={pub.coverImage} alt={pub.title} className="mt-6 h-64 w-full rounded-2xl object-cover" />

        {/* Research Paper Structured Metadata & Abstract */}
        {pub.kind === 'paper' && (
          <div className="mt-6 space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-5">
            {pub.coAuthors.length > 0 && (
              <p className="text-xs text-slate-700">
                <span className="font-bold text-slate-900">Authors: </span>
                {pub.coAuthors.join(', ')}
              </p>
            )}
            {(pub.venue || pub.doiOrArxiv) && (
              <p className="font-mono text-xs font-semibold text-indigo-800">
                {pub.venue} {pub.doiOrArxiv ? `· ${pub.doiOrArxiv}` : ''}
              </p>
            )}
            {pub.abstract && (
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-900">Abstract</h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-800">{pub.abstract}</p>
              </div>
            )}
            {pub.bibtex && (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">BibTeX Citation</span>
                  <button
                    type="button"
                    onClick={copyBibtex}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-800 border border-indigo-200"
                  >
                    {copiedBib ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedBib ? 'Copied' : 'Copy BibTeX'}
                  </button>
                </div>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100">{pub.bibtex}</pre>
              </div>
            )}
          </div>
        )}

        {/* Structured Blocks + Markdown Body */}
        <div className="prose-editorial mt-7">
          {pub.blocks.length > 0 ? (
            pub.blocks.map((blk, i) => {
              if (blk.type === 'heading') return <h2 key={i}>{blk.text}</h2>;
              if (blk.type === 'code') return <pre key={i}><code>{blk.text}</code></pre>;
              if (blk.type === 'callout') {
                return (
                  <div key={i} className="my-4 rounded-xl border-l-4 border-blue-600 bg-blue-50/70 p-4 text-sm font-medium text-blue-950">
                    {blk.text}
                  </div>
                );
              }
              return <p key={i}>{blk.text}</p>;
            })
          ) : (
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{pub.contentMarkdown}</div>
          )}
        </div>

        {/* References */}
        {pub.references.length > 0 && (
          <div className="mt-8 border-t border-slate-200 pt-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">References</h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs text-slate-700">
              {pub.references.map((ref, idx) => (
                <li key={idx}>{ref}</li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Community Discussion & Peer Review */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <MessageSquare className="h-5 w-5 text-blue-700" />
          Peer Discussion & Comments ({comments.length})
        </h2>

        <form onSubmit={submitComment} className="mt-4 space-y-2">
          {replyTo && (
            <div className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-1.5 text-xs">
              <span>Replying to comment</span>
              <button type="button" onClick={() => setReplyTo(null)} className="font-bold text-blue-700">
                Cancel
              </button>
            </div>
          )}
          <textarea
            required
            rows={3}
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Share technical feedback, reproducibility notes, or follow-up questions..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Send className="h-3.5 w-3.5" />
            Post Comment
          </button>
        </form>

        <div className="mt-6 space-y-3">
          {comments.map((c) => (
            <div
              key={c.id}
              className={`rounded-2xl border border-slate-200 p-4 ${c.parentId ? 'ml-6 bg-slate-50' : 'bg-white'}`}
            >
              <div className="flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900">{c.authorName}</span>
                  <span className="text-slate-500"> · {c.authorAffiliation}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setReplyTo(c.id)}
                  className="font-semibold text-blue-700 hover:underline"
                >
                  Reply
                </button>
              </div>
              <p className="mt-2 text-sm text-slate-700">{c.body}</p>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
