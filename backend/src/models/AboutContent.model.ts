import mongoose, { Schema, Document } from 'mongoose';

export interface IAboutContent extends Document {
  story_text: string;
  why_choose_us: string;
  achievements: Array<{
    title: string;
    description: string;
    year: number;
  }>;
  updated_at: Date;
}

const AboutContentSchema = new Schema<IAboutContent>(
  {
    story_text: { type: String, required: true },
    why_choose_us: { type: String, required: true },
    achievements: [
      {
        title: { type: String, required: true },
        description: { type: String, required: true },
        year: { type: Number, required: true }
      }
    ]
  },
  {
    timestamps: { createdAt: false, updatedAt: 'updated_at' }
  }
);

export const AboutContent = mongoose.model<IAboutContent>('AboutContent', AboutContentSchema);
