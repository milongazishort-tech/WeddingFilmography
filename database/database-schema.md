# Database Schema Specifications & Mongoose Models

## Wedding Filmography — MongoDB Atlas & TypeScript Implementation

| Field | Detail |
| :--- | :--- |
| **Project** | Wedding Filmography — Web Platform |
| **Database Engine** | MongoDB Atlas (v6.0+) |
| **Object Data Modeling (ODM)** | Mongoose v8+ (Node.js / TypeScript) |
| **Source Specification** | [database.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/database.md) |
| **Architecture Reference** | [architecture.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/architecture.md) |
| **Date** | 27 November 2026 |

---

## Table of Contents

1. [Schema Overview & Conventions](#1-schema-overview--conventions)
2. [Tabular Schema Definitions (16 Collections)](#2-tabular-schema-definitions-16-collections)
   - [2.1 Admin Users (`admin_users`)](#21-admin-users-admin_users)
   - [2.2 Site Settings (`site_settings`)](#22-site-settings-site_settings)
   - [2.3 Home Page Content (`home_content`)](#23-home-page-content-home_content)
   - [2.4 Packages (`packages`)](#24-packages-packages)
   - [2.5 Bookings & Payments (`bookings`)](#25-bookings--payments-bookings)
   - [2.6 Production Events (`events`)](#26-production-events-events)
   - [2.7 Photo Selection Rooms (`photo_rooms`)](#27-photo-selection-rooms-photo_rooms)
   - [2.8 Room Photos (`photos`)](#28-room-photos-photos)
   - [2.9 Payment Methods (`payment_methods`)](#29-payment-methods-payment_methods)
   - [2.10 Portfolio Items (`portfolio_items`)](#210-portfolio-items-portfolio_items)
   - [2.11 Testimonials (`testimonials`)](#211-testimonials-testimonials)
   - [2.12 About Page Content (`about_content`)](#212-about-page-content-about_content)
   - [2.13 Team Members (`team_members`)](#213-team-members-team_members)
   - [2.14 Contact Messages (`contact_messages`)](#214-contact-messages-contact_messages)
   - [2.15 Email Logs (`email_logs`)](#215-email-logs-email_logs)
   - [2.16 Sequential Counter (`counters`)](#216-sequential-counter-counters)
3. [Production Mongoose Models (TypeScript Implementations)](#3-production-mongoose-models-typescript-implementations)
   - [3.1 Booking.model.ts](#31-bookingmodelts)
   - [3.2 PhotoRoom.model.ts & Photo.model.ts](#32-photoroommodelts--photomodelts)
   - [3.3 Package.model.ts](#33-packagemodelts)
   - [3.4 Event.model.ts](#34-eventmodelts)
   - [3.5 Counter.model.ts](#35-countermodelts)
   - [3.6 AdminUser.model.ts](#36-adminusermodelts)
   - [3.7 SiteSettings.model.ts](#37-sitesettingsmodelts)
   - [3.8 HomePageContent.model.ts](#38-homepagecontentmodelts)
   - [3.9 PaymentMethod.model.ts](#39-paymentmethodmodelts)
   - [3.10 PortfolioItem.model.ts](#310-portfolioitemmodelts)
   - [3.11 Testimonial.model.ts](#311-testimonialmodelts)
   - [3.12 AboutContent.model.ts & TeamMember.model.ts](#312-aboutcontentmodelts--teammembermodelts)
   - [3.13 ContactMessage.model.ts & EmailLog.model.ts](#313-contactmessagemodelts--emaillogmodelts)

---

## 1. Schema Overview & Conventions

All MongoDB collections adhere to strict design standards:
- **Primary Keys:** Primary identifiers are native MongoDB `ObjectId` (`_id`), except for the `counters` collection which uses a string key (e.g. `_id: 'order_id'`).
- **Timestamps:** Standard collections use `created_at` and `updated_at` timestamps.
- **Monetary Precision:** All currency/financial values (BDT) use MongoDB `Decimal128` (or `Schema.Types.Decimal128` in Mongoose) to prevent floating-point precision loss.
- **Data Encapsulation:** High-cohesion sub-data (e.g., payment installments and package snapshots) are embedded, whereas high-volume data (e.g., individual room photos) are normalized and indexed by foreign key reference to comply with MongoDB's 16MB document limit.

---

## 2. Tabular Schema Definitions (16 Collections)

### 2.1 Admin Users (`admin_users`)
*Stores authenticated administrators who manage the control panel.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Document ID |
| `email` | String | Required, Unique, Lowercase, Trim | Admin login email address |
| `password_hash` | String | Required | bcrypt hash (cost factor ≥ 12) or argon2 |
| `role` | String | Required, Enum: `['admin', 'staff']` | Access privilege (defaults to `'admin'` for v1) |
| `refresh_token_hash` | String | Nullable | SHA-256 hash of active refresh token for invalidation |
| `reset_token` | String | Nullable, Indexed | SHA-256 hashed single-use password reset token |
| `reset_token_expires_at` | Date | Nullable | Expiry threshold (15 minutes from issue) |
| `created_at` | Date | Required | System creation timestamp |
| `updated_at` | Date | Required | System mutation timestamp |

### 2.2 Site Settings (`site_settings`)
*Global business settings, branding, email configuration, and seasonal dates.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Singleton ID |
| `phone` | String | Required, Trim | Primary contact telephone |
| `email` | String | Required, Trim | Business inquiries email |
| `address` | String | Required, Trim | Studio physical address |
| `whatsapp_number` | String | Required, Trim | WhatsApp chat number (E.164 format) |
| `social_links` | Object | Required | `{ facebook: String, instagram: String, youtube: String, tiktok: String }` |
| `logo_key` | String | Required | Cloudflare R2 object key for company logo |
| `brand_colours` | Object | Required | `{ primary: String (hex), secondary: String (hex) }` |
| `smtp_config` | Object | Required | `{ provider: String, api_key: String, from_name: String, from_email: String }` |
| `seasons` | Array of Objects | Default: `[]` | `[{ name: String, start_mmdd: String, end_mmdd: String }]` (e.g., `"10-01"` to `"02-28"`) |
| `google_map_embed` | String | Optional | Iframe embed URL for studio map |
| `updated_at` | Date | Required | Last configuration change |

### 2.3 Home Page Content (`home_content`)
*Landing page video slider, headings, and CTA button settings.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Singleton ID |
| `slider_videos` | Array of Objects | Default: `[]` | `[{ youtube_url: String, youtube_id: String, sort_order: Number }]` |
| `intro_heading` | String | Required, Trim | Headline text for company introduction |
| `intro_text` | String | Required, Trim | Paragraph description about the studio |
| `featured_items` | Array of Objects | Default: `[]` | `[{ type: 'photo' \| 'video', key_or_url: String, sort_order: Number }]` |
| `cta_book_label` | String | Required, Default: `'Book Now'` | Label for primary booking CTA |
| `cta_packages_label` | String | Required, Default: `'View Packages'` | Label for packages CTA |
| `cta_book_visible` | Boolean | Default: `true` | Visibility toggle for Book CTA |
| `cta_packages_visible` | Boolean | Default: `true` | Visibility toggle for Packages CTA |
| `updated_at` | Date | Required | Last update timestamp |

### 2.4 Packages (`packages`)
*Service package tiers and season-wise pricing.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Package ID |
| `name` | String | Required, Trim | e.g., `'Gold Photography'`, `'Platinum Cinematic'` |
| `type` | String | Required, Enum: `['Photography', 'Cinematography', 'Editing', 'Combined']` | Service classification |
| `price` | Decimal128 | Required, Min: `0` | Base non-seasonal package price (BDT) |
| `season_prices` | Map of Decimal128 | Default: `{}` | Season-keyed pricing: `{ "Wedding Season": 50000, "off_season": 40000 }` |
| `inclusions` | String | Required, Trim | Multi-line inclusions list |
| `edited_photos` | Number | Required, Min: `0` | Expected count of professionally edited retouched images |
| `video_length` | String | Required, Trim | Expected film length (e.g., `'15–20 minutes'`, `'Full Event'`) |
| `team_size` | Number | Required, Min: `1` | Number of shooters/cinematographers deployed |
| `advance_amount` | Decimal128 | Required, Min: `0` | Fixed required advance booking fee (BDT) |
| `is_visible` | Boolean | Default: `true`, Indexed | Publish toggle for public website |
| `sort_order` | Number | Default: `0`, Indexed | Layout ordering on Packages page |
| `created_at` | Date | Required | Creation timestamp |

### 2.5 Bookings & Payments (`bookings`)
*Core customer bookings, frozen package snapshot, and installment payment history.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Booking Document ID |
| `idempotency_key` | String | Required, Unique, Trim | Client-generated UUID preventing duplicate submits |
| `order_id` | String | Unique, Sparse, Nullable | Sequential ID (`00001 WFG`) assigned upon approval |
| `client_name` | String | Required, Trim | Full name of the client |
| `phone` | String | Required, Trim | Validated telephone / mobile number |
| `email` | String | Required, Trim, Lowercase | Client contact email address |
| `package_id` | ObjectId | Required, Ref: `'Package'`, Indexed | Reference to base package definition |
| `package_snapshot` | Object | Required | Frozen snapshot: `{ package_id: ObjectId, name: String, type: String, applied_price: Decimal128, season: String, advance_amount: Decimal128 }` |
| `event_date` | Date | Required, Indexed | Date of the ceremony/event |
| `event_type` | String | Required, Enum: `['Wedding', 'Reception', 'Engagement', 'Haldi', 'Other']` | Type of event |
| `venue` | String | Optional, Trim | Ceremony venue / hall details |
| `special_requests` | String | Optional, Trim | Client remarks or customized requirements |
| `booking_status` | String | Required, Enum: `['Pending', 'Approved', 'Rejected']`, Indexed | Approval state of the overall booking |
| `payment_status` | String | Required, Enum: `['Unpaid', 'Advance Paid', 'Fully Paid', 'Payment Rejected']`, Indexed | Aggregate payment verification state |
| `remaining_balance` | Decimal128 | Required, Min: `0` | Calculated balance: `package_snapshot.applied_price - sum(verified payments)` |
| `payments` | Array of Objects | Default: `[]` | Embedded payment installments array (see sub-schema below) |
| `created_at` | Date | Required, Indexed | Creation timestamp |
| `updated_at` | Date | Required | Last update timestamp |

#### Embedded Sub-Schema: `payments` (Installments)

| Sub-Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Default: `new ObjectId()` | Unique identifier for each installment |
| `method` | String | Required, Trim | e.g., `'bKash'`, `'Rocket'`, `'Nagad'`, `'Bank Transfer'` |
| `transaction_id` | String | Required, Trim | Transaction identifier issued by mobile app / bank |
| `sender_number` | String | Required, Trim | Payer mobile or bank account number |
| `amount` | Decimal128 | Required, Min: `0.01` | Amount credited in this transaction (BDT) |
| `screenshot_key` | String | Optional, Trim | Cloudflare R2 object key in `private/screenshots/` prefix |
| `status` | String | Required, Enum: `['Pending', 'Verified', 'Rejected']` | Administrative verification state |
| `verified_at` | Date | Nullable | Timestamp of verification by admin |
| `notes` | String | Optional, Trim | Internal verification comments |
| `created_at` | Date | Default: `Date.now` | Submission timestamp |

### 2.6 Production Events (`events`)
*Workflow production milestones and assignment for approved bookings.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Event Record ID |
| `booking_id` | ObjectId | Required, Unique, Ref: `'Booking'` | 1:1 foreign reference to approved booking |
| `event_status` | String | Required, Enum: `['Pending', 'Confirmed', 'Shoot Done', 'Editing', 'Delivered']`, Indexed | Production status |
| `status_history` | Array of Objects | Default: `[]` | Audit trail: `[{ status: String, changed_at: Date, changed_by: String }]` |
| `conflict_acknowledged`| Boolean | Default: `false` | Flag if booking was approved despite multiple bookings on date |

### 2.7 Photo Selection Rooms (`photo_rooms`)
*Private, time-limited galleries for client photo selection.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Room ID |
| `room_name` | String | Required, Trim | Display title (e.g., `'Rahim & Nusrat – 15 Dec 2026'`) |
| `watermark_text` | String | Required, Trim | Watermark text to overlay on photos |
| `description` | String | Required, Trim | Instructions (e.g., `'Select 100 photos for album'`) |
| `selection_limit` | Number | Required, Min: `1` | Maximum photos client can select |
| `password` | String | Nullable | Optional bcrypt-hashed password |
| `expiry_date` | Date | Nullable, Indexed | Time threshold after which access is denied |
| `private_link_token` | String | Required, Unique, Indexed | Cryptographic 32-char token (`crypto.randomBytes(24)`) |
| `is_locked` | Boolean | Default: `false`, Indexed | If true, selections and comments are frozen |
| `booking_id` | ObjectId | Optional, Ref: `'Booking'`, Indexed | Associated booking |
| `submitted_at` | Date | Nullable | Timestamp when client finalized selection |
| `created_at` | Date | Required | Creation timestamp |

### 2.8 Room Photos (`photos`)
*Individual event photographs within a selection room.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Photo ID |
| `room_id` | ObjectId | Required, Ref: `'PhotoRoom'`, Indexed | Reference to parent Photo Room |
| `original_key` | String | Required, Trim | Private R2 key (`private/originals/{roomId}/...`) |
| `watermarked_key` | String | Required, Trim | Public R2 key (`public/watermarked/{roomId}/...`) |
| `watermark_status` | String | Required, Enum: `['pending', 'ready', 'failed']`, Indexed | BullMQ watermarking worker status |
| `is_selected` | Boolean | Default: `false`, Indexed | Real-time client selection flag |
| `client_comment` | String | Optional, MaxLength: `500` | Optional retouching note for editor |
| `sort_order` | Number | Default: `0`, Indexed | Visual order within client gallery |
| `created_at` | Date | Required | Upload timestamp |

### 2.9 Payment Methods (`payment_methods`)
*Available payment receiving channels configured by admin.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Method ID |
| `method_name` | String | Required, Unique, Trim | e.g., `'bKash Personal'`, `'City Bank'` |
| `account_number` | String | Required, Trim | Account or mobile wallet number |
| `account_name` | String | Required, Trim | Registered account name |
| `bank_name` | String | Optional, Trim | Bank name (if bank transfer) |
| `branch` | String | Optional, Trim | Branch designation |
| `routing_number` | String | Optional, Trim | Electronic fund routing number |
| `instructions` | String | Optional, Trim | Instructions shown on checkout |
| `is_enabled` | Boolean | Default: `true`, Indexed | Toggle visibility on public checkout |
| `sort_order` | Number | Default: `0`, Indexed | Display sequence |

### 2.10 Portfolio Items (`portfolio_items`)
*Media entries featured in photography/cinematography galleries.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Item ID |
| `media_type` | String | Required, Enum: `['photo', 'video']` | Media category |
| `category` | String | Required, Enum: `['Photography', 'Cinematography']`, Indexed | Tab designation |
| `image_key` | String | Optional, Trim | Public R2 key if photo |
| `youtube_url` | String | Optional, Trim | YouTube link if video |
| `youtube_id` | String | Optional, Trim | Extracted 11-char YouTube ID |
| `package_tier` | String | Required, Trim, Indexed | Tag: `'Silver'`, `'Gold'`, `'Platinum'` |
| `is_featured` | Boolean | Default: `false`, Indexed | Featured on homepage grid |
| `sort_order` | Number | Default: `0`, Indexed | Sort sequence |
| `created_at` | Date | Required | Insertion timestamp |

### 2.11 Testimonials (`testimonials`)
*Customer reviews and feedback.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Testimonial ID |
| `client_name` | String | Required, Trim | Name of reviewer |
| `photo_key` | String | Optional, Trim | Cloudflare R2 key for client avatar |
| `quote` | String | Required, Trim | Review feedback text |
| `rating` | Number | Required, Min: `1`, Max: `5` | Star rating (1–5) |
| `is_visible` | Boolean | Default: `true`, Indexed | Visibility toggle |
| `sort_order` | Number | Default: `0`, Indexed | Carousel display order |
| `created_at` | Date | Required | Submission timestamp |

### 2.12 About Page Content (`about_content`)
*Static corporate backstory, accolades, and culture.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Singleton ID |
| `story_text` | String | Required | Backstory copy |
| `why_choose_us` | String | Required | Unique selling propositions |
| `achievements` | Array of Objects | Default: `[]` | `[{ title: String, description: String, year: Number }]` |
| `updated_at` | Date | Required | Mutation timestamp |

### 2.13 Team Members (`team_members`)
*Key studio professionals and role designations.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Member ID |
| `name` | String | Required, Trim | Team member name |
| `role` | String | Required, Trim | e.g., `'Lead Cinematographer'`, `'Chief Editor'` |
| `photo_key` | String | Required, Trim | Cloudflare R2 key for headshot |
| `sort_order` | Number | Default: `0` | Order on About page |
| `is_visible` | Boolean | Default: `true` | Visibility toggle |

### 2.14 Contact Messages (`contact_messages`)
*Inbound leads submitted through the Contact Us form.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Message ID |
| `name` | String | Required, Trim | Sender name |
| `email` | String | Required, Trim, Lowercase | Sender email address |
| `message` | String | Required, Trim | Inquiry body |
| `is_read` | Boolean | Default: `false`, Indexed | Read status in admin panel |
| `created_at` | Date | Required, Indexed | Submission timestamp |

### 2.15 Email Logs (`email_logs`)
*Audit log for all transactional system emails.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Log ID |
| `booking_id` | ObjectId | Nullable, Ref: `'Booking'`, Indexed | Referenced booking |
| `email_type` | String | Required, Enum: `['booking_received', 'booking_confirmed', 'booking_rejected', 'admin_notification', 'room_link']` | Email category |
| `recipient` | String | Required, Trim | Destination address |
| `status` | String | Required, Enum: `['sent', 'failed']`, Indexed | Delivery status |
| `error` | String | Optional, Trim | Exception/error details if failed |
| `sent_at` | Date | Required, Indexed | Dispatch timestamp |

### 2.16 Sequential Counter (`counters`)
*Atomic sequence counters for generating formatted identifiers.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | String | Primary Key | Counter identity (`'order_id'`) |
| `seq` | Number | Required, Default: `0` | Auto-incrementing numerical counter |

---

## 3. Production Mongoose Models (TypeScript Implementations)

The TypeScript interfaces and schemas below represent the implementation code for `src/models/` in the Express backend.

### 3.1 `Booking.model.ts`
```typescript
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
  sender_number: { type: String, required: true, trim: true },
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
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

BookingSchema.index({ booking_status: 1, created_at: -1 });

export const Booking = mongoose.model<IBooking>('Booking', BookingSchema);
```

### 3.2 `PhotoRoom.model.ts` & `Photo.model.ts`
```typescript
import mongoose, { Schema, Document, Types } from 'mongoose';

// ==========================================
// PHOTO ROOM
// ==========================================
export interface IPhotoRoom extends Document {
  room_name: string;
  watermark_text: string;
  description: string;
  selection_limit: number;
  password?: string;
  expiry_date?: Date;
  private_link_token: string;
  is_locked: boolean;
  booking_id?: Types.ObjectId;
  submitted_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const PhotoRoomSchema = new Schema<IPhotoRoom>(
  {
    room_name: { type: String, required: true, trim: true },
    watermark_text: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    selection_limit: { type: Number, required: true, min: 1 },
    password: { type: String, default: null },
    expiry_date: { type: Date, default: null, index: true },
    private_link_token: { type: String, required: true, unique: true, index: true },
    is_locked: { type: Boolean, default: false, index: true },
    booking_id: { type: Schema.Types.ObjectId, ref: 'Booking', default: null, index: true },
    submitted_at: { type: Date, default: null }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const PhotoRoom = mongoose.model<IPhotoRoom>('PhotoRoom', PhotoRoomSchema);

// ==========================================
// PHOTO
// ==========================================
export interface IPhoto extends Document {
  room_id: Types.ObjectId;
  original_key: string;
  watermarked_key: string;
  watermark_status: 'pending' | 'ready' | 'failed';
  is_selected: boolean;
  client_comment?: string;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const PhotoSchema = new Schema<IPhoto>(
  {
    room_id: { type: Schema.Types.ObjectId, ref: 'PhotoRoom', required: true, index: true },
    original_key: { type: String, required: true, trim: true },
    watermarked_key: { type: String, required: true, trim: true },
    watermark_status: {
      type: String,
      enum: ['pending', 'ready', 'failed'],
      default: 'pending'
    },
    is_selected: { type: Boolean, default: false },
    client_comment: { type: String, maxlength: 500, trim: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

PhotoSchema.index({ room_id: 1, watermark_status: 1 });
PhotoSchema.index({ room_id: 1, is_selected: 1 });

export const Photo = mongoose.model<IPhoto>('Photo', PhotoSchema);
```

### 3.3 `Package.model.ts`
```typescript
import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPackage extends Document {
  name: string;
  type: 'Photography' | 'Cinematography' | 'Editing' | 'Combined';
  price: Types.Decimal128;
  season_prices: Map<string, Types.Decimal128>;
  inclusions: string;
  edited_photos: number;
  video_length: string;
  team_size: number;
  advance_amount: Types.Decimal128;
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
    is_visible: { type: Boolean, default: true, index: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const Package = mongoose.model<IPackage>('Package', PackageSchema);
```

### 3.4 `Event.model.ts`
```typescript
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
```

### 3.5 `Counter.model.ts`
```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface ICounter extends Document {
  _id: string;
  seq: number;
}

const CounterSchema = new Schema<ICounter>({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 }
});

export const Counter = mongoose.model<ICounter>('Counter', CounterSchema);
```

### 3.6 `AdminUser.model.ts`
```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IAdminUser extends Document {
  email: string;
  password_hash: string;
  role: 'admin' | 'staff';
  refresh_token_hash?: string;
  reset_token?: string;
  reset_token_expires_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const AdminUserSchema = new Schema<IAdminUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'staff'], default: 'admin' },
    refresh_token_hash: { type: String, default: null },
    reset_token: { type: String, default: null, index: true },
    reset_token_expires_at: { type: Date, default: null }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export const AdminUser = mongoose.model<IAdminUser>('AdminUser', AdminUserSchema);
```

### 3.7 `SiteSettings.model.ts`
```typescript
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
    logo_key: { type: String, required: true },
    brand_colours: {
      primary: { type: String, default: '#000000' },
      secondary: { type: String, default: '#D4AF37' }
    },
    smtp_config: {
      provider: { type: String, default: 'resend' },
      api_key: { type: String, required: true },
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
```

### 3.8 `HomePageContent.model.ts`
```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface ISliderVideo {
  youtube_url: string;
  youtube_id: string;
  sort_order: number;
}

export interface IFeaturedItem {
  type: 'photo' | 'video';
  key_or_url: string;
  sort_order: number;
}

export interface IHomePageContent extends Document {
  slider_videos: ISliderVideo[];
  intro_heading: string;
  intro_text: string;
  featured_items: IFeaturedItem[];
  cta_book_label: string;
  cta_packages_label: string;
  cta_book_visible: boolean;
  cta_packages_visible: boolean;
  updated_at: Date;
}

const HomePageContentSchema = new Schema<IHomePageContent>(
  {
    slider_videos: [
      {
        youtube_url: { type: String, required: true },
        youtube_id: { type: String, required: true },
        sort_order: { type: Number, default: 0 }
      }
    ],
    intro_heading: { type: String, required: true, trim: true },
    intro_text: { type: String, required: true, trim: true },
    featured_items: [
      {
        type: { type: String, enum: ['photo', 'video'], required: true },
        key_or_url: { type: String, required: true },
        sort_order: { type: Number, default: 0 }
      }
    ],
    cta_book_label: { type: String, default: 'Book Now' },
    cta_packages_label: { type: String, default: 'View Packages' },
    cta_book_visible: { type: Boolean, default: true },
    cta_packages_visible: { type: Boolean, default: true }
  },
  {
    timestamps: { createdAt: false, updatedAt: 'updated_at' }
  }
);

export const HomePageContent = mongoose.model<IHomePageContent>('HomePageContent', HomePageContentSchema);
```

### 3.9 `PaymentMethod.model.ts`
```typescript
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
```

### 3.10 `PortfolioItem.model.ts`
```typescript
import mongoose, { Schema, Document } from 'mongoose';

export interface IPortfolioItem extends Document {
  media_type: 'photo' | 'video';
  category: 'Photography' | 'Cinematography';
  image_key?: string;
  youtube_url?: string;
  youtube_id?: string;
  package_tier: string;
  is_featured: boolean;
  sort_order: number;
  created_at: Date;
  updated_at: Date;
}

const PortfolioItemSchema = new Schema<IPortfolioItem>(
  {
    media_type: { type: String, required: true, enum: ['photo', 'video'] },
    category: { type: String, required: true, enum: ['Photography', 'Cinematography'], index: true },
    image_key: {
      type: String,
      trim: true,
      required: function (this: IPortfolioItem) {
        return this.media_type === 'photo';
      }
    },
    youtube_url: {
      type: String,
      trim: true,
      required: function (this: IPortfolioItem) {
        return this.media_type === 'video';
      }
    },
    youtube_id: {
      type: String,
      trim: true,
      required: function (this: IPortfolioItem) {
        return this.media_type === 'video';
      }
    },
    package_tier: { type: String, required: true, trim: true, index: true },
    is_featured: { type: Boolean, default: false, index: true },
    sort_order: { type: Number, default: 0, index: true }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

PortfolioItemSchema.index({ category: 1, package_tier: 1, sort_order: 1 });

export const PortfolioItem = mongoose.model<IPortfolioItem>('PortfolioItem', PortfolioItemSchema);
```

### 3.11 `Testimonial.model.ts`
```typescript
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
```

### 3.12 `AboutContent.model.ts` & `TeamMember.model.ts`
```typescript
import mongoose, { Schema, Document } from 'mongoose';

// ==========================================
// ABOUT CONTENT
// ==========================================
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

// ==========================================
// TEAM MEMBER
// ==========================================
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
```

### 3.13 `ContactMessage.model.ts` & `EmailLog.model.ts`
```typescript
import mongoose, { Schema, Document, Types } from 'mongoose';

// ==========================================
// CONTACT MESSAGE
// ==========================================
export interface IContactMessage extends Document {
  name: string;
  email: string;
  message: string;
  is_read: boolean;
  created_at: Date;
  updated_at: Date;
}

const ContactMessageSchema = new Schema<IContactMessage>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    message: { type: String, required: true, trim: true },
    is_read: { type: Boolean, default: false, index: true }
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
  booking_id?: Types.ObjectId;
  email_type: 'booking_received' | 'booking_confirmed' | 'booking_rejected' | 'admin_notification' | 'room_link';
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
    enum: ['booking_received', 'booking_confirmed', 'booking_rejected', 'admin_notification', 'room_link']
  },
  recipient: { type: String, required: true, trim: true },
  status: { type: String, required: true, enum: ['sent', 'failed'], index: true },
  error: { type: String, trim: true },
  sent_at: { type: Date, default: Date.now, index: true }
});

EmailLogSchema.index({ booking_id: 1, sent_at: -1 });

export const EmailLog = mongoose.model<IEmailLog>('EmailLog', EmailLogSchema);
```
