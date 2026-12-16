import mongoose, { Schema, Document } from 'mongoose';

export interface ISeasonRange {
  name: string;
  start_mmdd: string;
  end_mmdd: string;
}

export interface ISiteSettings extends Document {
  phone: string;
  email: string;
  address: string;
  whatsapp_number: string;
  social_links: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
    tiktok?: string;
  };
  logo_key: string;
  brand_colours: {
    primary: string;
    secondary: string;
  };
  smtp_config: {
    provider: string;
    api_key: string;
    from_name: string;
    from_email: string;
  };
  seasons: ISeasonRange[];
  google_map_embed?: string;
  updated_at: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    phone: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    whatsapp_number: { type: String, required: true, trim: true },
    social_links: {
      facebook: { type: String, default: '' },
      instagram: { type: String, default: '' },
      youtube: { type: String, default: '' },
      tiktok: { type: String, default: '' }
    },
    logo_key: { type: String, default: 'branding/logo.png' },
    brand_colours: {
      primary: { type: String, default: '#000000' },
      secondary: { type: String, default: '#D4AF37' }
    },
    smtp_config: {
      provider: { type: String, default: 'resend' },
      api_key: { type: String, default: '' },
      from_name: { type: String, default: 'Wedding Filmography' },
      from_email: { type: String, default: 'bookings@weddingfilmography.com' }
    },
    seasons: [
      {
        name: { type: String, required: true },
        start_mmdd: { type: String, required: true },
        end_mmdd: { type: String, required: true }
      }
    ],
    google_map_embed: { type: String, default: '' }
  },
  {
    timestamps: { createdAt: false, updatedAt: 'updated_at' }
  }
);

export const SiteSettings = mongoose.model<ISiteSettings>('SiteSettings', SiteSettingsSchema);
