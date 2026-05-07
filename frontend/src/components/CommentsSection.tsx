'use client';

import { useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3002';

interface Comment {
  id: string;
  content: string;
  deletedAt: string | null;
  createdAt: string;
  user?: { name: string };
}

export function CommentsSection({ slug }: { slug: string }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/posts/${slug}/comments`)
      .then((r) => r.json())
      .then((data) => setComments(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, [slug]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token) { alert('Please log in to comment'); return; }
    const res = await fetch(`${API_URL}/posts/${slug}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      const comment = await res.json();
      setComments((prev) => [...prev, comment]);
      setContent('');
    }
  };

  return (
    <section className="mt-12">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Comments ({comments.length})</h2>
      <div className="space-y-4 mb-8">
        {comments.map((c) => (
          <div key={c.id} className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-sm text-gray-800">{c.user?.name ?? 'Anonymous'}</span>
              <span className="text-xs text-gray-500">{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
            </div>
            {c.deletedAt ? <em className="text-gray-400 text-sm">(deleted)</em> : <p className="text-gray-700 text-sm">{c.content}</p>}
          </div>
        ))}
        {!comments.length && <p className="text-gray-500 text-sm">No comments yet. Be the first!</p>}
      </div>
      <form onSubmit={submit} className="space-y-3">
        <textarea
          className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          rows={3}
          placeholder="Write a comment…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
          Post Comment
        </button>
      </form>
    </section>
  );
}
