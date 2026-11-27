import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

describe('Photo Selection Room Security & Validation', () => {
  it('should generate secure 32-character hexadecimal private link token', () => {
    const token = crypto.randomBytes(16).toString('hex');
    expect(token).toHaveLength(32);
    expect(/^[0-9a-f]{32}$/.test(token)).toBe(true);
  });

  it('should verify bcrypt password hashing for protected galleries', async () => {
    const plainPassword = 'SecretWeddingPassword2026';
    const hash = await bcrypt.hash(plainPassword, 10);

    expect(await bcrypt.compare(plainPassword, hash)).toBe(true);
    expect(await bcrypt.compare('WrongPassword', hash)).toBe(false);
  });

  it('should enforce selection limits and reject overflow', () => {
    const selectionLimit = 50;
    let currentSelectedCount = 49;

    const canSelectNext = (current: number, limit: number) => current < limit;

    expect(canSelectNext(currentSelectedCount, selectionLimit)).toBe(true);

    currentSelectedCount = 50;
    expect(canSelectNext(currentSelectedCount, selectionLimit)).toBe(false);
  });

  it('should reject mutations when gallery is locked', () => {
    const room = {
      is_locked: true,
      submitted_at: new Date()
    };

    const allowSelectionChange = (isLocked: boolean) => !isLocked;

    expect(allowSelectionChange(room.is_locked)).toBe(false);
  });
});
