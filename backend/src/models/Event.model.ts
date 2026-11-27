import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IStatusHistory {
  status: string;
  changed_at: Date;
  changed_by: string;
}

export interface IEvent extends Document {
  booking_id: Types.ObjectId;
  event_status: 'Pending' | 'Confirmed' | 'Shoot Done' | 'Editing' | 'Delivered';
  status_history: IStatusHistory[];
  conflict_acknowledged: boolean;
}

const EventSchema = new Schema<IEvent>({
  booking_id: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
  event_status: {
    type: String,
    required: true,
    enum: ['Pending', 'Confirmed', 'Shoot Done', 'Editing', 'Delivered'],
    default: 'Pending',
    index: true
  },
  status_history: [
    {
      status: { type: String, required: true },
      changed_at: { type: Date, default: Date.now },
      changed_by: { type: String, default: 'admin' }
    }
  ],
  conflict_acknowledged: { type: Boolean, default: false }
});

export const Event = mongoose.model<IEvent>('Event', EventSchema);
