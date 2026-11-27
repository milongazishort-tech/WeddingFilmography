import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.js';

export const WATERMARK_QUEUE_NAME = 'watermark-queue';

export interface IWatermarkJobData {
  photoId: string;
  roomId: string;
  originalKey: string;
  watermarkText: string;
}

export const watermarkQueue = new Queue<IWatermarkJobData>(WATERMARK_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    },
    removeOnComplete: 1000,
    removeOnFail: 5000
  }
});

// Suppress unhandled connection errors from BullMQ when Redis is offline
watermarkQueue.on('error', () => {
  // Ignored in local offline fallback
});
