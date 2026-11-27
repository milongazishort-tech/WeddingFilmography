import bcrypt from 'bcryptjs';
import { AdminUser, IAdminUser } from '../models/AdminUser.model.js';
import { TokenHelper, IJwtPayload } from '../utils/token.js';
import { UnauthorizedError, NotFoundError, AppError } from '../utils/AppError.js';
import { EmailService } from './email.service.js';
import { logger } from '../utils/logger.js';

export class AuthService {
  /**
   * Admin Login
   */
  public static async login(email: string, password: string):Promise<{
    user: { id: string; email: string; role: string };
    accessToken: string;
    refreshToken: string;
  }> {
    const user = await AdminUser.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password.');
    }

    const accessToken = TokenHelper.generateAccessToken(user);
    const refreshToken = TokenHelper.generateRefreshToken(user);

    // Hash refresh token (SHA-256) and persist
    user.refresh_token_hash = TokenHelper.hashToken(refreshToken);
    await user.save();

    logger.info(`[AuthService] Admin logged in: ${user.email}`);

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        role: user.role
      },
      accessToken,
      refreshToken
    };
  }

  /**
   * Refresh Access Token
   */
  public static async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    let payload: IJwtPayload;
    try {
      payload = TokenHelper.verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token.');
    }

    const user = await AdminUser.findById(payload.sub);
    if (!user || !user.refresh_token_hash) {
      throw new UnauthorizedError('Invalid refresh session.');
    }

    const hashedIncoming = TokenHelper.hashToken(refreshToken);
    if (user.refresh_token_hash !== hashedIncoming) {
      // Possible token reuse or compromise -> invalidate session
      user.refresh_token_hash = null;
      await user.save();
      throw new UnauthorizedError('Compromised or revoked refresh token. Please re-login.');
    }

    const newAccessToken = TokenHelper.generateAccessToken(user);
    return { accessToken: newAccessToken };
  }

  /**
   * Admin Logout
   */
  public static async logout(userId: string): Promise<void> {
    await AdminUser.findByIdAndUpdate(userId, {
      refresh_token_hash: null
    });
    logger.info(`[AuthService] Admin logged out: ${userId}`);
  }

  /**
   * Forgot Password
   */
  public static async forgotPassword(email: string): Promise<void> {
    const user = await AdminUser.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // Return cleanly to prevent email enumeration attacks
      return;
    }

    const rawToken = TokenHelper.generateRandomToken();
    const hashedToken = TokenHelper.hashToken(rawToken);

    user.reset_token = hashedToken;
    user.reset_token_expires_at = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
    await user.save();

    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/admin/reset-password?token=${rawToken}`;
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; color: #1F2937;">
        <h2>Password Reset Request</h2>
        <p>You requested a password reset for your Wedding Filmography admin account.</p>
        <p><a href="${resetLink}" style="display:inline-block; padding:10px 18px; background:#D4AF37; color:#fff; text-decoration:none; border-radius:4px;">Reset Password</a></p>
        <p>This link will expire in 1 hour. If you did not request this, please ignore this email.</p>
      </div>
    `;

    await EmailService.sendEmail({
      emailType: 'admin_notification',
      recipient: user.email,
      subject: 'Admin Password Reset Request - Wedding Filmography',
      html: emailHtml
    });

    logger.info(`[AuthService] Password reset link sent to: ${user.email}`);
  }

  /**
   * Reset Password
   */
  public static async resetPassword(token: string, newPassword: string): Promise<void> {
    const hashedToken = TokenHelper.hashToken(token);
    const user = await AdminUser.findOne({
      reset_token: hashedToken,
      reset_token_expires_at: { $gt: new Date() }
    });

    if (!user) {
      throw new AppError('Password reset token is invalid or has expired.', 400, 'BAD_REQUEST');
    }

    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    user.reset_token = null;
    user.reset_token_expires_at = null;
    user.refresh_token_hash = null; // Logout from all devices
    await user.save();

    logger.info(`[AuthService] Password successfully reset for: ${user.email}`);
  }
}
