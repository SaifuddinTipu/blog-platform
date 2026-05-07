import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  coverImage?: string;
  author?: { name: string };
  publishedAt?: string;
  views?: number;
  tags?: { name: string }[];
  category?: { name: string };
}

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
      {post.coverImage && (
        <img src={post.coverImage} alt={post.title} className="w-full h-48 object-cover" />
      )}
      <div className="p-5">
        {post.category && (
          <span className="text-xs font-semibold uppercase text-blue-600 tracking-wide">{post.category.name}</span>
        )}
        <h2 className="mt-1 text-lg font-bold text-gray-900 leading-tight line-clamp-2">
          <Link href={`/posts/${post.slug}`} className="hover:text-blue-600 transition-colors">
            {post.title}
          </Link>
        </h2>
        {post.excerpt && <p className="mt-2 text-sm text-gray-600 line-clamp-3">{post.excerpt}</p>}
        <div className="mt-3 flex items-center justify-between text-xs text-gray-500">
          <span>{post.author?.name}</span>
          {post.publishedAt && <span>{formatDistanceToNow(new Date(post.publishedAt), { addSuffix: true })}</span>}
        </div>
        {post.tags?.length ? (
          <div className="mt-3 flex flex-wrap gap-1">
            {post.tags.map((t) => (
              <span key={t.name} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">{t.name}</span>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}
