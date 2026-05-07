import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import { fetchPostBySlug, fetchAllSlugs } from '../../../lib/api';
import { CommentsSection } from '../../../components/CommentsSection';
import type { Metadata } from 'next';

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    const slugs = await fetchAllSlugs();
    return slugs.map((slug: string) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await fetchPostBySlug(slug);
  if (!post) return { title: 'Post not found' };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: post.coverImage ? [post.coverImage] : [],
    },
    twitter: { card: 'summary_large_image' },
  };
}

function estimateReadTime(content: string) {
  const words = content?.split(/\s+/).length ?? 0;
  return Math.max(1, Math.ceil(words / 200));
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await fetchPostBySlug(slug);
  if (!post) notFound();

  return (
    <article className="max-w-3xl mx-auto px-4 py-12">
      {post.category && (
        <span className="text-xs font-semibold uppercase text-blue-600 tracking-wide">{post.category.name}</span>
      )}
      <h1 className="mt-2 text-4xl font-bold text-gray-900 leading-tight">{post.title}</h1>

      <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
            {post.author?.name?.[0]?.toUpperCase()}
          </div>
          <span className="font-medium text-gray-700">{post.author?.name}</span>
        </div>
        <span>·</span>
        {post.publishedAt && <span>{formatDistanceToNow(new Date(post.publishedAt), { addSuffix: true })}</span>}
        <span>·</span>
        <span>{estimateReadTime(post.content)} min read</span>
        <span>·</span>
        <span>{post.views} views</span>
      </div>

      {post.tags?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {post.tags.map((t: any) => (
            <span key={t.id} className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">{t.name}</span>
          ))}
        </div>
      )}

      {post.coverImage && (
        <img src={post.coverImage} alt={post.title} className="mt-6 w-full rounded-xl object-cover max-h-80" />
      )}

      <div
        className="mt-8 prose prose-gray max-w-none"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />

      <CommentsSection slug={slug} />
    </article>
  );
}
