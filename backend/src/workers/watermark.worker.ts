import { Worker, Job } from 'bullmq';
import sharp from 'sharp';
import dotenv from 'dotenv';
import { redisConnection } from '../config/redis.js';
import { connectDatabase } from '../config/database.js';
import { WATERMARK_QUEUE_NAME, IWatermarkJobData } from '../queues/watermark.queue.js';
import { StorageService } from '../services/storage.service.js';
import { Photo } from '../models/Photo.model.js';
import { logger } from '../utils/logger.js';
import { R2_CONFIG } from '../config/s3.js';

dotenv.config();

/**
 * Generate repeated diagonal semi-transparent SVG watermark overlay
 */
function generateWatermarkSvg(text: string, width: number, height: number): Buffer {
  const safeText = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fontSize = Math.max(24, Math.floor(width / 25));

  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="watermark-pattern" width="${fontSize * 12}" height="${fontSize * 8}" patternTransform="rotate(-30 0 0)" patternUnits="userSpaceOnUse">
          <text x="20" y="${fontSize * 4}" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="bold" fill="rgba(255, 255, 255, 0.35)" stroke="rgba(0,0,0,0.25)" stroke-width="1">
            ${safeText}
          </text>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#watermark-pattern)" />
    </svg>
  `;

  return Buffer.from(svg);
}

export const createWatermarkWorker = () => {
  return new Worker<IWatermarkJobData>(
    WATERMARK_QUEUE_NAME,
    async (job: Job<IWatermarkJobData>) => {
      const { photoId, roomId, originalKey, watermarkText } = job.data;
      logger.info(`[Watermark Worker] Processing job ${job.id} for Photo ${photoId}...`);

      try {
        // 1. Download original high-res image from private R2
        const originalBuffer = await StorageService.getObjectBuffer(originalKey, R2_CONFIG.privateBucket);

        // 2. Get image dimensions with sharp
        const imageMetadata = await sharp(originalBuffer).metadata();
        const width = imageMetadata.width || 1920;
        const height = imageMetadata.height || 1080;

        // 3. Generate SVG overlay
        const svgOverlay = generateWatermarkSvg(watermarkText || 'WEDDING FILMOGRAPHY', width, height);

        // 4. Composite and export as optimized WebP
        const watermarkedBuffer = await sharp(originalBuffer)
          .composite([{ input: svgOverlay }])
          .webp({ quality: 80 })
          .toBuffer();

        // 5. Upload watermarked WebP to public bucket
        const watermarkedKey = `public/watermarked/${roomId}/${photoId}.webp`;
        await StorageService.uploadBuffer(watermarkedKey, watermarkedBuffer, 'image/webp', R2_CONFIG.publicBucket);

        // 6. Update Photo document status in MongoDB
        await Photo.findByIdAndUpdate(photoId, {
          watermarked_key: watermarkedKey,
          watermark_status: 'ready'
        });

        logger.info(`[Watermark Worker] Photo ${photoId} watermarked successfully -> ${watermarkedKey}`);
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

if (process.argv[1] && process.argv[1].endsWith('watermark.worker.ts')) {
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
