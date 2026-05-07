import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import algoliasearch from 'algoliasearch';
import axios from 'axios';
import { nanoid } from 'nanoid';
import { Post } from '../entities/post.entity';
import { Tag } from '../entities/tag.entity';

@Injectable()
export class PostsService {
  constructor(
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
    @InjectRepository(Tag) private readonly tagRepo: Repository<Tag>,
    private readonly config: ConfigService,
  ) {}

  private slugify(title: string) {
    return title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + nanoid(4);
  }

  private getAlgoliaIndex() {
    const client = algoliasearch(
      this.config.get<string>('ALGOLIA_APP_ID') as string,
      this.config.get<string>('ALGOLIA_API_KEY') as string,
    );
    return client.initIndex(this.config.get<string>('ALGOLIA_INDEX') as string);
  }

  async create(dto: any, authorId: string) {
    const post = this.postRepo.create({ ...dto, slug: this.slugify(dto.title), authorId, status: 'draft' });
    return this.postRepo.save(post);
  }

  async publish(id: string, authorId: string) {
    const post = await this.postRepo.findOne({ where: { id }, relations: ['author', 'tags', 'category'] });
    if (!post) throw new NotFoundException('Post not found');
    if (post.authorId !== authorId) throw new ForbiddenException();
    post.status = 'published';
    post.publishedAt = new Date();
    await this.postRepo.save(post);

    try {
      const index = this.getAlgoliaIndex();
      await index.saveObject({
        objectID: post.id,
        title: post.title,
        excerpt: post.excerpt,
        slug: post.slug,
        authorName: post.author?.name,
        tags: post.tags?.map((t) => t.name) ?? [],
        categoryName: post.category?.name,
        publishedAt: post.publishedAt?.toISOString(),
      });
    } catch { /* algolia optional */ }

    return post;
  }

  async update(id: string, authorId: string, dto: any) {
    const post = await this.postRepo.findOne({ where: { id }, relations: ['author', 'tags', 'category'] });
    if (!post) throw new NotFoundException('Post not found');
    if (post.authorId !== authorId) throw new ForbiddenException();

    Object.assign(post, dto);
    if (dto.title) post.slug = this.slugify(dto.title);
    await this.postRepo.save(post);

    if (post.status === 'published') {
      try {
        const index = this.getAlgoliaIndex();
        await index.saveObject({ objectID: post.id, title: post.title, slug: post.slug });
        const nextUrl = this.config.get<string>('NEXTJS_URL');
        const secret = this.config.get<string>('REVALIDATION_SECRET');
        await axios.post(`${nextUrl}/api/revalidate`, { path: `/posts/${post.slug}` }, { headers: { 'x-revalidate-secret': secret } });
      } catch { /* optional */ }
    }

    return post;
  }

  async delete(id: string, authorId: string, userRole: string) {
    const post = await this.postRepo.findOne({ where: { id } });
    if (!post) throw new NotFoundException('Post not found');
    if (post.authorId !== authorId && userRole !== 'admin') throw new ForbiddenException();
    post.status = 'archived';
    await this.postRepo.save(post);
    try { await this.getAlgoliaIndex().deleteObject(post.id); } catch { /* optional */ }
  }

  async findAll(query: any) {
    const qb = this.postRepo.createQueryBuilder('p')
      .leftJoinAndSelect('p.author', 'author')
      .leftJoinAndSelect('p.tags', 'tags')
      .leftJoinAndSelect('p.category', 'category')
      .where('p.status = :status', { status: 'published' });

    if (query.category) qb.andWhere('category.slug = :cat', { cat: query.category });
    if (query.tag) qb.andWhere('tags.slug = :tag', { tag: query.tag });
    if (query.search) qb.andWhere('p.title ILIKE :s', { s: `%${query.search}%` });

    const page = Math.max(1, parseInt(query.page || '1'));
    const limit = Math.min(50, parseInt(query.limit || '12'));
    qb.skip((page - 1) * limit).take(limit).orderBy('p.publishedAt', 'DESC');

    const [posts, total] = await qb.getManyAndCount();
    return { posts, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findBySlug(slug: string) {
    const post = await this.postRepo.findOne({
      where: { slug, status: 'published' },
      relations: ['author', 'tags', 'category'],
    });
    if (!post) throw new NotFoundException('Post not found');
    await this.postRepo.query('UPDATE posts SET views = views + 1 WHERE id = $1', [post.id]);
    return post;
  }

  async findAllPublishedSlugs() {
    const posts = await this.postRepo.find({ where: { status: 'published' }, select: ['slug'] });
    return posts.map((p) => p.slug);
  }
}
