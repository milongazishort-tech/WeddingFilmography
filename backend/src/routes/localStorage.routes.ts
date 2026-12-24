import express, { Router, Request, Response, NextFunction } from 'express';
import { verifyLocalUploadSignature, writeLocalFile } from '../services/localStorage.service.js';
import { StorageService } from '../services/storage.service.js';
import { BadRequestError, ForbiddenError } from '../utils/AppError.js';

/**
 * Receives browser PUT uploads when Cloudflare R2 is not configured (local storage mode).
 * Access is granted by a short-lived HMAC signature issued by the presign endpoint.
 */
const router = Router();

router.put(
  '/upload',
  express.raw({ type: () => true, limit: '50mb' }),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!StorageService.isLocalMode()) {
        throw new BadRequestError('Local storage uploads are disabled because Cloudflare R2 is configured.');
      }

      const bucket = String(req.query.bucket || '');
      const key = String(req.query.key || '');
      const exp = Number(req.query.exp);
      const sig = String(req.query.sig || '');

      if (!verifyLocalUploadSignature(bucket, key, exp, sig)) {
        throw new ForbiddenError('Upload link is invalid or has expired.');
      }

      const body = req.body;
      if (!Buffer.isBuffer(body) || body.length === 0) {
        throw new BadRequestError('Empty upload body.');
      }

      await writeLocalFile(bucket, key, body);
      res.status(200).json({ success: true, key });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
