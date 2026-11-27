import { describe, it, expect } from 'vitest';
import { TokenHelper } from '../src/utils/token.js';
import mongoose from 'mongoose';

describe('Authentication & Security Helpers', () => {
  const mockUser = {
    _id: new mongoose.Types.ObjectId('60d5ec49f1b2c8b1f8e4e1a1'),
    email: 'admin@weddingfilmography.com',
    role: 'admin' as const
  };

  it('should generate valid access and refresh tokens', () => {
    const accessToken = TokenHelper.generateAccessToken(mockUser);
    const refreshToken = TokenHelper.generateRefreshToken(mockUser);

    expect(accessToken).toBeDefined();
    expect(refreshToken).toBeDefined();
    expect(typeof accessToken).toBe('string');
    expect(typeof refreshToken).toBe('string');
  });

  it('should verify valid access token and extract correct payload', () => {
    const token = TokenHelper.generateAccessToken(mockUser);
    const payload = TokenHelper.verifyAccessToken(token);

    expect(payload.sub).toBe(mockUser._id.toString());
    expect(payload.email).toBe(mockUser.email);
    expect(payload.role).toBe('admin');
  });

  it('should generate consistent SHA-256 hash for refresh token rotation', () => {
    const token = 'sample_refresh_token_string_12345';
    const hash1 = TokenHelper.hashToken(token);
    const hash2 = TokenHelper.hashToken(token);

    expect(hash1).toBe(hash2);
    expect(hash1).toHaveLength(64); // SHA-256 hex string length
  });

  it('should reject invalid or tampered access token', () => {
    const invalidToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.tampered.signature';
    expect(() => TokenHelper.verifyAccessToken(invalidToken)).toThrow();
  });
});
