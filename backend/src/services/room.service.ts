import crypto from 'crypto';
import path from 'path';
import bcrypt from 'bcryptjs';
import { PhotoRoom, IPhotoRoom } from '../models/PhotoRoom.model.js';
import { Photo, IPhoto } from '../models/Photo.model.js';
import { StorageService } from './storage.service.js';
import { watermarkQueue } from '../queues/watermark.queue.js';
import { EmailService } from './email.service.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/AppError.js';
import { R2_CONFIG } from '../config/s3.js';
import { processWatermark } from './watermark.processor.js';
import { logger } from '../utils/logger.js';

export interface ICreateRoomDTO {
  room_name: string;
  watermark_text: string;
  description: string;
  selection_limit: number;
  password?: string;
  expiry_date?: string | Date;
  booking_id?: string;
}

export class RoomService {
  /**
   * Admin: Create new private photo selection room
   */
  public static async createRoom(data: ICreateRoomDTO): Promise<IPhotoRoom> {
    if (!data.room_name || !data.room_name.trim()) {
      throw new BadRequestError('Room name is required.');
    }
    const selectionLimit = Number(data.selection_limit);
    if (!Number.isFinite(selectionLimit) || selectionLimit < 1) {
      throw new BadRequestError('Selection limit must be at least 1.');
    }

    const private_link_token = crypto.randomBytes(16).toString('hex');

    let hashedPassword: string | null = null;
    if (data.password && data.password.trim().length > 0) {
      hashedPassword = await bcrypt.hash(data.password.trim(), 10);
    }

    let parsedExpiry: Date | null = null;
    if (data.expiry_date) {
      const raw = String(data.expiry_date).trim();
      parsedExpiry = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T23:59:59.999Z`) : new Date(raw);
    }

    const room = await PhotoRoom.create({
      room_name: data.room_name.trim(),
      watermark_text: data.watermark_text?.trim() || 'WEDDING FILMOGRAPHY',
      description: data.description?.trim() || 'Please select your favorite photos for album and retouching.',
      selection_limit: selectionLimit,
      password: hashedPassword,
      expiry_date: parsedExpiry,
      booking_id: data.booking_id || null,
      private_link_token,
      is_locked: false
    });

    return room;
  }

  /**
   * Admin: List all rooms with photo counters
   */
  public static async getRooms(): Promise<any[]> {
    const rooms = await PhotoRoom.find().sort({ created_at: -1 });

    const roomsWithCounts = await Promise.all(
      rooms.map(async (r) => {
        const [total, ready, selected] = await Promise.all([
          Photo.countDocuments({ room_id: r._id }),
          Photo.countDocuments({ room_id: r._id, watermark_status: 'ready' }),
          Photo.countDocuments({ room_id: r._id, is_selected: true })
        ]);

        return {
          _id: r._id,
          room_name: r.room_name,
          watermark_text: r.watermark_text,
          description: r.description,
          selection_limit: r.selection_limit,
          expiry_date: r.expiry_date,
          private_link_token: r.private_link_token,
          is_locked: r.is_locked,
          has_password: !!r.password,
          submitted_at: r.submitted_at,
          total_photos: total,
          ready_photos: ready,
          selected_photos: selected,
          created_at: r.created_at
        };
      })
    );

    return roomsWithCounts;
  }

  /**
   * Admin: Get room by ID
   */
  public static async getRoomById(id: string): Promise<IPhotoRoom> {
    const room = await PhotoRoom.findById(id);
    if (!room) throw new NotFoundError('Photo selection room');
    return room;
  }

  /**
   * Admin: Generate presigned PUT URLs for browser direct upload to private R2
   */
  public static async generatePresignedUploadUrls(
    roomId: string,
    files: Array<{ filename: string; contentType?: string; content_type?: string }>
  ): Promise<Array<{ filename: string; original_key: string; upload_url: string }>> {
    const room = await PhotoRoom.findById(roomId);
    if (!room) throw new NotFoundError('Photo selection room');

    const results = await Promise.all(
      files.map(async (f) => {
        const fileExt = path.extname(f.filename) || '.jpg';
        const fileUuid = crypto.randomUUID();
        const original_key = `private/originals/${roomId}/${fileUuid}${fileExt}`;
        const mimeType = f.contentType || f.content_type || 'image/jpeg';

        const upload_url = await StorageService.getPresignedUploadUrl(
          original_key,
          mimeType,
          R2_CONFIG.privateBucket,
          3600
        );

        return {
          filename: f.filename,
          original_key,
          upload_url
        };
      })
    );

    return results;
  }

  /**
   * Admin: Confirm uploaded photos and enqueue watermarking BullMQ jobs
   */
  public static async registerUploadedPhotos(
    roomId: string,
    photos: Array<{ original_key: string; filename?: string }>
  ): Promise<{ enqueued: number }> {
    const room = await PhotoRoom.findById(roomId);
    if (!room) throw new NotFoundError('Photo selection room');

    let count = 0;
    const inlineJobs: Array<{ photoId: string; roomId: string; originalKey: string; watermarkText: string }> = [];

    for (const p of photos) {
      const baseName = path.basename(p.original_key, path.extname(p.original_key));
      const watermarked_key = `public/watermarked/${roomId}/${baseName}.webp`;

      const photo = await Photo.create({
        room_id: room._id,
        original_key: p.original_key,
        watermarked_key,
        watermark_status: 'pending',
        sort_order: count
      });

      const jobData = {
        photoId: (photo._id as any).toString(),
        roomId: (room._id as any).toString(),
        originalKey: photo.original_key,
        watermarkText: room.watermark_text
      };

      if (StorageService.isLocalMode()) {
        // Local storage mode: watermark in-process, no Redis worker needed
        inlineJobs.push(jobData);
      } else {
        try {
          await watermarkQueue.add('watermark', jobData, { jobId: `wm_${photo._id}` });
        } catch (queueErr: any) {
          logger.warn(`[RoomService] Queue unavailable (${queueErr.message}); watermarking photo ${jobData.photoId} in-process.`);
          inlineJobs.push(jobData);
        }
      }

      count++;
    }

    if (inlineJobs.length > 0) {
      // Fire-and-forget sequential processing so the HTTP request returns quickly
      void (async () => {
        for (const job of inlineJobs) {
          try {
            await processWatermark(job);
          } catch (err: any) {
            logger.error(`[RoomService] In-process watermark failed for photo ${job.photoId}: ${err.message}`);
            await Photo.findByIdAndUpdate(job.photoId, { watermark_status: 'failed' }).catch(() => undefined);
          }
        }
      })();
    }

    logger.info(`[RoomService] Enqueued ${count} watermarking jobs for Room ${roomId}`);
    return { enqueued: count };
  }

  /**
   * Admin: Query room watermarking progress
   */
  public static async getWatermarkStatus(roomId: string): Promise<{
    total: number;
    ready: number;
    pending: number;
    failed: number;
    progress_percentage: number;
  }> {
    const [total, ready, pending, failed] = await Promise.all([
      Photo.countDocuments({ room_id: roomId }),
      Photo.countDocuments({ room_id: roomId, watermark_status: 'ready' }),
      Photo.countDocuments({ room_id: roomId, watermark_status: 'pending' }),
      Photo.countDocuments({ room_id: roomId, watermark_status: 'failed' })
    ]);

    const progress_percentage = total > 0 ? Math.round((ready / total) * 100) : 0;

    return {
      total,
      ready,
      pending,
      failed,
      progress_percentage
    };
  }

  /**
   * Admin: Manually toggle room lock status
   */
  public static async setRoomLock(roomId: string, isLocked: boolean): Promise<IPhotoRoom> {
    const room = await PhotoRoom.findByIdAndUpdate(roomId, { is_locked: isLocked }, { new: true });
    if (!room) throw new NotFoundError('Photo selection room');
    return room;
  }

  /**
   * Admin: Delete room, its photos, and clean up R2 storage folders
   */
  public static async deleteRoom(roomId: string): Promise<void> {
    const room = await PhotoRoom.findByIdAndDelete(roomId);
    if (!room) throw new NotFoundError('Photo selection room');

    await Photo.deleteMany({ room_id: room._id });

    // Best-effort cleanup of R2 storage folders
    try {
      await Promise.all([
        StorageService.deleteFolder(`private/originals/${roomId}/`, R2_CONFIG.privateBucket),
        StorageService.deleteFolder(`public/watermarked/${roomId}/`, R2_CONFIG.publicBucket)
      ]);
    } catch (err: any) {
      logger.warn(`[RoomService] R2 folder cleanup warning for room ${roomId}: ${err.message}`);
    }
  }

  /**
   * Admin: Update room settings (name, selection_limit, expiry_date)
   */
  public static async updateRoom(
    roomId: string,
    data: { room_name?: string; selection_limit?: number; expiry_date?: string | null }
  ): Promise<IPhotoRoom> {
    const update: Record<string, any> = {};
    if (data.room_name !== undefined && data.room_name.trim()) {
      update.room_name = data.room_name.trim();
    }
    if (data.selection_limit !== undefined) {
      const limit = Number(data.selection_limit);
      if (!Number.isFinite(limit) || limit < 1) {
        throw new BadRequestError('Selection limit must be at least 1.');
      }
      update.selection_limit = limit;
    }
    if (data.expiry_date !== undefined) {
      if (!data.expiry_date) {
        update.expiry_date = null;
      } else {
        const raw = String(data.expiry_date).trim();
        update.expiry_date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T23:59:59.999Z`) : new Date(raw);
      }
    }

    const room = await PhotoRoom.findByIdAndUpdate(roomId, update, { new: true });
    if (!room) throw new NotFoundError('Photo selection room');
    return room;
  }

  /**
   * Admin: List selected photos for a room with preview URLs
   */
  public static async getSelectedPhotos(roomId: string): Promise<{
    room_name: string;
    submitted_at?: Date | null;
    photos: Array<{
      _id: string;
      filename: string;
      original_key: string;
      watermarked_url: string;
      client_comment: string;
      sort_order: number;
    }>;
  }> {
    const room = await PhotoRoom.findById(roomId);
    if (!room) throw new NotFoundError('Photo selection room');

    const selected = await Photo.find({ room_id: roomId, is_selected: true }).sort({ sort_order: 1, _id: 1 });

    return {
      room_name: room.room_name,
      submitted_at: room.submitted_at,
      photos: selected.map((p) => ({
        _id: String(p._id),
        filename: path.basename(p.original_key),
        original_key: p.original_key,
        watermarked_url: StorageService.getPublicUrl(p.watermarked_key),
        client_comment: p.client_comment || '',
        sort_order: p.sort_order
      }))
    };
  }

  /**
   * Admin: Fetch original high-res photo buffer for download
   */
  public static async getOriginalPhotoForDownload(
    roomId: string,
    photoId: string
  ): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
    const photo = await Photo.findOne({ _id: photoId, room_id: roomId });
    if (!photo) throw new NotFoundError('Photo');

    const buffer = await StorageService.getObjectBuffer(photo.original_key, R2_CONFIG.privateBucket);
    const filename = path.basename(photo.original_key);
    const ext = path.extname(filename).toLowerCase();
    const contentType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';

    return { buffer, filename, contentType };
  }

  /**
   * Admin: Export selected photo keys and comments
   */
  public static async exportSelections(
    roomId: string,
    format: 'csv' | 'txt' = 'csv'
  ): Promise<{ content: string; filename: string; contentType: string }> {
    const room = await PhotoRoom.findById(roomId);
    if (!room) throw new NotFoundError('Photo selection room');

    const selectedPhotos = await Photo.find({ room_id: roomId, is_selected: true }).sort({ sort_order: 1 });

    const safeRoomName = room.room_name.replace(/[^a-zA-Z0-9_-]/g, '_');

    if (format === 'txt') {
      const content = selectedPhotos.map((p) => p.original_key).join('\n');
      return {
        content,
        filename: `${safeRoomName}-selections.txt`,
        contentType: 'text/plain'
      };
    }

    // Default CSV
    const header = 'Photo_ID,Original_Key,Client_Comment,Selected_Date\n';
    const rows = selectedPhotos.map((p) => {
      const comment = (p.client_comment || '').replace(/"/g, '""');
      return `"${p._id}","${p.original_key}","${comment}","${p.updated_at.toISOString()}"`;
    });

    return {
      content: header + rows.join('\n'),
      filename: `${safeRoomName}-selections.csv`,
      contentType: 'text/csv'
    };
  }

  // ==========================================
  // Client Gallery Operations
  // ==========================================

  /**
   * Client: Fetch room metadata and selection progress
   */
  public static async getClientRoomMetadata(room: IPhotoRoom): Promise<any> {
    const [selected_count, total_photos] = await Promise.all([
      Photo.countDocuments({ room_id: room._id, is_selected: true }),
      Photo.countDocuments({ room_id: room._id, watermark_status: 'ready' })
    ]);

    return {
      room_name: room.room_name,
      watermark_text: room.watermark_text,
      description: room.description,
      selection_limit: room.selection_limit,
      selected_count,
      total_photos,
      is_locked: room.is_locked,
      has_password: !!room.password,
      expiry_date: room.expiry_date,
      submitted_at: room.submitted_at
    };
  }

  /**
   * Client: Verify gallery password
   */
  public static async verifyPassword(room: IPhotoRoom, passwordInput: string): Promise<boolean> {
    if (!room.password) return true;
    return await bcrypt.compare(passwordInput, room.password);
  }

  /**
   * Client: Get paginated photos with CDN URLs
   */
  public static async getGalleryPhotos(
    room: IPhotoRoom,
    options: { page?: number; limit?: number; filter?: 'all' | 'selected' | 'unselected' }
  ): Promise<{ photos: any[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 30));
    const skip = (page - 1) * limit;

    const query: any = {
      room_id: room._id,
      watermark_status: 'ready'
    };

    if (options.filter === 'selected') {
      query.is_selected = true;
    } else if (options.filter === 'unselected') {
      query.is_selected = false;
    }

    const [photos, total] = await Promise.all([
      Photo.find(query).sort({ sort_order: 1, _id: 1 }).skip(skip).limit(limit),
      Photo.countDocuments(query)
    ]);

    const formattedPhotos = photos.map((p) => ({
      _id: p._id,
      watermarked_url: StorageService.getPublicUrl(p.watermarked_key),
      is_selected: p.is_selected,
      client_comment: p.client_comment || '',
      sort_order: p.sort_order
    }));

    return {
      photos: formattedPhotos,
      total,
      page,
      limit
    };
  }

  /**
   * Client: Toggle photo selection auto-save
   */
  public static async togglePhotoSelection(
    room: IPhotoRoom,
    photoId: string
  ): Promise<{ is_selected: boolean; selected_count: number }> {
    if (room.is_locked) {
      throw new ForbiddenError('Photo gallery is locked. Selections cannot be modified.');
    }

    const photo = await Photo.findOne({ _id: photoId, room_id: room._id });
    if (!photo) throw new NotFoundError('Photo');

    const willSelect = !photo.is_selected;

    if (willSelect) {
      const currentSelected = await Photo.countDocuments({ room_id: room._id, is_selected: true });
      if (currentSelected >= room.selection_limit) {
        throw new BadRequestError(`Selection limit of ${room.selection_limit} photos reached.`);
      }
    }

    photo.is_selected = willSelect;
    await photo.save();

    const selected_count = await Photo.countDocuments({ room_id: room._id, is_selected: true });

    return {
      is_selected: photo.is_selected,
      selected_count
    };
  }

  /**
   * Client: Update retouching comment on photo
   */
  public static async updatePhotoComment(
    room: IPhotoRoom,
    photoId: string,
    comment: string
  ): Promise<IPhoto> {
    if (room.is_locked) {
      throw new ForbiddenError('Photo gallery is locked.');
    }

    const photo = await Photo.findOne({ _id: photoId, room_id: room._id });
    if (!photo) throw new NotFoundError('Photo');

    photo.client_comment = comment.trim();
    await photo.save();

    return photo;
  }

  /**
   * Client: Lock selections permanently and trigger admin notification
   */
  public static async submitSelections(room: IPhotoRoom): Promise<{ submitted_at: Date; total_selected: number }> {
    if (room.is_locked) {
      throw new BadRequestError('Selections for this gallery have already been submitted and locked.');
    }

    const totalSelected = await Photo.countDocuments({ room_id: room._id, is_selected: true });
    if (totalSelected === 0) {
      throw new BadRequestError('Please select at least 1 photo before submitting.');
    }

    room.is_locked = true;
    room.submitted_at = new Date();
    await room.save();

    // Trigger admin email notification
    try {
      const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || 'admin@weddingfilmography.com';
      await EmailService.sendEmail({
        bookingId: room.booking_id || null,
        emailType: 'admin_notification',
        recipient: adminEmail,
        subject: `[Photo Proofing] ${room.room_name} selections submitted (${totalSelected} photos)`,
        html: `
          <div style="font-family: sans-serif; line-height: 1.6; color: #111;">
            <h2>Photo Selections Submitted</h2>
            <p>The client has finalized and locked selections for gallery <strong>${room.room_name}</strong>.</p>
            <p><strong>Total Photos Selected:</strong> ${totalSelected} / ${room.selection_limit}</p>
            <p><strong>Submission Time:</strong> ${room.submitted_at.toLocaleString()}</p>
            <p>You can now export the selection list directly from the Admin Back-Office.</p>
          </div>
        `
      });
    } catch (err: any) {
      logger.warn(`[RoomService] Failed to send submission email to admin: ${err.message}`);
    }

    return {
      submitted_at: room.submitted_at,
      total_selected: totalSelected
    };
  }
}
