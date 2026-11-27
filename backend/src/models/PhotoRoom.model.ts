import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPhotoRoom extends Document {
  room_name: string;
  watermark_text: string;
  description: string;
  selection_limit: number;
  password?: string | null;
  expiry_date?: Date | null;
  private_link_token: string;
  is_locked: boolean;
  booking_id?: Types.ObjectId | null;
  submitted_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

const PhotoRoomSchema = new Schema<IPhotoRoom>(
  {
    room_name: { type: String, required: true, trim: true },
    watermark_text: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    selection_limit: { type: Number, required: true, min: 1 },
    password: { type: String, default: null },
    expiry_date: { type: Date, default: null, index: true },
    private_link_token: { type: String, required: true, unique: true, index: true },
    is_locked: { type: Boolean, default: false, index: true },
    booking_id: { type: Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
    submitted_at: { type: Date, default: null }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const PhotoRoom = mongoose.model<IPhotoRoom>('PhotoRoom', PhotoRoomSchema);
