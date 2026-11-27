import { Request, Response, NextFunction } from 'express';
import { redisConnection } from '../config/redis.js';
import { AppError } from '../utils/AppError.js';

export const createRateLimiter = (options: {
  windowSeconds: number;
  maxRequests: number;
  keyPrefix: string;
  errorMessage?: string;
}) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown-ip';
      const key = `ratelimit:${options.keyPrefix}:${clientIp}`;

      const current = await redisConnection.incr(key);
      if (current === 1) {
        await redisConnection.expire(key, options.windowSeconds);
      }

      if (current > options.maxRequests) {
        throw new AppError(
          options.errorMessage || 'Too many requests. Please try again later.',
          429,
          'RATE_LIMIT_EXCEEDED'
        );
      }

      next();
    } catch (error: any) {
      if (error instanceof AppError && error.statusCode === 429) {
        return next(error);
      }
      // If Redis is offline or not installed in local dev, allow request through gracefully
      next();
    }
  };
};

export const authRateLimiter = createRateLimiter({
  windowSeconds: 15 * 60,
  maxRequests: 30, // Relaxed to 30 attempts to avoid locking during active development/admin work
  keyPrefix: 'auth_login',
  errorMessage: 'Too many login attempts. Please try again after 15 minutes.'
});

export const bookingRateLimiter = createRateLimiter({
  windowSeconds: 15 * 60,
  maxRequests: 5,
  keyPrefix: 'public_booking',
  errorMessage: 'Too many booking submissions. Please wait a few moments before trying again.'
});

export const roomPasswordRateLimiter = createRateLimiter({
  windowSeconds: 15 * 60,
  maxRequests: 10,
  keyPrefix: 'room_password',
  errorMessage: 'Too many password attempts for this gallery. Please try again later.'
});

export const roomSelectionRateLimiter = createRateLimiter({
  windowSeconds: 60,
  maxRequests: 120,
  keyPrefix: 'room_selection',
  errorMessage: 'Rapid click rate limit exceeded. Please wait a moment.'
});
