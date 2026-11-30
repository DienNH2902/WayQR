import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BuildingsModule } from '../buildings/buildings.module';
import { AdminFeedbackController, PublicFeedbackController } from './feedback.controller';
import { FeedbackRepository } from './feedback.repository';
import { FeedbackService } from './feedback.service';
import { Feedback, FeedbackSchema } from './schemas/feedback.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Feedback.name, schema: FeedbackSchema }]), BuildingsModule],
  controllers: [PublicFeedbackController, AdminFeedbackController],
  providers: [FeedbackRepository, FeedbackService],
})
export class FeedbackModule {}
