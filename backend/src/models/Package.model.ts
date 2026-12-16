import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPackage extends Document {
  name: string;
  type: 'Photography' | 'Cinematography' | 'Editing' | 'Combined';
  price: Types.Decimal128;
  original_price?: Types.Decimal128 | null;
  season_prices: Map<string, Types.Decimal128>;
  inclusions: string;
  edited_photos: number;
  video_length: string;
  team_size: number;
  advance_amount: Types.Decimal128;
  cover_image?: string | null;
  is_visible: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const PackageSchema = new Schema<IPackage>(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['Photography', 'Cinematography', 'Editing', 'Combined']
    },
    price: { type: Schema.Types.Decimal128, required: true },
    original_price: { type: Schema.Types.Decimal128, default: null },
    season_prices: {
      type: Map,
      of: Schema.Types.Decimal128,
      default: {}
    },
    inclusions: { type: String, required: true, trim: true },
    edited_photos: { type: Number, required: true, min: 0 },
    video_length: { type: String, required: true, trim: true },
    team_size: { type: Number, required: true, min: 1 },
    advance_amount: { type: Schema.Types.Decimal128, required: true },
    cover_image: { type: String, default: null },
    is_visible: { type: Boolean, default: true, index: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform: (_doc, ret: any) => {
        if (ret.price != null) ret.price = ret.price.toString();
        if (ret.original_price != null) ret.original_price = ret.original_price.toString();
        if (ret.advance_amount != null) ret.advance_amount = ret.advance_amount.toString();
        if (ret.season_prices && typeof ret.season_prices === 'object') {
          const formatted: Record<string, string> = {};
          const entries: Array<[string, unknown]> = ret.season_prices instanceof Map
            ? Array.from((ret.season_prices as Map<string, unknown>).entries())
            : Object.entries(ret.season_prices as Record<string, unknown>);
          for (const [k, v] of entries) {
            formatted[k] = v != null ? v.toString() : '0';
          }
          ret.season_prices = formatted;
        }
        return ret;
      }
    }
  }
);

export const Package = mongoose.model<IPackage>('Package', PackageSchema);
