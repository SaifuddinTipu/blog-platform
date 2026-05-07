const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3002';

export async function fetchPosts(params?: Record<string, string>) {
  const qs = params ? '?' + new URLSearchParams(params).toString() : '';
  const res = await fetch(`${API_URL}/posts${qs}`, { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error('Failed to fetch posts');
  return res.json();
}

export async function fetchPostBySlug(slug: string) {
  const res = await fetch(`${API_URL}/posts/${slug}`, { next: { revalidate: 3600 } });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchCategories() {
  const res = await fetch(`${API_URL}/categories`, { next: { revalidate: 3600 } });
  if (!res.ok) return [];
  return res.json();
}

export async function fetchAllSlugs(): Promise<string[]> {
  const res = await fetch(`${API_URL}/posts/slugs`, { cache: 'no-store' });
  if (!res.ok) return [];
  return res.json();
}
