import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service.js';
import { AdminUser } from '../models/AdminUser.model.js';
import { UnauthorizedError } from '../utils/AppError.js';

const getCookieOptions = (req: Request) => {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (process.env.FRONTEND_URL?.startsWith('https://') ?? false);

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && isHttps,
    sameSite: 'lax' as const
  };
};

export class AuthController {
  /**
   * POST /api/v1/admin/auth/login
   */
  public static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      const cookieOptions = getCookieOptions(req);

      res.cookie('access_token', result.accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000 // 15 mins
      });

      res.cookie('refresh_token', result.refreshToken, {
        ...cookieOptions,
        path: '/api/v1/admin/auth/refresh',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });

      res.status(200).json({
        success: true,
        message: 'Login successful.',
        data: {
          user: result.user
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/admin/auth/refresh
   */
  public static async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken = req.cookies?.refresh_token;
      if (!refreshToken) {
        throw new UnauthorizedError('Missing refresh token cookie.');
      }

      const { accessToken } = await AuthService.refreshAccessToken(refreshToken);
      const cookieOptions = getCookieOptions(req);

      res.cookie('access_token', accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000
      });

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully.'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/admin/auth/logout
   */
  public static async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const cookieOptions = getCookieOptions(req);
      const userId = (req as any).user?.sub;
      if (userId) {
        await AuthService.logout(userId);
      }

      res.clearCookie('access_token', cookieOptions);
      res.clearCookie('refresh_token', {
        ...cookieOptions,
        path: '/api/v1/admin/auth/refresh'
      });

      res.status(200).json({
        success: true,
        message: 'Logged out successfully.'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/admin/auth/forgot-password
   */
  public static async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body;
      await AuthService.forgotPassword(email);

      res.status(200).json({
        success: true,
        message: 'If an account with that email exists, password reset instructions have been sent.'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/admin/auth/reset-password
   */
  public static async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, new_password } = req.body;
      await AuthService.resetPassword(token, new_password);

      res.status(200).json({
        success: true,
        message: 'Password reset successfully. You may now login with your new credentials.'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/admin/auth/me
   */
  public static async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = (req as any).user?.sub;
      const user = await AdminUser.findById(userId).select('-password_hash -refresh_token_hash -reset_token');

      if (!user) {
        throw new UnauthorizedError('User account not found.');
      }

      res.status(200).json({
        success: true,
        data: {
          id: user._id.toString(),
          email: user.email,
          role: user.role
        }
      });
    } catch (error) {
      next(error);
    }
  }
}
