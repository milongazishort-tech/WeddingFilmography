import { Router } from 'express';
import { RoomController } from '../controllers/room.controller.js';
import { roomAuth } from '../middlewares/roomAuth.js';
import { roomPasswordRateLimiter, roomSelectionRateLimiter } from '../middlewares/rateLimiter.js';

const router = Router();

// All client gallery routes are guarded by room token and expiration verification
router.use('/:token', roomAuth);

router.get('/:token', RoomController.getClientRoom);
router.post('/:token/verify-password', roomPasswordRateLimiter, RoomController.verifyPassword);
router.get('/:token/photos', RoomController.getGalleryPhotos);
router.patch('/:token/photos/:photoId/select', roomSelectionRateLimiter, RoomController.toggleSelection);
router.patch('/:token/photos/:photoId/comment', RoomController.updateComment);
router.post('/:token/submit', RoomController.submitSelections);

export default router;
