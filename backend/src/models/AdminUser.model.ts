import mongoose, { Schema, Document } from 'mongoose';

export interface IAdminUser extends Document {
  email: string;
  password_hash: string;
  role: 'admin' | 'staff';
  refresh_token_hash?: string | null;
  reset_token?: string | null;
  reset_token_expires_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

const AdminUserSchema = new Schema<IAdminUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'staff'], default: 'admin' },
    refresh_token_hash: { type: String, default: null },
    reset_token: { type: String, default: null, index: true },
    reset_token_expires_at: { type: Date, default: null }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const AdminUser = mongoose.model<IAdminUser>('AdminUser', AdminUserSchema);
