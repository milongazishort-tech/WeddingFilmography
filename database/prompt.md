# Wedding Filmography — Master Engineering & Development Blueprint (`prompt.md`)

This master implementation prompt outlines the **exact, end-to-end, phase-by-phase development roadmap** for building the **Wedding Filmography Platform**. It is strictly synthesized from and aligned with:
- `PRD.md` (Product Requirements Document)
- `architecture.md` (System Architecture & Tech Stack)
- `DFD.md` (Data Flow Diagrams & Process Logic)
- `database.md` & `database-schema.md` (Database Models, Indexes & Validations)
- `api-spec.md` (REST API Specification, Versioning & Error Handling)

---

## 1. System Architecture & Tech Stack Summary

```
Frontend: Next.js 14 (App Router) + TypeScript + Tailwind CSS + Lucide Icons + Framer Motion
Backend:  Express.js (Layered Monolith) + TypeScript + Mongoose + Zod + JWT Cookies
Database: MongoDB Atlas (Replica Set with Transactions & Decimal128)
Storage:  Cloudflare R2 (S3-compatible API, private & public buckets with CORS configuration)
Worker:   BullMQ + Redis + sharp (Watermarking background queue)
Email:    Resend / SendGrid API (with Nodemailer SMTP fallback)
Receipts: pdfkit (Server-side PDF generation)
```

---

## 2. Directory Structure & Workspace Setup

```
Wedding-filmography/
├── frontend/                                   # Next.js 14 App Router
│   ├── public/                                 # Static logos, fonts, fallbacks
│   ├── src/
│   │   ├── app/                                # App Router pages and layouts
│   │   │   ├── (public)/                       # Public consumer routes (Home, Packages, Portfolio, About, Contact)
│   │   │   ├── (gallery)/                      # Client photo selection room (/gallery/[token])
│   │   │   ├── (admin)/                        # Admin back-office (/admin/dashboard, bookings, events, etc.)
│   │   │   └── api/v1/internal/revalidate/     # Next.js ISR on-demand revalidation route handler (shared secret)
│   │   ├── components/                         # UI design system & layout components
│   │   │   ├── ui/                             # Buttons, Modals, Inputs, Cards, Badges, Tables
│   │   │   ├── public/                         # Video slider, Package cards, Portfolio grid, Contact form
│   │   │   ├── gallery/                        # Masonry grid, Photo modal, Real-time counter, Floating submit bar
│   │   │   └── admin/                          # Calendar view, Booking drawer, File uploader, Metric cards
│   │   ├── hooks/                              # Custom hooks (useRoomSelection, useAuth, useDebounce)
│   │   ├── lib/                                # Axios/Fetch API client, Zod schemas, helper utils
│   │   ├── types/                              # Shared TypeScript definitions
│   │   └── middleware.ts                       # Edge route protection for /admin routes
│   ├── package.json
│   ├── tailwind.config.ts
│   └── tsconfig.json
│
└── backend/                                    # Express.js REST API
    ├── src/
    │   ├── config/                             # DB connection, Redis, R2 S3 Client, Env parser
    │   ├── constants/                          # Error codes, Enums, Default configs
    │   ├── controllers/                        # HTTP request/response handlers
    │   ├── middlewares/                        # auth, errorHandler, rateLimiter, validate(Zod)
    │   ├── models/                             # Mongoose schemas & interfaces (14 models)
    │   ├── repositories/                       # Database access layer & aggregations
    │   ├── routes/                             # Express routers (/public, /rooms, /admin, /internal)
    │   ├── services/                           # Core business logic (Booking, Payment, Room, Email, Watermark)
    │   ├── workers/                            # BullMQ watermark queue consumer (watermark.worker.ts)
    │   ├── utils/                              # AppError, logger, pdfGenerator, tokenGenerator
    │   ├── app.ts                              # Express application configuration
    │   └── server.ts                           # Entrypoint: DB connect + HTTP listener
    ├── package.json
    ├── tsconfig.json
    └── .env.example
```

---

## 3. Phased Implementation Roadmap

```mermaid
flowchart TD
    P1[Phase 1: Environment & Project Scaffolding] --> P2[Phase 2: Database Layer & Data Access]
    P2 --> P3[Phase 3: Core API Services & Infrastructure]
    P3 --> P4[Phase 4: Admin Authentication & Security]
    P4 --> P5[Phase 5: Public Experience & Booking Checkout]
    P5 --> P6[Phase 6: Admin Back-Office Management]
    P6 --> P7[Phase 7: Photo Selection Room Engine]
    P7 --> P8[Phase 8: Financial Reporting & Site Settings]
    P8 --> P9[Phase 9: Verification, Testing & Hardening]
```

---

## Phase 1: Environment & Project Scaffolding

### Objective
Initialize frontend and backend workspaces, enforce strict TypeScript compiler settings, setup environment variables, Cloudflare R2 CORS policies, and configure container/process infrastructure.

### Step-by-Step Instructions

1. **Backend Initialization:**
   - Initialize Node.js project: `npm init -y` inside `backend/`.
   - Install dependencies:
     ```bash
     npm install express mongoose dotenv cors helmet cookie-parser morgan winston zod bcryptjs jsonwebtoken @aws-sdk/client-s3 @aws-sdk/s3-request-presigner bullmq ioredis sharp pdfkit nodemailer resend
     npm install -D typescript @types/node @types/express @types/cors @types/cookie-parser @types/morgan @types/bcryptjs @types/jsonwebtoken @types/pdfkit @types/nodemailer tsx
     ```
   - In `backend/package.json`, configure runnable scripts:
     ```json
     "scripts": {
       "dev": "tsx watch src/server.ts",
       "worker": "tsx src/workers/watermark.worker.ts",
       "build": "tsc",
       "start": "node dist/server.js",
       "start:worker": "node dist/workers/watermark.worker.js"
     }
     ```
   - Configure `backend/tsconfig.json` with strict mode, target `ES2022`, module `NodeNext`, moduleResolution `NodeNext`.
   - Create `backend/.env.example` containing:
     ```env
     PORT=5000
     NODE_ENV=development
     MONGODB_URI=mongodb+srv://...
     REDIS_HOST=127.0.0.1
     REDIS_PORT=6379
     JWT_ACCESS_SECRET=your_jwt_access_secret_32_bytes_min
     JWT_REFRESH_SECRET=your_jwt_refresh_secret_32_bytes_min
     R2_ACCOUNT_ID=...
     R2_ACCESS_KEY_ID=...
     R2_SECRET_ACCESS_KEY=...
     R2_PRIVATE_BUCKET=wfg-private
     R2_PUBLIC_BUCKET=wfg-public
     R2_PUBLIC_DOMAIN=https://pub-r2.weddingfilmography.com
     INTERNAL_REVALIDATION_SECRET=your_revalidate_shared_secret
     FRONTEND_URL=http://localhost:3000
     ```

2. **Frontend Initialization:**
   - Initialize Next.js 14:
     ```bash
     npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
     ```
   - Install client dependencies:
     ```bash
     npm install axios lucide-react framer-motion clsx tailwind-merge date-fns react-dropzone sonner
     ```
   - Configure Tailwind color palette matching `site_settings.brand_colours` (Dark slate `#0D0D0D`, Gold accent `#D4AF37`, Neutral surfaces `#1A1A1A`).

3. **Cloudflare R2 CORS Policy Setup:**
   - On the Cloudflare R2 private bucket (`wfg-private`), configure CORS to allow browser direct PUT uploads:
     ```json
     [
       {
         "AllowedOrigins": ["http://localhost:3000", "https://weddingfilmography.com"],
         "AllowedMethods": ["GET", "PUT", "HEAD"],
         "AllowedHeaders": ["*"],
         "ExposeHeaders": ["ETag"],
         "MaxAgeSeconds": 3600
       }
     ]
     ```

4. **Database & Redis Connections (`backend/src/config/`):**
   - Implement `database.ts`: Connect to MongoDB Atlas using `mongoose.connect()`, enabling automatic index creation in development and pool sizing (`maxPoolSize: 50`).
   - Implement `redis.ts`: Initialize `ioredis` client for BullMQ job queue.
   - Implement `s3.ts`: Instantiate `@aws-sdk/client-s3` configured for Cloudflare R2 endpoint (`https://<account_id>.r2.cloudflarestorage.com`).

---

## Phase 2: Database Layer & Data Access

### Objective
Create all 14 Mongoose schemas, TypeScript interfaces, and validation rules adhering strictly to `database-schema.md` and `database.md`.

### Step-by-Step Instructions

1. **Implement Core Models (`backend/src/models/`):**
   1. **`AdminUser.model.ts`**: Email (unique, lowercase), password hash, role (`admin` | `staff`), refresh token hash, password reset token.
   2. **`Package.model.ts`**: Name, service type enum, price (`Decimal128`), `season_prices` (Map of `Decimal128`), inclusions, edited photo count, video length, team size, advance amount (`Decimal128`), `is_visible`, `sort_order`, timestamps (`created_at`, `updated_at`).
   3. **`Booking.model.ts`**:
      - `idempotency_key` (unique, indexed)
      - `order_id` (unique, sparse, formatted `00001 WFG`)
      - Client name, phone (11-digit regex), email
      - `package_id` (`ref: 'Package'`, indexed)
      - `package_snapshot`: `{ package_id, name, type, applied_price, season, advance_amount }`
      - Event date, type enum, venue, special requests
      - `booking_status`: `'Pending'` | `'Approved'` | `'Rejected'` (indexed with `created_at: -1`)
      - `payment_status`: `'Unpaid'` | `'Advance Paid'` | `'Fully Paid'` | `'Payment Rejected'`
      - `remaining_balance` (`Decimal128`, min 0)
      - Embedded `payments` array (method, transaction_id, sender_number, amount, screenshot_key, status, verified_at, notes, created_at)
      - Timestamps (`created_at`, `updated_at`)
   4. **`Event.model.ts`**: `booking_id` (unique ref), `event_status` enum, `status_history` audit array, `conflict_acknowledged` boolean.
   5. **`PhotoRoom.model.ts`**: `room_name`, `watermark_text`, `selection_limit` (min 1), `password` (bcrypt hash or null), `expiry_date` (regular index, non-TTL), `private_link_token` (32-char hex, unique, indexed), `is_locked`, `booking_id` (indexed ref), `submitted_at`, timestamps.
   6. **`Photo.model.ts`**: `room_id` (indexed ref), `original_key`, `watermarked_key`, `watermark_status` enum (`pending`, `ready`, `failed`), `is_selected`, `client_comment`, `sort_order`, compound indexes (`{ room_id: 1, watermark_status: 1 }` and `{ room_id: 1, is_selected: 1 }`), timestamps.
   7. **`Counter.model.ts`**: `_id: string`, `seq: number` for atomic sequential order ID generation.
   8. **`PaymentMethod.model.ts`**: `method_name` (unique, trim), `account_number`, `account_name`, bank details, `is_enabled`, `sort_order`, timestamps.
   9. **`PortfolioItem.model.ts`**: `media_type` (`photo` | `video`), `category`, conditional validation (`image_key` required if photo; `youtube_url` & `youtube_id` required if video), `package_tier`, `is_featured`, `sort_order`, timestamps.
   10. **`Testimonial.model.ts`**: `client_name`, `photo_key`, `quote`, `rating` (1-5), `is_visible`, `sort_order`, timestamps.
   11. **`AboutContent.model.ts`**: `story_text`, `why_choose_us`, `achievements` array, `updated_at`.
   12. **`TeamMember.model.ts`**: `name`, `role`, `photo_key`, `sort_order`, `is_visible`, timestamps.
   13. **`SiteSettings.model.ts`**: Phone, email, address, whatsapp, social links, `brand_colours`, `smtp_config`, `seasons` array, `google_map_embed`, `updated_at`.
   14. **`ContactMessage.model.ts`** & **`EmailLog.model.ts`**: Inquiries and transactional email logs with status indexing.

2. **Database Seeding (`backend/src/utils/seed.ts`):**
   - Create initial administrator account if no admin exists (`admin@weddingfilmography.com` with bcrypt-hashed password).
   - Seed default `site_settings`, default `payment_methods` (bKash Merchant, Bank Transfer), and initial `counter` document (`{ _id: 'order_id', seq: 0 }`).

---

## Phase 3: Core API Services & Infrastructure

### Objective
Implement cross-cutting utilities, centralized error handling, Zod validation middleware, rate limiters, and background watermarking worker.

### Step-by-Step Instructions

1. **Centralized Error Handling & AppError (`backend/src/utils/AppError.ts`, `backend/src/middlewares/errorHandler.ts`):**
   - Implement `AppError` class with `statusCode`, `code`, `isOperational`, and `details`.
   - Setup global `errorHandler` catching Zod errors (422), Mongoose duplicate keys (409), CastErrors (400), JWT expired/invalid (401), and internal exceptions (500) with sanitized production output.

2. **Request Validation Middleware (`backend/src/middlewares/validate.ts`):**
   - Create generic Zod validator middleware:
     ```typescript
     export const validate = (schema: AnyZodSchema) => async (req, res, next) => { ... };
     ```

3. **Cloudflare R2 Storage Service (`backend/src/services/storage.service.ts`):**
   - `getPresignedUploadUrl(key, contentType, expiresIn)`: Generate PutObject presigned URL using `@aws-sdk/s3-request-presigner`.
   - `deleteObject(key)` and `deleteFolder(prefix)`: Remove private/public keys upon photo or room deletion.

4. **Watermarking Background Worker (`backend/src/workers/watermark.worker.ts`):**
   - Define BullMQ `Queue` ('watermark-queue') and `Worker`.
   - In worker process:
     1. Download `original_key` from private R2 bucket into a buffer.
     2. Create SVG overlay containing repeated diagonal semi-transparent watermark text (`watermark_text`).
     3. Process with `sharp(buffer).composite([{ input: svgOverlay }]).webp({ quality: 80 }).toBuffer()`.
     4. Upload watermarked WebP to public R2 bucket (`public/watermarked/{roomId}/{photoId}.webp`).
     5. Update `Photo` document: `watermark_status = 'ready'`, `watermarked_key = ...`.
     6. Handle failures with retry attempts (up to 3) before marking `watermark_status = 'failed'`.

5. **Email Service (`backend/src/services/email.service.ts`):**
   - Support Resend/SendGrid API with Nodemailer SMTP fallback based on `site_settings.smtp_config`.
   - Implement email templates: `booking_received`, `booking_confirmed` (with PDF attachment), `booking_rejected`, `admin_notification`, `room_link`.
   - Record every dispatch in `email_logs`. Ensure email failures do not roll back DB transactions.

6. **PDF Generation Service (`backend/src/services/pdf.service.ts`):**
   - Generate official A4 PDF payment receipts using `pdfkit`.
   - Include company logo, Order ID, client details, package snapshot, verified payment installments, remaining balance, and terms.

---

## Phase 4: Admin Authentication & Security

### Objective
Implement secure HttpOnly cookie-based JWT authentication, refresh token rotation, password reset flows, and route protection guards.

### Step-by-Step Instructions

1. **Authentication Controller & Routes (`backend/src/controllers/auth.controller.ts`, `backend/src/routes/admin/auth.routes.ts`):**
   - **`POST /api/v1/admin/auth/login`**:
     - Rate-limited to 5 requests per 15 minutes.
     - Validate email and password with bcrypt.
     - Generate 15-min Access Token and 7-day Refresh Token.
     - Hash refresh token (SHA-256) and save to `admin_users.refresh_token_hash`.
     - Set signed HttpOnly cookies: `access_token` and `refresh_token`.
   - **`POST /api/v1/admin/auth/refresh`**:
     - Read `refresh_token` cookie, verify signature.
     - Verify SHA-256 hash matches database.
     - Issue new `access_token` cookie.
   - **`POST /api/v1/admin/auth/logout`**:
     - Wipe `refresh_token_hash` in DB, clear both cookies.
   - **`POST /api/v1/admin/auth/forgot-password`** & **`POST /api/v1/admin/auth/reset-password`**:
     - Generate crypto reset token, hash and store with 1-hour expiry, send reset email.

2. **Authentication Middleware (`backend/src/middlewares/auth.ts`):**
   - `requireAdmin`: Extract JWT from `req.cookies.access_token` or `Authorization` header. Verify signature and inject `req.user`.

3. **Frontend Edge Middleware (`frontend/src/middleware.ts`):**
   - Intercept `/admin/*` routes (except `/admin/login`). Check for presence of `access_token` cookie; redirect to `/admin/login` if absent.

---

## Phase 5: Public Experience & Booking Checkout

### Objective
Build the client-facing website with dynamic season pricing, portfolio filtering, and atomic booking checkout with payment verification.

### Step-by-Step Instructions

1. **Public API Endpoints (`backend/src/routes/public.routes.ts`):**
   - `GET /api/v1/public/home`: Homepage content, slider videos, CTA buttons.
   - `GET /api/v1/public/packages`: Published packages with active season price calculation.
   - `GET /api/v1/public/portfolio`: Filterable media items by category and tier.
   - `GET /api/v1/public/testimonials`: Published customer reviews.
   - `GET /api/v1/public/about`: Studio story, achievements, team members.
   - `GET /api/v1/public/contact-info`: Studio contact details and Google map embed.
   - `GET /api/v1/public/payment-methods`: Enabled payment receiving channels.
   - `POST /api/v1/public/contact`: Save contact inquiry.

2. **Booking Submission Flow (`POST /api/v1/public/bookings`):**
   - Require `X-Idempotency-Key` header. Check for existing booking with key; return existing if found.
   - Read `package_id`, fetch current package, determine current season from `site_settings.seasons` against `event_date`.
   - Freeze `package_snapshot` (`package_id`, `name`, `type`, `applied_price`, `season`, `advance_amount`).
   - Calculate initial `remaining_balance = applied_price`.
   - If payment details provided, upload screenshot to `private/screenshots/` and append to `payments` with `status: 'Pending'`.
   - Save booking with `booking_status: 'Pending'`, `payment_status: 'Unpaid'`.
   - Trigger asynchronous `admin_notification` email and client `booking_received` acknowledgment email.

3. **Frontend Public Pages (`frontend/src/app/(public)/`):**
   - **Home Page (`/`)**: Hero cinematic video slider, introductory headline, featured highlight carousel, packages CTA.
   - **Packages Page (`/packages`)**: Tier cards (Silver, Gold, Platinum), date selector displaying dynamically calculated seasonal price, inclusions checklist, "Book Package" direct button.
   - **Portfolio Page (`/portfolio`)**: Dual tab (Photography / Cinematography), masonry image grid with lightbox modal, embedded responsive YouTube players for wedding films.
   - **About Page (`/about`)**: Studio narrative, achievement timeline, team showcase cards.
   - **Contact Page (`/contact`)**: Contact form with client-side Zod validation, interactive Google map iframe embed, direct WhatsApp chat floating action button.
   - **Checkout Modal / Page (`/book`)**:
     - Pre-fills selected package and date.
     - Shows dynamic price breakdown (Total, Required Advance, Remaining Balance).
     - Renders active payment methods (bKash Merchant, Bank details) with one-click copy account number.
     - Captures transaction ID, sender phone, and screenshot upload.
     - Enforces idempotency key on submit button to prevent double billing.

---

## Phase 6: Admin Back-Office Management

### Objective
Implement the complete administrative dashboard: booking approval workflows, installment tracking, monthly production calendar, and CMS management with on-demand ISR revalidation.

### Step-by-Step Instructions

1. **Admin Bookings & Payment Logic (`backend/src/services/booking.service.ts`):**
   - **`GET /api/v1/admin/bookings`**: Pagination, text search on client/order_id/phone, status filters.
   - **`PATCH /api/v1/admin/bookings/:id/status` (Approval Flow)**:
     - Execute within a **MongoDB Session Transaction**:
       1. Set `booking_status = 'Approved'`.
       2. Increment counter atomically: `Counter.findByIdAndUpdate('order_id', { $inc: { seq: 1 } })`.
       3. Format `order_id` (e.g. `00001 WFG`).
       4. Create 1:1 `Event` document with `event_status: 'Confirmed'`.
     - Outside transaction: Generate PDF payment receipt with `pdfkit`, enqueue `booking_confirmed` email with attachment.
   - **`POST /api/v1/admin/bookings/:id/payments`**: Add installment, recalculate `remaining_balance` and `payment_status` (`Advance Paid` vs `Fully Paid`).
   - **`PATCH /api/v1/admin/bookings/:id/payments/:pId`**: Verify or reject installment.
   - **`GET /api/v1/admin/bookings/:id/receipt`**: Stream PDF receipt to client.

2. **Monthly Events & Calendar Service (`backend/src/services/event.service.ts`):**
   - **`GET /api/v1/admin/events/calendar`**: Aggregation pipeline grouping events by date for given year/month.
   - Detect date conflicts (2+ events on same date); return `date_conflicts` warning list.
   - **`PATCH /api/v1/admin/events/:id/status`**: Update milestone (`Confirmed` -> `Shoot Done` -> `Editing` -> `Delivered`) and append to `status_history`.
   - **`POST /api/v1/admin/events/:id/acknowledge-conflict`**: Set `conflict_acknowledged: true`.

3. **Admin CMS Management & Next.js ISR Revalidation (`backend/src/routes/admin/cms.routes.ts`, `frontend/src/app/api/v1/internal/revalidate/route.ts`):**
   - Full CRUD endpoints for Packages, Portfolio Items, Testimonials, About Content, Team Members.
   - When CMS data is modified, Express calls the Next.js Route Handler `POST http://localhost:3000/api/v1/internal/revalidate` with header `X-Revalidate-Secret: <INTERNAL_REVALIDATION_SECRET>`, triggering `revalidatePath('/packages')` immediately.

4. **Frontend Admin Views (`frontend/src/app/(admin)/`):**
   - **Dashboard Overview (`/admin/dashboard`)**: Metric cards (Monthly revenue, pending approvals, upcoming shoots this week, photo rooms expiring soon).
   - **Bookings View (`/admin/bookings`)**: Searchable data table with status badges, slide-over drawer for booking details, payment installment manager with verification buttons, PDF receipt download button.
   - **Events View (`/admin/events`)**: Toggle between Calendar grid view and Table view; visual conflict warning badges on multi-booked dates; dropdown to update production milestones.
   - **CMS Management (`/admin/cms/*`)**: Form editors for homepage sliders, package pricing/seasons, portfolio media uploader, and testimonial editor.

---

## Phase 7: Photo Selection Room Engine

### Objective
Deliver the private photo selection gallery featuring Cloudflare R2 presigned uploads, background watermarking, real-time client selection auto-saving, and selection locking.

### Step-by-Step Instructions

1. **Admin Room Creation & Direct R2 Upload (`backend/src/services/room.service.ts`):**
   - **`POST /api/v1/admin/rooms`**: Create room, generate 32-character `private_link_token`, hash optional client password.
   - **`POST /api/v1/admin/rooms/:id/photos/presign`**: Accept array of file metadata, generate R2 presigned PUT URLs (`private/originals/{roomId}/{uuid}.jpg`).
   - Browser uploads high-res originals directly to R2 (utilizing bucket CORS headers).
   - **`POST /api/v1/admin/rooms/:id/photos/uploaded`**: Confirm uploaded files, create `Photo` records with `watermark_status: 'pending'`, push jobs to BullMQ.
   - **`GET /api/v1/admin/rooms/:id/watermark-status`**: Poll queue progress (`total`, `ready`, `pending`, `failed`).
   - **`PATCH /api/v1/admin/rooms/:id/lock`**: Manually lock/unlock room.
   - **`GET /api/v1/admin/rooms/:id/export-selections`**: Generate and download CSV/TXT file listing selected photo IDs, original keys, and client comments.

2. **Client Gallery APIs (`backend/src/routes/room.routes.ts`):**
   - Protected by `roomAuth` middleware (verifies token, checks `expiry_date` vs current time, verifies password cookie if password set).
   - **`GET /api/v1/rooms/:token`**: Room metadata, selection limit, current count, lock status.
   - **`POST /api/v1/rooms/:token/verify-password`**: Check bcrypt password, set `room_session_<token>` cookie.
   - **`GET /api/v1/rooms/:token/photos`**: Paginated watermarked photos (`watermark_status: 'ready'`), selection flags, and client comments.
   - **`PATCH /api/v1/rooms/:token/photos/:photoId/select`**: Auto-save toggle. Guard against room lock or selection limit overflow.
   - **`PATCH /api/v1/rooms/:token/photos/:photoId/comment`**: Auto-save retouching comment.
   - **`POST /api/v1/rooms/:token/submit`**: Set `is_locked: true`, record `submitted_at`, send email notification to admin.

3. **Frontend Client Gallery UI (`frontend/src/app/(gallery)/gallery/[token]/`):**
   - **Password Gate Screen**: Clean branded card prompting for password if gallery is protected.
   - **Gallery Top Navigation Bar**:
     - Room title and instructions.
     - Real-time animated counter (`Selected: 42 / 100`).
     - Filter tabs: `All Photos`, `Selected Only`, `Unselected`.
   - **Masonry Photo Grid**:
     - Fast responsive image cards showing watermarked WebP.
     - Instant checkmark toggle button with optimistic UI state.
     - Comment button opening comment dialog.
   - **Photo Lightbox Modal**:
     - Full-screen high-res preview, keyboard arrow navigation (`Left`, `Right`, `Space` to select).
     - Retouching comment textarea with auto-save debounce.
   - **Floating Submit Bar**:
     - Sticky bottom progress indicator.
     - "Submit Selections" button enabled when at least 1 photo selected (or reached target limit).
     - Confirmation modal before permanent submission locking.
   - **Post-Submission Locked Banner**:
     - Read-only gallery view showing green checkmarks and notice: *"Selections finalized and locked on [Date]. Editing in progress."*

---

## Phase 8: Financial Reporting & Site Settings

### Objective
Implement monthly financial reporting with aggregations, CSV/PDF report exports, contact inbox, and site-wide branding/SMTP configuration.

### Step-by-Step Instructions

1. **Financial Reports Aggregation (`backend/src/services/report.service.ts`):**
   - Implement pipeline querying `bookings` matching `event_date` within month/year range:
     ```javascript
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
         ]
       }
     }
     ```
   - Export endpoints: `GET /api/v1/admin/reports/payments/export?format=csv|pdf`.

2. **Site Settings & Inquiries Management:**
   - **`GET /api/v1/admin/settings`** and **`PUT /api/v1/admin/settings`**: Configure brand colors, logo key, seasonal date windows (`start_mmdd`, `end_mmdd`), and SMTP credentials.
   - **`POST /api/v1/admin/settings/test-email`**: Send live test email to verify credentials.
   - **`GET /api/v1/admin/contacts`**: View inquiries, mark read, or delete.

3. **Frontend Reports & Settings UI (`frontend/src/app/(admin)/`):**
   - **Reports Screen (`/admin/reports`)**: Date-range picker, summary cards (Total contract value, collected cash, outstanding receivables), breakdown charts by payment channel, one-click CSV and PDF download buttons.
   - **Settings Screen (`/admin/settings`)**: Tabbed configuration interface (Branding, Season definitions, SMTP configuration with "Test Connection" button, Studio contact info).
   - **Contact Inbox (`/admin/contacts`)**: Tabular list of inquiries with read/unread toggle and reply shortcut.

---

## Phase 9: Verification, Testing & Hardening

### Objective
Perform end-to-end integration tests, data validation checks, rate limit validations, and deployment readiness checks.

### Step-by-Step Instructions

1. **Automated Integration & Unit Testing:**
   - Write Vitest/Jest suites for:
     - `BookingService`: Verify atomic order ID generation, seasonal price calculation, and remaining balance updates.
     - `WatermarkWorker`: Verify Sharp image transformation, SVG overlay scaling, and R2 public upload.
     - `PdfService`: Ensure generated PDF stream contains valid headers and metadata.
     - `AuthMiddleware`: Verify rejection of expired tokens and CSRF token enforcement.
     - `RoomService`: Verify limit overflow rejection (`400`) and locked gallery mutation rejection (`403`).

2. **Security & Performance Hardening:**
   - Enable Helmet security headers (CSP, HSTS, frameguard).
   - Audit CORS configuration (strict origin whitelist matching frontend domain).
   - Validate that MongoDB queries leverage compound indexes via `explain('executionStats')`.
   - Verify rate limiters block brute force on login and booking checkout.
   - Confirm all monetary operations strictly use `Decimal128` and `$toDecimal` to eliminate floating-point rounding errors.

3. **Production Deployment Configuration:**
   - Frontend: Vercel deployment with environment variables and Next.js rewrites to backend API.
   - Backend: Railway / Render Docker container running Express.js and BullMQ worker process.
   - Database: MongoDB Atlas dedicated cluster with automated daily snapshots.
   - Redis: Railway Redis / Upstash Redis cluster.
   - Cloudflare R2: Configure custom domains, lifecycle rules, and CORS configuration on buckets.

---

## 4. Developer Instructions & Operating Principles

1. **Strict Spec Compliance:** Never invent undocumented fields or endpoints. Every database field must strictly match `database-schema.md`, and every API route must match `api-spec.md`.
2. **Atomic Operations:** Always use MongoDB transactions (`session.withTransaction`) for operations that mutate multiple related documents (e.g. Booking Approval + Counter + Event creation).
3. **No Direct Secret Exposure:** Never return password hashes, refresh token hashes, or raw SMTP API keys in API responses.
4. **Optimistic UI with Robust Rollback:** For client gallery photo selection clicks, toggle UI checkmarks instantly and handle network failure gracefully with toast alerts.
5. **Decoupled Asynchronous Tasks:** Always delegate watermarking, email dispatching, and R2 cleanup to background queues or non-blocking async handlers.
