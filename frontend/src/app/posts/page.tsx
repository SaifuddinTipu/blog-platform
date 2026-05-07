import { PostCard } from '../../components/PostCard';
import { fetchPosts, fetchCategories } from '../../lib/api';
import Link from 'next/link';

export const revalidate = 3600;

export default async function PostsPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const params = await searchParams;
  let posts: any[] = [];
  let total = 0;
  let totalPages = 1;
  let categories: any[] = [];

  try {
    const data = await fetchPosts({ ...params, limit: '12' });
    posts = data.posts ?? [];
    total = data.total ?? 0;
    totalPages = data.totalPages ?? 1;
    categories = await fetchCategories();
  } catch { /* API offline */ }

  const page = parseInt(params.page ?? '1');

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 flex gap-8">
      <aside className="w-56 flex-shrink-0">
        <h3 className="font-semibold text-gray-700 mb-3">Categories</h3>
        <ul className="space-y-1">
          <li><Link href="/posts" className="text-sm text-blue-600 hover:underline">All posts</Link></li>
          {categories.map((c: any) => (
            <li key={c.id}>
              <Link href={`/posts?category=${c.slug}`} className="text-sm text-gray-600 hover:text-blue-600 hover:underline">{c.name}</Link>
            </li>
          ))}
        </ul>
      </aside>

      <main className="flex-1">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Posts</h1>
        <p className="text-gray-500 mb-8">{total} posts</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {posts.map((post: any) => <PostCard key={post.id} post={post} />)}
        </div>

        {totalPages > 1 && (
          <div className="mt-8 flex gap-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/posts?page=${p}`}
                className={`px-3 py-1 rounded text-sm ${p === page ? 'bg-blue-600 text-white' : 'border text-gray-600 hover:bg-gray-50'}`}
              >{p}</Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
