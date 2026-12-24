import { S3Client } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';

dotenv.config();

const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID || '';
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID || '';
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY || '';

export const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY
  }
});

const PLACEHOLDER_PATTERN = /your_|your-|xxx|changeme|example/i;

/**
 * True only when real Cloudflare R2 credentials are configured (not empty / not placeholder values).
 */
export const isR2Configured = (): boolean =>
  [R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY].every(
    (v) => v.trim().length > 0 && !PLACEHOLDER_PATTERN.test(v)
  );

export const R2_CONFIG = {
  privateBucket: process.env.R2_PRIVATE_BUCKET || process.env.R2_BUCKET_PRIVATE || 'wfg-private',
  publicBucket: process.env.R2_PUBLIC_BUCKET || process.env.R2_BUCKET_PUBLIC || 'wfg-public',
  publicDomain: process.env.R2_PUBLIC_DOMAIN || 'https://pub-r2.weddingfilmography.com'
};
