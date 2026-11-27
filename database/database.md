# Database Design Document

## Wedding Filmography — MongoDB Atlas Database Architecture

| Field | Detail |
| :--- | :--- |
| **Project** | Wedding Filmography — Web Platform |
| **Database Engine** | MongoDB Atlas (v6.0+) |
| **Object Data Modeling (ODM)** | Mongoose v8+ (Node.js / TypeScript) |
| **Reference Documents** | [DFD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/DFD.md), [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md), [architecture.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/architecture.md) |
| **Storage & Caching** | Cloudflare R2 (Private/Public Media), Redis (BullMQ Job Queue) |
| **Date** | 27 November 2026 |

---

## Table of Contents

1. [Entity-Relationship Diagram (ERD)](#1-entity-relationship-diagram-erd)
2. [Collection List](#2-collection-list)
3. [Schema Definitions](#3-schema-definitions)
4. [Relationships & Embedding Strategy](#4-relationships--embedding-strategy)
5. [Indexing Strategy](#5-indexing-strategy)
6. [Validation Rules (Schema & Business Constraints)](#6-validation-rules-schema--business-constraints)
7. [Aggregation Pipelines](#7-aggregation-pipelines)
8. [Transactions & Atomicity Strategies](#8-transactions--atomicity-strategies)
9. [Sample Data (BSON/JSON)](#9-sample-data-bsonjson)
10. [Mongoose Schema Implementations (TypeScript)](#10-mongoose-schema-implementations-typescript)

---

## 1. Entity-Relationship Diagram (ERD)

The diagram below maps all collections, embedded documents, foreign key references, and cardinalities as established in [DFD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/DFD.md) and [architecture.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/architecture.md).

```mermaid
erDiagram
    ADMIN_USER {
        ObjectId _id PK
        string email UK
        string password_hash
        string role
        string refresh_token_hash
        string reset_token
        date reset_token_expires_at
        date created_at
        date updated_at
    }

    SITE_SETTINGS {
        ObjectId _id PK
        string phone
        string email
        string address
        string whatsapp_number
        object social_links
        string logo_key
        object brand_colours
        object smtp_config
        array seasons
        string google_map_embed
        date updated_at
    }

    HOME_PAGE_CONTENT {
        ObjectId _id PK
        array slider_videos
        string intro_heading
        string intro_text
        array featured_items
        string cta_book_label
        string cta_packages_label
        boolean cta_book_visible
        boolean cta_packages_visible
        date updated_at
    }

    PACKAGE {
        ObjectId _id PK
        string name
        string type
        decimal price
        object season_prices
        string inclusions
        int edited_photos
        string video_length
        int team_size
        decimal advance_amount
        boolean is_visible
        int sort_order
        date created_at
    }

    BOOKING {
        ObjectId _id PK
        string idempotency_key UK
        string order_id UK "Sparse, null until approved"
        string client_name
        string phone
        string email
        ObjectId package_id FK
        object package_snapshot "Frozen price & tier data"
        date event_date
        string event_type
        string venue
        string special_requests
        string booking_status
        string payment_status
        decimal remaining_balance
        array payments "Embedded array of installments"
        date created_at
        date updated_at
    }

    EVENT {
        ObjectId _id PK
        ObjectId booking_id FK,UK "1:1 with approved Booking"
        string event_status
        array status_history "Embedded array of milestones"
        boolean conflict_acknowledged
    }

    PHOTO_ROOM {
        ObjectId _id PK
        string room_name
        string watermark_text
        string description
        int selection_limit
        string password "bcrypt hash if protected"
        date expiry_date
        string private_link_token UK "32-char crypto random"
        boolean is_locked
        ObjectId booking_id FK
        date submitted_at
        date created_at
    }

    PHOTO {
        ObjectId _id PK
        ObjectId room_id FK
        string original_key "Private R2 key"
        string watermarked_key "Public CDN R2 key"
        string watermark_status "pending | ready | failed"
        boolean is_selected "Updated on each toggle"
        string client_comment "Max 500 chars"
        int sort_order
        date created_at
    }

    PAYMENT_METHOD {
        ObjectId _id PK
        string method_name
        string account_number
        string account_name
        string bank_name
        string branch
        string routing_number
        string instructions
        boolean is_enabled
        int sort_order
    }

    PORTFOLIO_ITEM {
        ObjectId _id PK
        string media_type "photo | video"
        string category "Photography | Cinematography"
        string image_key
        string youtube_url
        string youtube_id
        string package_tier
        boolean is_featured
        int sort_order
        date created_at
    }

    TESTIMONIAL {
        ObjectId _id PK
        string client_name
        string photo_key
        string quote
        int rating
        boolean is_visible
        int sort_order
        date created_at
    }

    ABOUT_CONTENT {
        ObjectId _id PK
        string story_text
        string why_choose_us
        array achievements
        date updated_at
    }

    TEAM_MEMBER {
        ObjectId _id PK
        string name
        string role
        string photo_key
        int sort_order
        boolean is_visible
    }

    CONTACT_MESSAGE {
        ObjectId _id PK
        string name
        string email
        string message
        boolean is_read
        date created_at
    }

    EMAIL_LOG {
        ObjectId _id PK
        ObjectId booking_id FK
        string email_type
        string recipient
        string status "sent | failed"
        string error
        date sent_at
    }

    COUNTER {
        string _id PK "'order_id'"
        int seq
    }

    BOOKING ||--o{ PACKAGE : "references base package"
    BOOKING ||--|| EVENT : "spawns on approval 1:1"
    BOOKING ||--o{ PHOTO_ROOM : "can link 1:N"
    BOOKING ||--o{ EMAIL_LOG : "has audit trail 1:N"
    PHOTO_ROOM ||--|{ PHOTO : "contains 1:N"
```

---

## 2. Collection List

MongoDB Atlas houses **16 distinct collections** (referenced as `DS1` through `DS13` in [DFD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/DFD.md)):

| DFD Store | Collection Name | Purpose | Volumetrics | Storage Strategy |
|---|---|---|---|---|
| `DS10` | `admin_users` | Authentication, authorization & password resets | 1–5 documents | Standard collection |
| `DS7` | `site_settings` | Contacts, social URLs, logo, seasons & SMTP | 1 document | Singleton pattern |
| `DS7/DS8` | `home_content` | Landing page video slider, intros, and CTA buttons | 1 document | Singleton pattern |
| `DS2` | `packages` | Service package tiers and seasonal pricing | 5–20 documents | Low write, high read |
| `DS1` | `bookings` | Customer bookings, frozen snapshots & payment installments | ~300–600 docs/year | Document-rich, highly indexed |
| `DS5` | `events` | Post-production workflow milestones (1:1 with approved bookings) | ~300–600 docs/year | Standard collection |
| `DS3` | `photo_rooms` | Client photo review rooms with link token access & locks | 50–200 docs/year | Standard collection |
| `DS4` | `photos` | Uploaded event photographs per room | 50,000–300,000 docs/year | Normalized (avoids 16MB document limit) |
| `DS6` | `payment_methods` | Mobile wallets (bKash/Rocket/Nagad) & bank accounts | 3–10 documents | Low write, cached |
| `DS8` | `portfolio_items` | Photos & YouTube links for public portfolio gallery | 50–300 documents | High read, indexed |
| `DS9` | `testimonials` | Client reviews, quotes, and star ratings | 20–100 documents | High read |
| `DS7` | `about_content` | Backstory, accolades, and culture | 1 document | Singleton pattern |
| `DS7` | `team_members` | Studio professionals, roles, and headshots | 5–20 documents | Standard collection |
| `DS12` | `contact_messages` | Inbound customer inquiries from public contact form | 300–1,000 docs/year | Append-heavy |
| `DS11` | `email_logs` | Audit trail for all transactional email attempts | 1,500–5,000 docs/year | Append-only audit store |
| `DS13` | `counters` | Atomic sequence counter for sequential Order IDs (`00001 WFG`) | 1 document (`order_id`) | Atomic concurrency lock |

---

## 3. Schema Definitions

Below is the field-by-field specification for each collection matching the constraints in PRD and DFD.

### 3.1 `admin_users` (`DS10`)
*Internal administrators who manage the control panel.*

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

### 3.2 `site_settings` (`DS7`)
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

### 3.3 `home_content`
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

### 3.4 `packages` (`DS2`)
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

### 3.5 `bookings` (`DS1`)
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
| `package_snapshot` | Object | Required | Frozen snapshot at checkout: `{ package_id: ObjectId, name: String, type: String, applied_price: Decimal128, season: String, advance_amount: Decimal128 }` |
| `event_date` | Date | Required, Indexed | Date of the ceremony/event |
| `event_type` | String | Required, Enum: `['Wedding', 'Reception', 'Engagement', 'Haldi', 'Other']` | Type of event |
| `venue` | String | Optional, Trim | Ceremony venue / hall details |
| `special_requests` | String | Optional, Trim | Client remarks or customized requirements |
| `booking_status` | String | Required, Enum: `['Pending', 'Approved', 'Rejected']`, Indexed | Approval state of the overall booking |
| `payment_status` | String | Required, Enum: `['Unpaid', 'Advance Paid', 'Fully Paid', 'Payment Rejected']`, Indexed | Aggregate payment verification state |
| `remaining_balance` | Decimal128 | Required, Min: `0` | Calculated balance: `package_snapshot.applied_price - sum(verified payments)` |
| `payments` | Array of Objects | Default: `[]` | Embedded payment transactions array (see sub-schema below) |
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

### 3.6 `events` (`DS5`)
*Workflow production milestones and assignment for approved bookings.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Event Record ID |
| `booking_id` | ObjectId | Required, Unique, Ref: `'Booking'` | 1:1 foreign reference to approved booking |
| `event_status` | String | Required, Enum: `['Pending', 'Confirmed', 'Shoot Done', 'Editing', 'Delivered']`, Indexed | Production status |
| `status_history` | Array of Objects | Default: `[]` | Audit trail: `[{ status: String, changed_at: Date, changed_by: String }]` |
| `conflict_acknowledged`| Boolean | Default: `false` | Flag if booking was approved despite multiple bookings on date |

### 3.7 `photo_rooms` (`DS3`)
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

### 3.8 `photos` (`DS4`)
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

### 3.9 `payment_methods` (`DS6`)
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

### 3.10 `portfolio_items` (`DS8`)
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

### 3.11 `testimonials` (`DS9`)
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

### 3.12 `about_content`
*Static corporate backstory, accolades, and culture.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Singleton ID |
| `story_text` | String | Required | Backstory copy |
| `why_choose_us` | String | Required | Unique selling propositions |
| `achievements` | Array of Objects | Default: `[]` | `[{ title: String, description: String, year: Number }]` |
| `updated_at` | Date | Required | Mutation timestamp |

### 3.13 `team_members`
*Key studio professionals and role designations.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Member ID |
| `name` | String | Required, Trim | Team member name |
| `role` | String | Required, Trim | e.g., `'Lead Cinematographer'`, `'Chief Editor'` |
| `photo_key` | String | Required, Trim | Cloudflare R2 key for headshot |
| `sort_order` | Number | Default: `0` | Order on About page |
| `is_visible` | Boolean | Default: `true` | Visibility toggle |

### 3.14 `contact_messages` (`DS12`)
*Inbound leads submitted through the Contact Us form.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Primary Key | Message ID |
| `name` | String | Required, Trim | Sender name |
| `email` | String | Required, Trim, Lowercase | Sender email address |
| `message` | String | Required, Trim | Inquiry body |
| `is_read` | Boolean | Default: `false`, Indexed | Read status in admin panel |
| `created_at` | Date | Required, Indexed | Submission timestamp |

### 3.15 `email_logs` (`DS11`)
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

### 3.16 `counters` (`DS13`)
*Atomic sequence counters for generating formatted identifiers.*

| Field | BSON Type | Constraints | Description |
|---|---|---|---|
| `_id` | String | Primary Key | Counter identity (`'order_id'`) |
| `seq` | Number | Required, Default: `0` | Auto-incrementing numerical counter |

---

## 4. Relationships & Embedding Strategy

```
+-----------------------------------------------------------------------------------------+
| ENTITY RELATIONSHIP      | PATTERN      | ARCHITECTURAL JUSTIFICATION                   |
+-----------------------------------------------------------------------------------------+
| Booking -> Payments      | Embedded     | A client makes 1–3 installments. Embedding    |
|                          | Array        | enables atomic balance updates and zero joins |
|                          |              | when loading booking + payment history.       |
+-----------------------------------------------------------------------------------------+
| Booking -> Package       | Embedded     | Historical package prices change. Freezing a  |
| Snapshot                 | Object       | snapshot prevents historical price mutation   |
|                          |              | on old invoices/receipts.                     |
+-----------------------------------------------------------------------------------------+
| Photo Room -> Photos     | Referenced   | A room contains 500–1,500 photos. Storing     |
|                          | Collection   | them inside one document exceeds MongoDB's    |
|                          |              | 16MB document limit and causes memory spikes. |
|                          |              | Deletion strategy: When a PhotoRoom is deleted|
|                          |              | by admin, an application hook / service       |
|                          |              | triggers cascade: `Photo.deleteMany({room_id})`|
|                          |              | and bulk R2 deleteObjects for S3 prefix.      |
+-----------------------------------------------------------------------------------------+
| Booking -> Event         | Referenced   | Clean 1:1 separation between client-facing    |
|                          | (1:1)        | sales requests and studio production workflow |
|                          |              | (Shoot Done -> Editing -> Delivery).          |
+-----------------------------------------------------------------------------------------+
| Event -> Status History  | Embedded     | Production transitions (5–8 changes max) stay |
|                          | Array        | localized inside the Event document.          |
+-----------------------------------------------------------------------------------------+
```

---

## 5. Indexing Strategy

Indexes match access patterns defined across DFD processes:

```javascript
// ==========================================
// 1. BOOKINGS (DS1)
// ==========================================
db.bookings.createIndex({ "idempotency_key": 1 }, { unique: true });
db.bookings.createIndex({ "order_id": 1 }, { unique: true, sparse: true });
db.bookings.createIndex({ "booking_status": 1, "created_at": -1 });
db.bookings.createIndex({ "event_date": 1 });
db.bookings.createIndex({ "payment_status": 1 });
db.bookings.createIndex({ "phone": 1, "email": 1 });

// ==========================================
// 2. PHOTO ROOMS & PHOTOS (DS3, DS4)
// ==========================================
db.photo_rooms.createIndex({ "private_link_token": 1 }, { unique: true });
// Standard index on expiry_date for querying expiration state (NOT a TTL index, to preserve room history and admin records)
db.photo_rooms.createIndex({ "expiry_date": 1 });

db.photos.createIndex({ "room_id": 1, "watermark_status": 1 });
db.photos.createIndex({ "room_id": 1, "is_selected": 1 });
db.photos.createIndex({ "room_id": 1, "sort_order": 1 });

// ==========================================
// 3. EVENTS (DS5)
// ==========================================
db.events.createIndex({ "booking_id": 1 }, { unique: true });
db.events.createIndex({ "event_status": 1 });

// ==========================================
// 4. PORTFOLIO & TESTIMONIALS (DS8, DS9)
// ==========================================
db.portfolio_items.createIndex({ "category": 1, "package_tier": 1, "sort_order": 1 });
db.portfolio_items.createIndex({ "is_featured": 1, "sort_order": 1 });
db.testimonials.createIndex({ "is_visible": 1, "sort_order": 1 });

// ==========================================
// 5. CONTACT MESSAGES & EMAIL LOGS (DS11, DS12)
// ==========================================
db.contact_messages.createIndex({ "is_read": 1, "created_at": -1 });
db.email_logs.createIndex({ "booking_id": 1, "sent_at": -1 });
db.email_logs.createIndex({ "status": 1 });
```

---

## 6. Validation Rules (Schema & Business Constraints)

### 6.1 MongoDB Native Schema Validation (`$jsonSchema`)

```javascript
db.createCollection("bookings", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: [
        "idempotency_key",
        "client_name",
        "phone",
        "email",
        "package_id",
        "package_snapshot",
        "event_date",
        "event_type",
        "booking_status",
        "payment_status",
        "remaining_balance"
      ],
      properties: {
        idempotency_key: {
          bsonType: "string",
          description: "Must be a valid UUID string"
        },
        client_name: {
          bsonType: "string",
          minLength: 2,
          maxLength: 100,
          description: "Client name must be 2-100 characters"
        },
        phone: {
          bsonType: "string",
          pattern: "^(?:\\+88|88)?(01[3-9]\\d{8})$",
          description: "Must match valid Bangladeshi mobile format"
        },
        email: {
          bsonType: "string",
          pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
          description: "Must be a valid email format"
        },
        booking_status: {
          enum: ["Pending", "Approved", "Rejected"],
          description: "Strict workflow enum"
        },
        payment_status: {
          enum: ["Unpaid", "Advance Paid", "Fully Paid", "Payment Rejected"],
          description: "Strict payment status enum"
        },
        remaining_balance: {
          bsonType: ["decimal", "double", "int", "long"],
          minimum: 0,
          description: "Balance must never drop below 0"
        }
      }
    }
  }
});
```

---

## 7. Aggregation Pipelines

### 7.1 Payments Report Pipeline (`report.service.ts` / `P5.1`)
*Aggregates financial metrics, payment statuses, and channel breakdowns:*

```javascript
export const getMonthlyFinancialReport = async (startDate, endDate) => {
  return await db.bookings.aggregate([
    {
      $match: {
        created_at: { $gte: startDate, $lte: endDate },
        booking_status: { $ne: "Rejected" }
      }
    },
    {
      $facet: {
        overall_totals: [
          {
            $group: {
              _id: null,
              total_contract_value: { $sum: { $toDecimal: "$package_snapshot.applied_price" } },
              total_outstanding_balance: { $sum: { $toDecimal: "$remaining_balance" } },
              total_bookings: { $sum: 1 }
            }
          }
        ],
        payments_by_method: [
          { $unwind: "$payments" },
          { $match: { "payments.status": "Verified" } },
          {
            $group: {
              _id: "$payments.method",
              total_collected: { $sum: { $toDecimal: "$payments.amount" } },
              transaction_count: { $sum: 1 }
            }
          }
        ],
        payments_by_status: [
          {
            $group: {
              _id: "$payment_status",
              count: { $sum: 1 },
              balance: { $sum: { $toDecimal: "$remaining_balance" } }
            }
          }
        ]
      }
    }
  ]);
};
```

### 7.2 Monthly Calendar & Events Overview (`event.service.ts` / `P4.1`)
*Retrieves all production events for a calendar month with client metadata:*

```javascript
export const getMonthlyCalendarEvents = async (year, month) => {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);

  return await db.events.aggregate([
    {
      $lookup: {
        from: "bookings",
        localField: "booking_id",
        foreignField: "_id",
        as: "booking"
      }
    },
    { $unwind: "$booking" },
    {
      $match: {
        "booking.event_date": { $gte: start, $lte: end },
        "booking.booking_status": "Approved"
      }
    },
    {
      $project: {
        _id: 1,
        event_status: 1,
        conflict_acknowledged: 1,
        "booking.order_id": 1,
        "booking.client_name": 1,
        "booking.phone": 1,
        "booking.event_date": 1,
        "booking.event_type": 1,
        "booking.venue": 1,
        "booking.package_snapshot.name": 1,
        "booking.remaining_balance": 1,
        "booking.payment_status": 1
      }
    },
    { $sort: { "booking.event_date": 1 } }
  ]);
};
```

---

## 8. Transactions & Atomicity Strategies

### 8.1 Atomic Order ID Allocation & Booking Approval (`P2.6`)

```javascript
import mongoose from 'mongoose';

export async function approveBookingAtomic(bookingId: string) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 1. Atomic increment of sequential counter
    const counterDoc = await mongoose.model('Counter').findOneAndUpdate(
      { _id: 'order_id' },
      { $inc: { seq: 1 } },
      { upsert: true, new: true, session }
    );

    const formattedOrderId = `${String(counterDoc.seq).padStart(5, '0')} WFG`;

    // 2. Update booking record
    const updatedBooking = await mongoose.model('Booking').findOneAndUpdate(
      { _id: bookingId, booking_status: 'Pending' },
      {
        $set: {
          order_id: formattedOrderId,
          booking_status: 'Approved',
          updated_at: new Date()
        }
      },
      { new: true, session }
    );

    if (!updatedBooking) {
      throw new Error('Booking already processed or not found');
    }

    // 3. Create 1:1 Event entry
    await mongoose.model('Event').create(
      [
        {
          booking_id: updatedBooking._id,
          event_status: 'Confirmed',
          status_history: [
            {
              status: 'Confirmed',
              changed_at: new Date(),
              changed_by: 'admin'
            }
          ]
        }
      ],
      { session }
    );

    await session.commitTransaction();
    return updatedBooking;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
```

### 8.2 Safe Photo Selection Toggling with Strict Limit Check (`P3.8`)

```javascript
export async function togglePhotoSelection(roomId: string, photoId: string, selectState: boolean) {
  const room = await mongoose.model('PhotoRoom').findById(roomId);
  if (!room || room.is_locked || (room.expiry_date && room.expiry_date < new Date())) {
    throw new Error('Room is locked or has expired');
  }

  if (selectState === true) {
    const currentSelectedCount = await mongoose.model('Photo').countDocuments({
      room_id: roomId,
      is_selected: true
    });

    if (currentSelectedCount >= room.selection_limit) {
      throw new Error(`Selection limit of ${room.selection_limit} reached`);
    }
  }

  return await mongoose.model('Photo').findOneAndUpdate(
    { _id: photoId, room_id: roomId },
    { $set: { is_selected: selectState } },
    { new: true }
  );
}
```

---

## 9. Sample Data (BSON/JSON)

### 9.1 `packages` (`DS2`)
```json
{
  "_id": { "$oid": "674712000000000000000001" },
  "name": "Gold Combination (Photo + Cinema)",
  "type": "Combined",
  "price": { "$numberDecimal": "65000.00" },
  "season_prices": {
    "Wedding Season": { "$numberDecimal": "75000.00" },
    "Off-Season": { "$numberDecimal": "60000.00" }
  },
  "inclusions": "2 Senior Photographers, 2 Cinematographers, Full event coverage, 100 edited portraits, 15-20 min cinematic trailer.",
  "edited_photos": 100,
  "video_length": "15-20 minutes",
  "team_size": 4,
  "advance_amount": { "$numberDecimal": "20000.00" },
  "is_visible": true,
  "sort_order": 1,
  "created_at": { "$date": "2026-11-27T10:00:00.000Z" }
}
```

### 9.2 `bookings` (`DS1`)
```json
{
  "_id": { "$oid": "674712000000000000000010" },
  "idempotency_key": "c890f5a7-932d-4f18-bb28-98e3b2bfa120",
  "order_id": "00001 WFG",
  "client_name": "Tanzid Hossain & Nusrat Jahan",
  "phone": "01711002233",
  "email": "tanzid.wedding@example.com",
  "package_id": { "$oid": "674712000000000000000001" },
  "package_snapshot": {
    "package_id": { "$oid": "674712000000000000000001" },
    "name": "Gold Combination (Photo + Cinema)",
    "type": "Combined",
    "applied_price": { "$numberDecimal": "75000.00" },
    "season": "Wedding Season",
    "advance_amount": { "$numberDecimal": "20000.00" }
  },
  "event_date": { "$date": "2026-12-15T18:00:00.000Z" },
  "event_type": "Wedding",
  "venue": "Sena Kunja Hall, Dhaka Cantonment",
  "special_requests": "Focus on natural candid moments and traditional rituals.",
  "booking_status": "Approved",
  "payment_status": "Advance Paid",
  "remaining_balance": { "$numberDecimal": "55000.00" },
  "payments": [
    {
      "_id": { "$oid": "674712000000000000000021" },
      "method": "bKash",
      "transaction_id": "BLM890123XA",
      "sender_number": "01711002233",
      "amount": { "$numberDecimal": "20000.00" },
      "screenshot_key": "private/screenshots/674712000000000000000010/bkash_proof.png",
      "status": "Verified",
      "verified_at": { "$date": "2026-11-27T12:00:00.000Z" },
      "notes": "Verified against bKash merchant statement.",
      "created_at": { "$date": "2026-11-27T11:30:00.000Z" }
    }
  ],
  "created_at": { "$date": "2026-11-27T11:30:00.000Z" },
  "updated_at": { "$date": "2026-11-27T12:00:00.000Z" }
}
```

### 9.3 `photo_rooms` (`DS3`)
```json
{
  "_id": { "$oid": "674712000000000000000030" },
  "room_name": "Tanzid & Nusrat - Wedding Day Selection",
  "watermark_text": "Wedding Filmography - Proof Only",
  "description": "Please select your 100 best portrait photos for specialized skin retouching and album design.",
  "selection_limit": 100,
  "password": null,
  "expiry_date": { "$date": "2027-01-15T23:59:59.000Z" },
  "private_link_token": "j9X_k4R2_v8PqL01mZxTw99A",
  "is_locked": false,
  "booking_id": { "$oid": "674712000000000000000010" },
  "submitted_at": null,
  "created_at": { "$date": "2026-12-18T10:00:00.000Z" }
}
```

---

## 10. Mongoose Schema Implementations (TypeScript)

### 10.1 `src/models/Booking.model.ts`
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

### 10.2 `src/models/PhotoRoom.model.ts` & `src/models/Photo.model.ts`
```typescript
import mongoose, { Schema, Document, Types } from 'mongoose';

// ==========================================
// PHOTO ROOM (DS3)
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
// PHOTO (DS4)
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

### 10.3 `src/models/Package.model.ts` (`DS2`)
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

### 10.4 `src/models/Event.model.ts` (`DS5`)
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

### 10.5 `src/models/Counter.model.ts` (`DS13`)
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

### 10.6 `src/models/AdminUser.model.ts` (`DS10`)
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

### 10.7 `src/models/SiteSettings.model.ts` (`DS7`)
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

### 10.8 `src/models/HomePageContent.model.ts`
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

### 10.9 `src/models/PaymentMethod.model.ts` (`DS6`)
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

### 10.10 `src/models/PortfolioItem.model.ts` (`DS8`)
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

### 10.11 `src/models/Testimonial.model.ts` (`DS9`)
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

### 10.12 `src/models/AboutContent.model.ts` & `src/models/TeamMember.model.ts`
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

### 10.13 `src/models/ContactMessage.model.ts` (`DS12`) & `src/models/EmailLog.model.ts` (`DS11`)
```typescript
import mongoose, { Schema, Document, Types } from 'mongoose';

// ==========================================
// CONTACT MESSAGE (DS12)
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
// EMAIL LOG (DS11)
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
