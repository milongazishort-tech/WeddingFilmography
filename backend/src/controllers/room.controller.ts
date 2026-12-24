import { Request, Response, NextFunction } from 'express';
import { RoomService } from '../services/room.service.js';
import { BadRequestError } from '../utils/AppError.js';

export class RoomController {
  // ==========================================
  // Admin Operations
  // ==========================================

  public static async createRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await RoomService.createRoom(req.body);
      res.status(201).json({
        success: true,
        message: 'Photo selection room created successfully.',
        data: room
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getRooms(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rooms = await RoomService.getRooms();
      res.json({ success: true, data: rooms });
    } catch (err) {
      next(err);
    }
  }

  public static async getRoomById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await RoomService.getRoomById(req.params.id as string);
      res.json({ success: true, data: room });
    } catch (err) {
      next(err);
    }
  }

  public static async getPresignedUrls(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { files } = req.body;
      if (!files || !Array.isArray(files) || files.length === 0) {
        throw new BadRequestError('Array of files with filenames is required.');
      }
      const urls = await RoomService.generatePresignedUploadUrls(req.params.id as string, files);
      res.json({ success: true, data: urls });
    } catch (err) {
      next(err);
    }
  }

  public static async confirmUploadedPhotos(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { photos } = req.body;
      if (!photos || !Array.isArray(photos) || photos.length === 0) {
        throw new BadRequestError('Array of uploaded photo keys is required.');
      }
      const result = await RoomService.registerUploadedPhotos(req.params.id as string, photos);
      res.status(201).json({
        success: true,
        message: `${result.enqueued} photos registered and queued for watermarking.`,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getWatermarkStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = await RoomService.getWatermarkStatus(req.params.id as string);
      res.json({ success: true, data: status });
    } catch (err) {
      next(err);
    }
  }

  public static async updateRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = await RoomService.updateRoom(req.params.id as string, req.body);
      res.json({
        success: true,
        message: 'Room updated successfully.',
        data: room
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getSelectedPhotos(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await RoomService.getSelectedPhotos(req.params.id as string);
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }

  public static async downloadOriginalPhoto(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { buffer, filename, contentType } = await RoomService.getOriginalPhotoForDownload(
        req.params.id as string,
        req.params.photoId as string
      );
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (err) {
      next(err);
    }
  }

  public static async setRoomLock(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { is_locked } = req.body;
      const room = await RoomService.setRoomLock(req.params.id as string, Boolean(is_locked));
      res.json({
        success: true,
        message: `Room is now ${room.is_locked ? 'locked' : 'unlocked'}.`,
        data: { is_locked: room.is_locked }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async exportSelections(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const format = (req.query.format as string) === 'txt' ? 'txt' : 'csv';
      const fileData = await RoomService.exportSelections(req.params.id as string, format);

      res.setHeader('Content-Type', fileData.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${fileData.filename}"`);
      res.send(fileData.content);
    } catch (err) {
      next(err);
    }
  }

  public static async deleteRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await RoomService.deleteRoom(req.params.id as string);
      res.json({
        success: true,
        message: 'Room deleted and storage cleanup scheduled.'
      });
    } catch (err) {
      next(err);
    }
  }

  // ==========================================
  // Client Gallery Operations
  // ==========================================

  public static async getClientRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = req.room!;
      const metadata = await RoomService.getClientRoomMetadata(room);
      res.json({ success: true, data: metadata });
    } catch (err) {
      next(err);
    }
  }

  public static async verifyPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = req.room!;
      const { password } = req.body;

      const isValid = await RoomService.verifyPassword(room, password || '');
      if (!isValid) {
        res.status(401).json({ success: false, message: 'Incorrect gallery password.' });
        return;
      }

      // Set cookie for 24 hours
      const token = req.params.token as string;
      const isHttps =
        req.secure ||
        req.headers['x-forwarded-proto'] === 'https' ||
        (process.env.FRONTEND_URL?.startsWith('https://') ?? false);
      res.cookie(`room_session_${token}`, 'authenticated', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production' && isHttps,
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000
      });

      res.json({ success: true, message: 'Password verified successfully.' });
    } catch (err) {
      next(err);
    }
  }

  public static async getGalleryPhotos(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = req.room!;
      const page = parseInt(req.query.page as string, 10) || 1;
      const limit = parseInt(req.query.limit as string, 10) || 30;
      const filter = req.query.filter as 'all' | 'selected' | 'unselected';

      const result = await RoomService.getGalleryPhotos(room, { page, limit, filter });
      res.json({ success: true, data: result.photos, meta: { total: result.total, page, limit } });
    } catch (err) {
      next(err);
    }
  }

  public static async toggleSelection(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = req.room!;
      const result = await RoomService.togglePhotoSelection(room, req.params.photoId as string);
      res.json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }

  public static async updateComment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = req.room!;
      const { comment } = req.body;
      const photo = await RoomService.updatePhotoComment(room, req.params.photoId as string, comment || '');
      res.json({
        success: true,
        message: 'Comment saved.',
        data: { photo_id: photo._id, client_comment: photo.client_comment }
      });
    } catch (err) {
      next(err);
    }
  }

  public static async submitSelections(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const room = req.room!;
      const result = await RoomService.submitSelections(room);
      res.json({
        success: true,
        message: 'Your photo selections have been finalized and locked.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
}
