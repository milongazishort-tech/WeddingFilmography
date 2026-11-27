import { Request, Response, NextFunction } from 'express';
import { TokenHelper, IJwtPayload } from '../utils/token.js';
import { UnauthorizedError, ForbiddenError } from '../utils/AppError.js';

declare global {
  namespace Express {
    interface Request {
      user?: IJwtPayload;
    }
  }
}

export const requireAdmin = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    let token = req.cookies?.access_token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new UnauthorizedError('Authentication token is required.');
    }

    const payload = TokenHelper.verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error) {
    next(error);
  }
};

export const requireRole = (allowedRoles: Array<'admin' | 'staff'>) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to perform this action.'));
    }
    next();
  };
};
