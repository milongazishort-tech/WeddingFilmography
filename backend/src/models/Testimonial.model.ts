import mongoose, { Schema, Document } from 'mongoose';

export interface ITestimonial extends Document {
  client_name: string;
  photo_key?: string;
  quote: string;
  rating: number;
  is_visible: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const TestimonialSchema = new Schema<ITestimonial>(
  {
    client_name: { type: String, required: true, trim: true },
    photo_key: { type: String, trim: true },
    quote: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    is_visible: { type: Boolean, default: true, index: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const Testimonial = mongoose.model<ITestimonial>('Testimonial', TestimonialSchema);
