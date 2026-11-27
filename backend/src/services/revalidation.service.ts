import { logger } from '../utils/logger.js';

export class RevalidationService {
  /**
   * Dispatch on-demand ISR revalidation request to Next.js
   */
  public static async triggerNextRevalidation(paths: string[]): Promise<void> {
    try {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const secret = process.env.INTERNAL_REVALIDATION_SECRET || 'your_revalidate_shared_secret';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${frontendUrl}/api/v1/internal/revalidate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Revalidate-Secret': secret
        },
        body: JSON.stringify({ paths }),
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        logger.warn(`[RevalidationService] Revalidation returned status: ${response.status}`);
      } else {
        logger.info(`[RevalidationService] Revalidation triggered for paths: ${paths.join(', ')}`);
      }
    } catch (err: any) {
      logger.warn(`[RevalidationService] Failed to trigger Next.js ISR revalidation: ${err.message}`);
    }
  }
}
