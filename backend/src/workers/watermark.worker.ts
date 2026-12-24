import { Worker, Job } from 'bullmq';
import dotenv from 'dotenv';
import { redisConnection } from '../config/redis.js';
import { connectDatabase } from '../config/database.js';
import { WATERMARK_QUEUE_NAME, IWatermarkJobData } from '../queues/watermark.queue.js';
import { Photo } from '../models/Photo.model.js';
import { logger } from '../utils/logger.js';
import { processWatermark } from '../services/watermark.processor.js';

dotenv.config();

export const createWatermarkWorker = () => {
  return new Worker<IWatermarkJobData>(
    WATERMARK_QUEUE_NAME,
    async (job: Job<IWatermarkJobData>) => {
      const { photoId } = job.data;
      logger.info(`[Watermark Worker] Processing job ${job.id} for Photo ${photoId}...`);

      try {
        await processWatermark(job.data);
      } catch (error: any) {
        logger.error(`[Watermark Worker] Failed to watermark photo ${photoId}:`, error);

        if (job.attemptsMade >= (job.opts.attempts || 3) - 1) {
          await Photo.findByIdAndUpdate(photoId, {
            watermark_status: 'failed'
          });
        }

        throw error;
      }
    },
    {
      connection: redisConnection,
      concurrency: 5
    }
  );
};

if (process.argv[1] && /watermark\.worker\.(ts|js)$/.test(process.argv[1])) {
  (async () => {
    await connectDatabase();
    const worker = createWatermarkWorker();
    logger.info('[Watermark Worker] Service started and actively listening for watermark jobs.');

    const gracefulShutdown = async () => {
      logger.info('[Watermark Worker] Shutting down worker...');
      await worker.close();
      process.exit(0);
    };

    process.on('SIGINT', gracefulShutdown);
    process.on('SIGTERM', gracefulShutdown);
  })();
}
