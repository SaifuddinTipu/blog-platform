import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { Comment } from '../entities/comment.entity';
import { Post } from '../entities/post.entity';

describe('CommentsService', () => {
  let service: CommentsService;
  let commentRepo: any;
  let postRepo: any;

  beforeEach(async () => {
    commentRepo = { findOne: jest.fn(), find: jest.fn(), create: jest.fn(), save: jest.fn() };
    postRepo = { findOne: jest.fn().mockResolvedValue(null) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: getRepositoryToken(Comment), useValue: commentRepo },
        { provide: getRepositoryToken(Post), useValue: postRepo },
      ],
    }).compile();

    service = module.get<CommentsService>(CommentsService);
  });

  it('delete() throws ForbiddenException if non-admin non-owner attempts delete', async () => {
    commentRepo.findOne.mockResolvedValue({ id: '1', userId: 'owner', deletedAt: null });
    await expect(service.delete('1', 'other-user', 'author')).rejects.toThrow(ForbiddenException);
  });

  it('delete() succeeds for admin even if not owner', async () => {
    const comment = { id: '1', userId: 'owner', deletedAt: null };
    commentRepo.findOne.mockResolvedValue(comment);
    commentRepo.save.mockResolvedValue({ ...comment, deletedAt: new Date() });
    await expect(service.delete('1', 'admin-id', 'admin')).resolves.toBeDefined();
    expect(commentRepo.save).toHaveBeenCalledWith(expect.objectContaining({ deletedAt: expect.any(Date) }));
  });

  it('delete() throws NotFoundException for unknown comment', async () => {
    commentRepo.findOne.mockResolvedValue(null);
    await expect(service.delete('missing', 'user', 'author')).rejects.toThrow(NotFoundException);
  });
});
