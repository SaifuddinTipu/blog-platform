import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PostsService } from './posts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get() @ApiOperation({ summary: 'List published posts' })
  findAll(@Query() query: any) { return this.postsService.findAll(query); }

  @Get('slugs') @ApiOperation({ summary: 'Get all published slugs (for SSG)' })
  slugs() { return this.postsService.findAllPublishedSlugs(); }

  @Get(':slug') @ApiOperation({ summary: 'Get post by slug' })
  findOne(@Param('slug') slug: string) { return this.postsService.findBySlug(slug); }

  @Post() @ApiBearerAuth() @UseGuards(JwtAuthGuard) @ApiOperation({ summary: 'Create post (draft)' })
  create(@CurrentUser() user: any, @Body() dto: any) { return this.postsService.create(dto, user.userId); }

  @Patch(':id') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @ApiOperation({ summary: 'Update post' })
  update(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: any) {
    return this.postsService.update(id, user.userId, dto);
  }

  @Post(':id/publish') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @ApiOperation({ summary: 'Publish post' })
  publish(@Param('id') id: string, @CurrentUser() user: any) {
    return this.postsService.publish(id, user.userId);
  }

  @Delete(':id') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @ApiOperation({ summary: 'Archive post' })
  delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.postsService.delete(id, user.userId, user.role);
  }
}
