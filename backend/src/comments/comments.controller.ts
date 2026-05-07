import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CommentsService } from './comments.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('comments')
@Controller()
export class CommentsController {
  constructor(private readonly svc: CommentsService) {}

  @Get('posts/:slug/comments') @ApiOperation({ summary: 'Get post comments' })
  findByPost(@Param('slug') slug: string) { return this.svc.findByPost(slug); }

  @Post('posts/:slug/comments') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @ApiOperation({ summary: 'Add comment' })
  create(@Param('slug') slug: string, @CurrentUser() user: any, @Body() body: { content: string; parentId?: string }) {
    return this.svc.create(slug, user.userId, body.content, body.parentId);
  }

  @Delete('comments/:id') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @ApiOperation({ summary: 'Delete comment' })
  delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.svc.delete(id, user.userId, user.role);
  }
}
