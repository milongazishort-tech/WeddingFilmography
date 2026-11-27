import {
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  GetObjectCommand
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { s3Client, R2_CONFIG } from '../config/s3.js';
import { Readable } from 'stream';

export class StorageService {
  /**
   * Generate presigned URL for direct browser-to-R2 upload
   */
  public static async getPresignedUploadUrl(
    key: string,
    contentType: string,
    bucket = R2_CONFIG.privateBucket,
    expiresIn = 3600
  ): Promise<string> {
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
    return `${R2_CONFIG.publicDomain.replace(/\/$/, '')}/${key.replace(/^\//, '')}`;
  }
}
