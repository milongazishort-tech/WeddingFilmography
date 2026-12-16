import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPayment {
  _id: Types.ObjectId;
  method: string;
  transaction_id: string;
  sender_number: string;
  amount: Types.Decimal128;
  screenshot_key?: string;
  status: 'Pending' | 'Verified' | 'Rejected';
  verified_at?: Date;
  notes?: string;
  created_at: Date;
}

export interface IPackageSnapshot {
  package_id: Types.ObjectId;
  name: string;
  type: string;
  applied_price: Types.Decimal128;
  season?: string;
  advance_amount: Types.Decimal128;
}

export interface IBooking extends Document {
  idempotency_key: string;
  order_id?: string;
  client_name: string;
  phone: string;
  email: string;
  package_id: Types.ObjectId;
  package_snapshot: IPackageSnapshot;
  event_date: Date;
  event_type: 'Wedding' | 'Reception' | 'Engagement' | 'Haldi' | 'Other';
  venue?: string;
  special_requests?: string;
  booking_status: 'Pending' | 'Approved' | 'Rejected';
  payment_status: 'Unpaid' | 'Advance Paid' | 'Fully Paid' | 'Payment Rejected';
  remaining_balance: Types.Decimal128;
  payments: IPayment[];
  created_at: Date;
  updated_at: Date;
}

const PaymentSubSchema = new Schema<IPayment>({
  method: { type: String, required: true, trim: true },
  transaction_id: { type: String, required: true, trim: true },
  sender_number: { type: String, default: 'N/A', trim: true },
  amount: { type: Schema.Types.Decimal128, required: true },
  screenshot_key: { type: String, trim: true },
  status: { type: String, enum: ['Pending', 'Verified', 'Rejected'], default: 'Pending' },
  verified_at: { type: Date },
  notes: { type: String, trim: true },
  created_at: { type: Date, default: Date.now }
});

const BookingSchema = new Schema<IBooking>(
  {
    idempotency_key: { type: String, required: true, unique: true, trim: true },
    order_id: { type: String, unique: true, sparse: true, trim: true },
    client_name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    package_id: { type: Schema.Types.ObjectId, ref: 'Package', required: true, index: true },
    package_snapshot: {
      package_id: { type: Schema.Types.ObjectId, required: true },
      name: { type: String, required: true },
      type: { type: String, required: true },
      applied_price: { type: Schema.Types.Decimal128, required: true },
      season: { type: String },
      advance_amount: { type: Schema.Types.Decimal128, required: true }
    },
    event_date: { type: Date, required: true, index: true },
    event_type: {
      type: String,
      required: true,
      enum: ['Wedding', 'Reception', 'Engagement', 'Haldi', 'Other']
    },
    venue: { type: String, trim: true },
    special_requests: { type: String, trim: true },
    booking_status: {
      type: String,
      required: true,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
      index: true
    },
    payment_status: {
      type: String,
      required: true,
      enum: ['Unpaid', 'Advance Paid', 'Fully Paid', 'Payment Rejected'],
      default: 'Unpaid',
      index: true
    },
    remaining_balance: { type: Schema.Types.Decimal128, required: true },
    payments: [PaymentSubSchema]
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform: (_doc, ret: any) => {
        if (ret.remaining_balance != null) {
          ret.remaining_balance = ret.remaining_balance.toString();
        }
        if (ret.package_snapshot) {
          if (ret.package_snapshot.applied_price != null) {
            ret.package_snapshot.applied_price = ret.package_snapshot.applied_price.toString();
          }
          if (ret.package_snapshot.advance_amount != null) {
            ret.package_snapshot.advance_amount = ret.package_snapshot.advance_amount.toString();
          }
        }
        if (Array.isArray(ret.payments)) {
          ret.payments = ret.payments.map((p: any) => ({
            ...p,
            amount: p.amount != null ? p.amount.toString() : '0'
          }));
        }
        return ret;
      }
    }
  }
);

BookingSchema.index({ booking_status: 1, created_at: -1 });

export const Booking = mongoose.model<IBooking>('Booking', BookingSchema);
