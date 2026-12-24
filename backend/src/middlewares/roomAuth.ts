import { Request, Response, NextFunction } from 'express';
import { PhotoRoom, IPhotoRoom } from '../models/PhotoRoom.model.js';
import { NotFoundError, ForbiddenError, UnauthorizedError } from '../utils/AppError.js';

declare global {
  namespace Express {
    interface Request {
      room?: IPhotoRoom;
    }
  }
}

export const roomAuth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const token = req.params.token as string;
    if (!token) {
      throw new UnauthorizedError('Room access token is required.');
    }

    const room = await PhotoRoom.findOne({ private_link_token: token });
    if (!room) {
      throw new NotFoundError('Photo selection room');
    }

    // Check expiration (treat date-only midnight timestamps as end of that UTC day)
    if (room.expiry_date) {
      const expiry = new Date(room.expiry_date);
      if (
        expiry.getUTCHours() === 0 &&
        expiry.getUTCMinutes() === 0 &&
        expiry.getUTCSeconds() === 0 &&
        expiry.getUTCMilliseconds() === 0
      ) {
        expiry.setUTCHours(23, 59, 59, 999);
      }
      if (expiry < new Date()) {
        throw new ForbiddenError('This photo selection room has expired.');
      }
    }

    // Check password protection
    if (room.password) {
      // Allow password verification endpoint through without cookie check
      if (req.path.endsWith('/verify-password')) {
        req.room = room;
        return next();
      }

      const sessionCookie = req.cookies?.[`room_session_${token}`];
      if (!sessionCookie || sessionCookie !== 'authenticated') {
        res.status(403).json({
          success: false,
          requires_password: true,
          message: 'Password required to access this photo gallery.',
          data: {
            room_name: room.room_name,
            requires_password: true
          }
        });
        return;
      }
    }

    req.room = room;
    next();
  } catch (error) {
    next(error);
  }
};
