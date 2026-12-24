import mongoose, { Schema, Document, Types } from 'mongoose';

// ==========================================
// CONTACT MESSAGE
// ==========================================
export interface IContactMessage extends Document {
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  reply_message?: string;
  replied_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    message: { type: String, required: true, trim: true },
    is_read: { type: Boolean, default: false, index: true },
    reply_message: { type: String, trim: true },
    replied_at: { type: Date }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

ContactMessageSchema.index({ is_read: 1, created_at: -1 });

export const ContactMessage = mongoose.model<IContactMessage>('ContactMessage', ContactMessageSchema);

// ==========================================
// EMAIL LOG
// ==========================================
export interface IEmailLog extends Document {
  booking_id?: Types.ObjectId | null;
  email_type: 'booking_received' | 'booking_confirmed' | 'booking_rejected' | 'admin_notification' | 'room_link' | 'contact_reply';
  recipient: string;
  status: 'sent' | 'failed';
  error?: string;
  sent_at: Date;
}

const EmailLogSchema = new Schema<IEmailLog>({
  booking_id: { type: Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
  email_type: {
    type: String,
    required: true,
    enum: ['booking_received', 'booking_confirmed', 'booking_rejected', 'admin_notification', 'room_link', 'contact_reply']
  },
  recipient: { type: String, required: true, trim: true },
  status: { type: String, required: true, enum: ['sent', 'failed'], index: true },
  error: { type: String, trim: true },
  sent_at: { type: Date, default: Date.now, index: true }
});

EmailLogSchema.index({ booking_id: 1, sent_at: -1 });

export const EmailLog = mongoose.model<IEmailLog>('EmailLog', EmailLogSchema);
