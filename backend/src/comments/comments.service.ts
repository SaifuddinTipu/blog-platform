import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from '../entities/comment.entity';
import { Post } from '../entities/post.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment) private readonly repo: Repository<Comment>,
    @InjectRepository(Post) private readonly postRepo: Repository<Post>,
  ) {}

  async create(postId: string, userId: string, content: string, parentId?: string) {
    const post = await this.postRepo.findOne({ where: { slug: postId } });
    const actualPostId = post ? post.id : postId;
    return this.repo.save(this.repo.create({ postId: actualPostId, userId, content, parentId }));
  }

  async findByPost(postId: string) {
    const post = await this.postRepo.findOne({ where: { slug: postId } });
    const actualPostId = post ? post.id : postId;
    return this.repo.find({
      where: { postId: actualPostId, deletedAt: undefined as any },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
  }

  async delete(id: string, userId: string, userRole: string) {
    const comment = await this.repo.findOne({ where: { id } });
    if (!comment) throw new NotFoundException('Comment not found');
    if (comment.userId !== userId && userRole !== 'admin') throw new ForbiddenException();
    comment.deletedAt = new Date();
    return this.repo.save(comment);
  }
}
