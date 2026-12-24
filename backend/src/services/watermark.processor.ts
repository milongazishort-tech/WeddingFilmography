import sharp from 'sharp';
import { StorageService } from './storage.service.js';
import { Photo } from '../models/Photo.model.js';
import { R2_CONFIG } from '../config/s3.js';
import { logger } from '../utils/logger.js';
import type { IWatermarkJobData } from '../queues/watermark.queue.js';

/**
 * Generate repeated diagonal semi-transparent SVG watermark overlay
 */
export function generateWatermarkSvg(text: string, width: number, height: number): Buffer {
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

/**
 * Download original, apply watermark, upload WebP and mark the Photo as ready.
 * Shared by the BullMQ worker and the in-process local fallback.
 */
export async function processWatermark(data: IWatermarkJobData): Promise<string> {
  const { photoId, roomId, originalKey, watermarkText } = data;

  const originalBuffer = await StorageService.getObjectBuffer(originalKey, R2_CONFIG.privateBucket);

  const imageMetadata = await sharp(originalBuffer).metadata();
  const width = imageMetadata.width || 1920;
  const height = imageMetadata.height || 1080;

  const svgOverlay = generateWatermarkSvg(watermarkText || 'WEDDING FILMOGRAPHY', width, height);

  const watermarkedBuffer = await sharp(originalBuffer)
    .rotate()
    .composite([{ input: svgOverlay }])
    .webp({ quality: 80 })
    .toBuffer();

  const watermarkedKey = `public/watermarked/${roomId}/${photoId}.webp`;
  await StorageService.uploadBuffer(watermarkedKey, watermarkedBuffer, 'image/webp', R2_CONFIG.publicBucket);

  await Photo.findByIdAndUpdate(photoId, {
    watermarked_key: watermarkedKey,
    watermark_status: 'ready'
  });

  logger.info(`[Watermark] Photo ${photoId} watermarked successfully -> ${watermarkedKey}`);
  return watermarkedKey;
}
