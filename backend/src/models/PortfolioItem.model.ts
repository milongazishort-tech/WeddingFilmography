import mongoose, { Schema, Document } from 'mongoose';

export interface IPortfolioItem extends Document {
  media_type: 'photo' | 'video';
  category: 'Photography' | 'Cinematography';
  image_key?: string;
  youtube_url?: string;
  youtube_id?: string;
  package_tier: string;
  is_featured: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const PortfolioItemSchema = new Schema<IPortfolioItem>(
  {
    media_type: { type: String, required: true, enum: ['photo', 'video'] },
    category: { type: String, required: true, enum: ['Photography', 'Cinematography'], index: true },
    image_key: {
      type: String,
      trim: true,
      required: function (this: IPortfolioItem) {
        return this.media_type === 'photo';
      }
    },
    youtube_url: {
      type: String,
      trim: true,
      required: function (this: IPortfolioItem) {
        return this.media_type === 'video';
      }
    },
    youtube_id: {
      type: String,
      trim: true,
      required: function (this: IPortfolioItem) {
        return this.media_type === 'video';
      }
    },
    package_tier: { type: String, required: true, trim: true, index: true },
    is_featured: { type: Boolean, default: false, index: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

PortfolioItemSchema.index({ category: 1, package_tier: 1, sort_order: 1 });

export const PortfolioItem = mongoose.model<IPortfolioItem>('PortfolioItem', PortfolioItemSchema);
