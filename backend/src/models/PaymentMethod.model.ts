import mongoose, { Schema, Document } from 'mongoose';

export interface IPaymentMethod extends Document {
  method_name: string;
  account_number: string;
  account_name: string;
  bank_name?: string;
  branch?: string;
  routing_number?: string;
  instructions?: string;
  is_enabled: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const PaymentMethodSchema = new Schema<IPaymentMethod>(
  {
    method_name: { type: String, required: true, unique: true, trim: true },
    account_number: { type: String, required: true, trim: true },
    account_name: { type: String, required: true, trim: true },
    bank_name: { type: String, trim: true },
    branch: { type: String, trim: true },
    routing_number: { type: String, trim: true },
    instructions: { type: String, trim: true },
    is_enabled: { type: Boolean, default: true, index: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const PaymentMethod = mongoose.model<IPaymentMethod>('PaymentMethod', PaymentMethodSchema);
