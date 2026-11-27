import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPhoto extends Document {
  room_id: Types.ObjectId;
  original_key: string;
  watermarked_key: string;
  watermark_status: 'pending' | 'ready' | 'failed';
  is_selected: boolean;
  client_comment?: string;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const PhotoSchema = new Schema<IPhoto>(
  {
    room_id: { type: Schema.Types.ObjectId, ref: 'PhotoRoom', required: true, index: true },
    original_key: { type: String, required: true, trim: true },
    watermarked_key: { type: String, required: true, trim: true },
    watermark_status: {
      type: String,
      enum: ['pending', 'ready', 'failed'],
      default: 'pending'
    },
    is_selected: { type: Boolean, default: false },
    client_comment: { type: String, maxlength: 500, trim: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

PhotoSchema.index({ room_id: 1, watermark_status: 1 });
PhotoSchema.index({ room_id: 1, is_selected: 1 });

export const Photo = mongoose.model<IPhoto>('Photo', PhotoSchema);
