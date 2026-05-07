'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3002';

function getToken() {
  return typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
}

function ToolbarButton({ onClick, children, title }: { onClick: () => void; children: React.ReactNode; title: string }) {
  return (
    <button type="button" onClick={onClick} title={title}
      className="px-2 py-1 text-sm border rounded hover:bg-gray-100 transition-colors">
      {children}
    </button>
  );
}

export default function NewPostPage() {
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('unsaved');
  const [postId, setPostId] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Image,
      Placeholder.configure({ placeholder: 'Write your post content here…' }),
    ],
  });

  const save = useCallback(async () => {
    if (!title.trim()) return;
    setSaveStatus('saving');
    const token = getToken();
    const body = { title, excerpt, content: editor?.getHTML() ?? '', status };

    try {
      if (postId) {
        await fetch(`${API_URL}/posts/${postId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(body),
        });
      } else {
        const res = await fetch(`${API_URL}/posts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        setPostId(data.id);
      }
      setSaveStatus('saved');
    } catch {
      setSaveStatus('unsaved');
    }
  }, [title, excerpt, editor, status, postId]);

  useEffect(() => {
    if (!editor) return;
    const handler = () => {
      setSaveStatus('unsaved');
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(save, 30000);
    };
    editor.on('update', handler);
    return () => { editor.off('update', handler); };
  }, [editor, save]);

  const publish = async () => {
    if (!postId) { await save(); return; }
    const token = getToken();
    await fetch(`${API_URL}/posts/${postId}/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    setStatus('published');
    setSaveStatus('saved');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-6 py-3 flex items-center justify-between">
        <h1 className="font-semibold text-gray-800">New Post</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            {saveStatus === 'saved' ? '✓ Saved' : saveStatus === 'saving' ? 'Saving…' : 'Unsaved changes'}
          </span>
          <button onClick={save} className="border px-3 py-1.5 rounded text-sm font-medium hover:bg-gray-50">Save draft</button>
          <button onClick={publish} className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-blue-700">Publish</button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto py-8 px-4 flex gap-6">
        <div className="flex-1">
          <input
            className="w-full text-3xl font-bold border-none outline-none bg-transparent placeholder-gray-300 mb-4"
            placeholder="Post title…"
            value={title}
            onChange={(e) => { setTitle(e.target.value); setSaveStatus('unsaved'); }}
          />
          <div className="flex flex-wrap gap-1 mb-3 p-2 bg-white border rounded-lg">
            <ToolbarButton onClick={() => editor?.chain().focus().toggleBold().run()} title="Bold"><strong>B</strong></ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleItalic().run()} title="Italic"><em>I</em></ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} title="H1">H1</ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} title="H2">H2</ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleBulletList().run()} title="Bullet list">• List</ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleOrderedList().run()} title="Numbered list">1. List</ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleBlockquote().run()} title="Blockquote">&ldquo;</ToolbarButton>
            <ToolbarButton onClick={() => editor?.chain().focus().toggleCodeBlock().run()} title="Code block">&lt;/&gt;</ToolbarButton>
          </div>
          <div className="bg-white border rounded-lg min-h-96 p-4">
            <EditorContent editor={editor} className="prose max-w-none min-h-80 focus:outline-none" />
          </div>
        </div>

        <aside className="w-64 flex-shrink-0 space-y-4">
          <div className="bg-white border rounded-lg p-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full border rounded px-2 py-1.5 text-sm"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </div>
          <div className="bg-white border rounded-lg p-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Excerpt</label>
            <textarea
              className="w-full border rounded px-2 py-1.5 text-sm resize-none"
              rows={4}
              placeholder="Short description…"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
