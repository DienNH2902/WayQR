import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public, RequirePermissions } from '../../common/decorators/auth.decorators';
import { CreateFeedbackDto, UpdateFeedbackDto, type FeedbackItem, type FeedbackList } from './dto/feedback.dto';
import { FeedbackService } from './feedback.service';

/** Khách gửi đánh giá — công khai, giới hạn 5 lượt/phút/IP để chống spam. */
@Public()
@Controller('public/feedback')
export class PublicFeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  create(@Body() dto: CreateFeedbackDto): Promise<{ ok: true }> {
    return this.feedback.create(dto);
  }
}

/** Admin xem / xử lý góp ý của tòa nhà mình quản lý (PermissionsGuard kiểm tra :slug). */
@Controller('admin/buildings/:slug/feedback')
export class AdminFeedbackController {
  constructor(private readonly feedback: FeedbackService) {}

  @Get()
  @RequirePermissions('building:view')
  list(@Param('slug') slug: string): Promise<FeedbackList> {
    return this.feedback.list(slug);
  }

  @Patch(':id')
  @RequirePermissions('map:edit')
  update(@Param('slug') slug: string, @Param('id') id: string, @Body() dto: UpdateFeedbackDto): Promise<FeedbackItem> {
    return this.feedback.setResolved(slug, id, dto.resolved);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePermissions('map:publish')
  remove(@Param('slug') slug: string, @Param('id') id: string): Promise<void> {
    return this.feedback.remove(slug, id);
  }
}
