import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { Types } from 'mongoose';

dotenv.config();

const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'fallback_access_secret_32_bytes_min_length!';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'fallback_refresh_secret_32_bytes_min_length!';

export interface IJwtPayload {
  sub: string;
  email: string;
  role: 'admin' | 'staff';
}

export class TokenHelper {
  public static generateAccessToken(user: { _id: Types.ObjectId | string; email: string; role: 'admin' | 'staff' }): string {
    return jwt.sign(
      {
        sub: user._id.toString(),
        email: user.email,
        role: user.role
      },
      JWT_ACCESS_SECRET,
      { expiresIn: '15m' }
    );
  }

  public static generateRefreshToken(user: { _id: Types.ObjectId | string; email: string; role: 'admin' | 'staff' }): string {
    return jwt.sign(
      {
        sub: user._id.toString(),
        email: user.email,
        role: user.role
      },
      JWT_REFRESH_SECRET,
      { expiresIn: '7d' }
    );
  }

  public static verifyAccessToken(token: string): IJwtPayload {
    return jwt.verify(token, JWT_ACCESS_SECRET) as IJwtPayload;
  }

  public static verifyRefreshToken(token: string): IJwtPayload {
    return jwt.verify(token, JWT_REFRESH_SECRET) as IJwtPayload;
  }

  public static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  public static generateRandomToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
