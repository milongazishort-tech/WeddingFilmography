import { Redis, RedisOptions } from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const REDIS_URL = process.env.REDIS_URL;
const REDIS_HOST = process.env.REDIS_HOST || '127.0.0.1';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const REDIS_PASSWORD = process.env.REDIS_PASSWORD || undefined;
const IS_TLS = process.env.REDIS_TLS === 'true' || REDIS_HOST.includes('upstash.io') || (REDIS_URL && REDIS_URL.startsWith('rediss://'));

let warnedOnce = false;

const options: RedisOptions = {
  maxRetriesPerRequest: null,
  enableOfflineQueue: false,
  retryStrategy(times) {
    if (times > 1) {
      if (!warnedOnce) {
        console.log(`[Redis] Note: Redis not connected. Running in offline fallback mode.`);
        warnedOnce = true;
      }
      return 15000;
    }
    return 3000;
  }
};

if (REDIS_URL) {
  if (REDIS_URL.startsWith('rediss://')) {
    options.tls = { rejectUnauthorized: false };
  }
} else {
  options.host = REDIS_HOST;
  options.port = REDIS_PORT;
  if (REDIS_PASSWORD && REDIS_PASSWORD !== 'YOUR_UPSTASH_PASSWORD_HERE') {
    options.password = REDIS_PASSWORD;
  }
  if (IS_TLS) {
    options.tls = { rejectUnauthorized: false };
  }
}

export const redisConnection = REDIS_URL 
  ? new Redis(REDIS_URL, options)
  : new Redis(options);

redisConnection.on('connect', () => {
  console.log(`[Redis] Connected to Upstash Redis successfully!`);
  warnedOnce = false;
});

// Suppress unhandled connection errors from crashing backend
redisConnection.on('error', (err: any) => {
  if (err?.code === 'ECONNREFUSED' || err?.message?.includes('NOAUTH') || err?.message?.includes('WRONGPASS')) {
    if (!warnedOnce) {
      console.log(`[Redis] Connection issue: ${err.message}. Running in offline fallback mode.`);
      warnedOnce = true;
    }
    return;
  }
  console.warn('[Redis] Connection warning:', err?.message || err);
});
