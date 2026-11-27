export interface IPackageItem {
  _id: string;
  name: string;
  type: string;
  base_price: string;
  original_price?: string | null;
  applied_price: string;
  active_season: string | null;
  inclusions: string;
  edited_photos: number;
  video_length: string;
  team_size: number;
  advance_amount: string;
  cover_image?: string | null;
  sort_order: number;
}

export interface IPaymentMethodItem {
  _id: string;
  method_name: string;
  account_number: string;
  account_name: string;
  instructions?: string;
  bank_name?: string;
  branch?: string;
  routing_number?: string;
}

export interface IPortfolioMediaItem {
  _id: string;
  media_type: 'photo' | 'video';
  category: 'Photography' | 'Cinematography';
  image_url: string | null;
  youtube_url?: string;
  youtube_id?: string;
  package_tier: string;
  is_featured: boolean;
  sort_order: number;
}

export interface IBookingResponseData {
  booking_id: string;
  client_name: string;
  event_date: string;
  booking_status: string;
  payment_status: string;
  package_name: string;
  applied_price: string;
  advance_required: string;
  remaining_balance: string;
}
