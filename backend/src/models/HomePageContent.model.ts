import mongoose, { Schema, Document } from 'mongoose';

export interface ISliderVideo {
  youtube_url: string;
  youtube_id: string;
  sort_order: number;
}

export interface IFeaturedItem {
  type: 'photo' | 'video';
  key_or_url: string;
  sort_order: number;
}

export interface IHomePageContent extends Document {
  slider_videos: ISliderVideo[];
  intro_heading: string;
  intro_text: string;
  featured_items: IFeaturedItem[];
  cta_book_label: string;
  cta_packages_label: string;
  cta_book_visible: boolean;
  cta_packages_visible: boolean;
  updated_at: Date;
}

const HomePageContentSchema = new Schema<IHomePageContent>(
  {
    slider_videos: [
      {
        youtube_url: { type: String, required: true },
        youtube_id: { type: String, required: true },
        sort_order: { type: Number, default: 0 }
      }
    ],
    intro_heading: { type: String, required: true, trim: true },
    intro_text: { type: String, required: true, trim: true },
    featured_items: [
      {
        type: { type: String, enum: ['photo', 'video'], required: true },
        key_or_url: { type: String, required: true },
        sort_order: { type: Number, default: 0 }
      }
    ],
    cta_book_label: { type: String, default: 'Book Now' },
    cta_packages_label: { type: String, default: 'View Packages' },
    cta_book_visible: { type: Boolean, default: true },
    cta_packages_visible: { type: Boolean, default: true }
  },
  {
    timestamps: { createdAt: false, updatedAt: 'updated_at' }
  }
);

export const HomePageContent = mongoose.model<IHomePageContent>('HomePageContent', HomePageContentSchema);
