import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

/**
 * Local disk storage fallback used when Cloudflare R2 is not configured.
 * Files live in backend/uploads/<bucket>/<key>.
 */
export const LOCAL_STORAGE_ROOT = path.resolve(process.cwd(), 'uploads');

export const getBackendPublicUrl = (): string =>
  (process.env.BACKEND_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');

const getSigningSecret = (): string =>
  process.env.LOCAL_STORAGE_SECRET || process.env.JWT_ACCESS_SECRET || 'local-storage-dev-secret';

/**
 * Resolve a bucket/key pair to an absolute path, refusing anything outside the storage root.
 */
export const resolveLocalPath = (bucket: string, key: string): string => {
  const bucketRoot = path.resolve(LOCAL_STORAGE_ROOT, bucket);
  const fullPath = path.resolve(bucketRoot, key.replace(/^\/+/, ''));
  if (!bucketRoot.startsWith(LOCAL_STORAGE_ROOT) || !fullPath.startsWith(bucketRoot + path.sep)) {
    throw new Error('Invalid storage key.');
  }
  return fullPath;
};

const sign = (bucket: string, key: string, exp: number): string =>
  crypto.createHmac('sha256', getSigningSecret()).update(`${bucket}|${key}|${exp}`).digest('hex');

export const createLocalUploadUrl = (bucket: string, key: string, expiresIn: number): string => {
  const exp = Math.floor(Date.now() / 1000) + expiresIn;
  const params = new URLSearchParams({ bucket, key, exp: String(exp), sig: sign(bucket, key, exp) });
  return `${getBackendPublicUrl()}/api/v1/local-storage/upload?${params.toString()}`;
};

export const verifyLocalUploadSignature = (bucket: string, key: string, exp: number, sig: string): boolean => {
  if (!bucket || !key || !sig || !Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(sign(bucket, key, exp));
  const received = Buffer.from(sig);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
};

export const writeLocalFile = async (bucket: string, key: string, data: Buffer): Promise<void> => {
  const fullPath = resolveLocalPath(bucket, key);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, data);
};

export const readLocalFile = async (bucket: string, key: string): Promise<Buffer> =>
  fs.readFile(resolveLocalPath(bucket, key));

export const deleteLocalFile = async (bucket: string, key: string): Promise<void> => {
  await fs.rm(resolveLocalPath(bucket, key), { force: true });
};

export const deleteLocalFolder = async (bucket: string, prefix: string): Promise<void> => {
  const bucketRoot = path.resolve(LOCAL_STORAGE_ROOT, bucket);
  const target = path.resolve(bucketRoot, prefix.replace(/^\/+/, ''));
  if (!target.startsWith(bucketRoot + path.sep)) return;
  await fs.rm(target, { recursive: true, force: true });
};
