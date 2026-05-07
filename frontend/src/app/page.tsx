import Link from 'next/link';
import { PostCard } from '../components/PostCard';
import { fetchPosts } from '../lib/api';

export const revalidate = 3600;

export default async function Home() {
  let featured: any[] = [];
  let latest: any[] = [];

  try {
    const featuredData = await fetchPosts({ sort: 'views', limit: '1' });
    featured = featuredData.posts ?? [];
    const latestData = await fetchPosts({ limit: '6' });
    latest = latestData.posts ?? [];
  } catch { /* API not running in build */ }

  const hero = featured[0];

  return (
    <main className="max-w-6xl mx-auto px-4 py-12">
      <header className="mb-12 text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-3">The Blog</h1>
        <p className="text-gray-500 text-lg">Articles, tutorials and insights</p>
      </header>

      {hero && (
        <div className="mb-12 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {hero.coverImage && <img src={hero.coverImage} alt={hero.title} className="w-full h-64 object-cover" />}
          <div className="p-8">
            <span className="text-xs font-semibold uppercase text-blue-600 tracking-wide">{hero.category?.name ?? 'Featured'}</span>
            <h2 className="mt-2 text-3xl font-bold text-gray-900">
              <Link href={`/posts/${hero.slug}`} className="hover:text-blue-600 transition-colors">{hero.title}</Link>
            </h2>
            <p className="mt-3 text-gray-600">{hero.excerpt}</p>
            <div className="mt-4 text-sm text-gray-500">By {hero.author?.name} · {hero.views ?? 0} views</div>
          </div>
        </div>
      )}

      <h2 className="text-2xl font-bold text-gray-900 mb-6">Latest Posts</h2>
      {latest.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {latest.map((post: any) => <PostCard key={post.id} post={post} />)}
        </div>
      ) : (
        <p className="text-gray-500">No posts yet. Start writing!</p>
      )}

      <div className="mt-10 text-center">
        <Link href="/posts" className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors">
          View all posts →
        </Link>
      </div>
    </main>
  );
}
