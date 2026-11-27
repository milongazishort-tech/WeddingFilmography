import mongoose, { Schema, Document } from 'mongoose';

export interface ITeamMember extends Document {
  name: string;
  role: string;
  photo_key: string;
  sort_order: number;
  is_visible: boolean;
  created_at: Date;
  updated_at: Date;
}

const TeamMemberSchema = new Schema<ITeamMember>(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    photo_key: { type: String, required: true, trim: true },
    sort_order: { type: Number, default: 0 },
    is_visible: { type: Boolean, default: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const TeamMember = mongoose.model<ITeamMember>('TeamMember', TeamMemberSchema);
