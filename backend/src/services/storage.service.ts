import {
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  GetObjectCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, R2_CONFIG, isR2Configured } from '../config/s3.js';
import { Readable } from 'stream';
import {
  createLocalUploadUrl,
  readLocalFile,
  writeLocalFile,
  deleteLocalFile,
  deleteLocalFolder,
  getBackendPublicUrl
} from './localStorage.service.js';

export class StorageService {
  /**
   * True when Cloudflare R2 is not configured and files are stored on local disk instead.
   */
  public static isLocalMode(): boolean {
    return !isR2Configured();
  }

  /**
   * Generate presigned URL for direct browser-to-R2 upload
   * (or a signed backend URL when running in local storage mode)
   */
  public static async getPresignedUploadUrl(
    key: string,
    contentType: string,
    bucket = R2_CONFIG.privateBucket,
    expiresIn = 3600
  ): Promise<string> {
    if (this.isLocalMode()) {
      return createLocalUploadUrl(bucket, key, expiresIn);
    }

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType
    });

    return await getSignedUrl(s3Client, command, { expiresIn });
  }

  /**
   * Download object buffer from R2 bucket
   */
  public static async getObjectBuffer(
    key: string,
    bucket = R2_CONFIG.privateBucket
  ): Promise<Buffer> {
    if (this.isLocalMode()) {
      return readLocalFile(bucket, key);
    }

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key
    });

    const response = await s3Client.send(command);
    if (!response.Body) {
      throw new Error(`Empty body returned for S3 object: ${key}`);
    }

    const stream = response.Body as Readable;
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      stream.on('error', (err) => reject(err));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  /**
   * Upload buffer directly to R2
   */
  public static async uploadBuffer(
    key: string,
    buffer: Buffer,
    contentType: string,
    bucket = R2_CONFIG.publicBucket
  ): Promise<void> {
    if (this.isLocalMode()) {
      await writeLocalFile(bucket, key, buffer);
      return;
    }

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType
    });

    await s3Client.send(command);
  }

  /**
   * Delete a single object from R2
   */
  public static async deleteObject(
    key: string,
    bucket = R2_CONFIG.privateBucket
  ): Promise<void> {
    if (this.isLocalMode()) {
      await deleteLocalFile(bucket, key);
      return;
    }

    const command = new DeleteObjectCommand({
      Bucket: bucket,
      Key: key
    });
    await s3Client.send(command);
  }

  /**
   * Delete all objects under a folder prefix
   */
  public static async deleteFolder(
    prefix: string,
    bucket = R2_CONFIG.privateBucket
  ): Promise<void> {
    if (this.isLocalMode()) {
      await deleteLocalFolder(bucket, prefix);
      return;
    }

    const listCommand = new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix
    });

    const listedObjects = await s3Client.send(listCommand);
    if (!listedObjects.Contents || listedObjects.Contents.length === 0) return;

    const deleteCommand = new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: {
        Objects: listedObjects.Contents.map((item) => ({ Key: item.Key! }))
      }
    });

    await s3Client.send(deleteCommand);

    if (listedObjects.IsTruncated) {
      await this.deleteFolder(prefix, bucket);
    }
  }

  /**
   * Get public CDN URL for a key
   */
  public static getPublicUrl(key: string): string {
    if (!key) return '';
    if (/^https?:\/\//i.test(key) || key.startsWith('/images/')) {
      return key;
    }
    const cleanKey = key.replace(/^\//, '');
    if (this.isLocalMode()) {
      return `${getBackendPublicUrl()}/media/${cleanKey}`;
    }
    return `${R2_CONFIG.publicDomain.replace(/\/$/, '')}/${cleanKey}`;
  }
}
