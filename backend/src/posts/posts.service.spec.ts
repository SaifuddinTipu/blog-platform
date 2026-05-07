jest.mock('algoliasearch', () => () => ({ initIndex: () => ({ saveObject: jest.fn(), deleteObject: jest.fn() }) }));
jest.mock('nanoid', () => ({ nanoid: () => 'abcd' }));
jest.mock('axios', () => ({ post: jest.fn() }));

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PostsService } from './posts.service';
import { Post } from '../entities/post.entity';
import { Tag } from '../entities/tag.entity';

const mockPostRepo = () => ({
  createQueryBuilder: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  query: jest.fn(),
});

describe('PostsService', () => {
  let service: PostsService;
  let postRepo: ReturnType<typeof mockPostRepo>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: getRepositoryToken(Post), useFactory: mockPostRepo },
        { provide: getRepositoryToken(Tag), useValue: { find: jest.fn() } },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const map: Record<string, string> = {
                ALGOLIA_APP_ID: 'test-app-id',
                ALGOLIA_API_KEY: 'test-key',
                ALGOLIA_INDEX: 'posts',
                NEXTJS_URL: 'http://localhost:3001',
                REVALIDATION_SECRET: 'secret',
              };
              return map[key];
            }),
          },
        },
      ],
    }).compile();

    service = module.get<PostsService>(PostsService);
    postRepo = module.get(getRepositoryToken(Post));
  });

  it('findAll() always includes status=published in query', async () => {
    const qb: any = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    };
    postRepo.createQueryBuilder.mockReturnValue(qb);
    await service.findAll({});
    expect(qb.where).toHaveBeenCalledWith('p.status = :status', { status: 'published' });
  });

  it('publish() throws ForbiddenException when caller is not author', async () => {
    postRepo.findOne.mockResolvedValue({ id: '1', authorId: 'owner-id', tags: [], category: null, author: {} });
    await expect(service.publish('1', 'other-user')).rejects.toThrow(ForbiddenException);
  });

  it('delete() sets status=archived (not hard delete)', async () => {
    const post = { id: '1', authorId: 'owner-id', status: 'published' as const };
    postRepo.findOne.mockResolvedValue(post);
    postRepo.save.mockResolvedValue({ ...post, status: 'archived' });
    await service.delete('1', 'owner-id', 'author');
    expect(postRepo.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'archived' }));
  });

  it('findBySlug() throws NotFoundException for unknown slug', async () => {
    postRepo.findOne.mockResolvedValue(null);
    await expect(service.findBySlug('no-such-post')).rejects.toThrow(NotFoundException);
  });
});
