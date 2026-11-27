# System Architecture Document

## Wedding Filmography — Layered Monolith Architecture

| Field | Detail |
| :--- | :--- |
| **Project** | Wedding Filmography — Web Platform |
| **Architecture Style** | Layered Monolith |
| **Frontend** | Next.js (App Router + TypeScript) |
| **Backend** | Express.js (Node.js + TypeScript) |
| **Database** | MongoDB Atlas (via Mongoose ODM) |
| **Job Queue** | BullMQ + Redis |
| **Reference PRD** | [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md) (v2.0) |
| **Date** | 27 November 2026 |

---

## 1. Architectural Overview & Rationale

### Why a Layered Monolith?

For Wedding Filmography (target scale: ~500 bookings/year, ~50 active Photo Selection Rooms, 1 admin in v1), a **Layered Monolith** in Express.js paired with a Next.js frontend is the optimal choice:

- **Simplicity & Speed of Delivery:** One backend codebase, one deployment unit, zero inter-service network latency, and straightforward local development.
- **Strong Consistency:** Booking approval, atomic `Order ID` generation (`00001 WFG`), payment verification, and calendar event creation happen in a single backend process and can use MongoDB transactions where needed.
- **Clean Separation of Concerns:** Organizing Express.js into strict **Presentation → Service → Data Access** layers keeps business logic isolated from HTTP handling and database queries — making it easy to test and extend (for example, adding v2 multi-admin roles or a payment gateway later).

### High-Level System Context

```mermaid
flowchart TB
    subgraph Clients["Users"]
        V["Public Visitor / Client\n(Browser / Mobile)"]
        A["Business Owner / Admin\n(Browser)"]
    end

    subgraph Frontend["Frontend — Next.js (App Router)"]
        SSR["Public Pages (SSR / ISR)\nHome, Portfolio, Packages, About, Contact"]
        BOOK["Booking & Payment Flow\n(Client Components)"]
        ROOM["Photo Selection Room UI\n(Client Components)"]
        ADMINUI["Admin Panel UI\n(Protected Routes)"]
    end

    subgraph Backend["Backend — Express.js Layered Monolith"]
        API["HTTP Layer\nRoutes, Middlewares, Controllers"]
        SVC["Service Layer\nBooking, Payment, Room, Watermark, Email, CMS, Report, Contact"]
        DAL["Data Access Layer\nMongoose Models & Repositories"]
    end

    subgraph Jobs["Background Jobs — BullMQ + Redis"]
        WQ["Watermark Queue\nsharp image processing per photo"]
    end

    subgraph External["Managed Services"]
        DB[("MongoDB Atlas\nPrimary Database")]
        OBJ["Cloud Object Storage\n(Cloudflare R2)\nPrivate Originals & Screenshots\nPublic Watermarked Previews"]
        EMAIL["Email Service\n(Resend / SendGrid + Nodemailer SMTP fallback)"]
        YT["YouTube\n(Embedded Videos)"]
        REDIS[("Redis\nBullMQ queue backing store")]
    end

    V --> SSR
    V --> BOOK
    V --> ROOM
    A --> ADMINUI

    SSR -->|REST JSON| API
    BOOK -->|REST JSON| API
    ROOM -->|REST JSON| API
    ADMINUI -->|REST JSON| API

    API --> SVC
    SVC --> DAL
    DAL --> DB

    SVC -->|Enqueue watermark jobs| WQ
    WQ -->|sharp watermark + upload| OBJ
    WQ --> REDIS

    SVC -->|Presigned URLs & storage ops| OBJ
    SVC -->|Transactional Emails & PDF Receipts| EMAIL
    SSR -.->|Iframe Embeds| YT
```

---

## 2. Layered Monolith Structure

The backend enforces strict downward dependencies: **Routes → Middlewares → Controllers → Services → Repositories/Models**. Controllers never query MongoDB directly, and Services never depend on Express `req`/`res` objects.

### 2.1 Backend Layer Responsibilities (Express.js)

| Layer | Folder | Responsibility |
| :--- | :--- | :--- |
| **Routes** | `src/routes/` | Maps HTTP endpoints (`/api/v1/public`, `/api/v1/rooms`, `/api/v1/admin`) and attaches auth, rate-limit, and validation middlewares. |
| **Middlewares** | `src/middlewares/` | JWT/cookie verification, `requireAdmin`, `requireRoomAccess`, Zod request validation, Multer/upload guards, rate limiting, centralized error handler. |
| **Controllers** | `src/controllers/` | Parses validated `req.body`/`req.params`/`req.query`, calls the appropriate Service, and returns a standardized JSON response. |
| **Services** | `src/services/` | Core business logic: booking approval, atomic Order ID generation, payment status & balance calculation, watermark job dispatch, PDF receipt generation, email dispatch, CSV/PDF reports, contact message handling. |
| **Repositories / Models** | `src/models/`, `src/repositories/` | Mongoose schemas, indexes, and database queries. Encapsulates MongoDB operations. |
| **Infrastructure / Utils** | `src/config/`, `src/utils/` | MongoDB Atlas connection, R2/S3 client, BullMQ + Redis setup, logger, custom `AppError` classes. |

### 2.2 Proposed Repository Structure

```text
wedding-filmography/
├── frontend/                        # Next.js (App Router + TypeScript)
│   ├── app/
│   │   ├── (public)/                # Home, Portfolio, Packages, Booking, About, Contact
│   │   ├── room/[token]/            # Client Photo Selection Room
│   │   └── admin/                   # Protected Admin Panel pages
│   ├── components/                  # Reusable UI, forms, gallery, video slider
│   └── lib/                         # API client, Zod schemas, auth helpers
│
└── backend/                         # Express.js Layered Monolith (TypeScript)
    └── src/
        ├── app.ts                   # Express app setup, security headers, CORS, routes
        ├── server.ts                # Entry point, MongoDB Atlas + Redis connection
        ├── config/                  # Env validation (Zod), DB, R2/S3, Mailer, Redis
        ├── middlewares/             # auth, roomAuth, validate, rateLimit, errorHandler
        ├── routes/                  # public.routes.ts, room.routes.ts, admin.routes.ts
        ├── controllers/             # Thin HTTP handlers
        ├── services/                # Business logic modules
        │   ├── booking.service.ts   # Booking creation, approval, rejection, idempotency
        │   ├── payment.service.ts   # Payment verification, balance calculation, installments
        │   ├── orderId.service.ts   # Atomic counter increment → "00001 WFG"
        │   ├── season.service.ts    # Determine season price from event_date + site_settings.seasons
        │   ├── photoRoom.service.ts # Room creation, link generation, locking
        │   ├── watermark.service.ts # Enqueue BullMQ jobs; process sharp watermark; update photo status
        │   ├── email.service.ts     # Send transactional emails; log to email_logs
        │   ├── receipt.service.ts   # Generate PDF receipts via pdfkit
        │   ├── cms.service.ts       # Home, portfolio, packages, about, reviews CRUD + cache invalidation
        │   ├── contact.service.ts   # Save contact messages; notify admin
        │   └── report.service.ts    # Payment report aggregation, CSV/PDF export
        ├── jobs/
        │   └── watermark.job.ts     # BullMQ worker: download original from R2, watermark with sharp, upload to public R2 prefix, update photo.watermark_status
        ├── models/                  # Mongoose schemas (see §6 for all 16 collections)
        └── utils/                   # AppError, asyncHandler, logger, token helpers
```

---

## 3. API Design & Communication Strategy

### 3.1 Approach: RESTful JSON API (`/api/v1`)

**Why REST over GraphQL?**
The domain has well-defined, resource-oriented operations (bookings, packages, rooms, events) and file uploads. REST with TypeScript + Zod validation is simpler, faster to build, easier to cache in Next.js, and avoids GraphQL overhead.

### 3.2 Endpoint Namespaces

| Namespace | Auth Required | Purpose |
| :--- | :--- | :--- |
| `/api/v1/public/*` | None | Fetch Home, Portfolio, Packages, About, Contact data; fetch enabled payment methods; submit bookings (with idempotency key); submit contact messages. |
| `/api/v1/rooms/:token/*` | Room Token (+ optional password cookie) | Verify room password, list watermarked photos, toggle photo selection (auto-save per click), add/update photo comment, submit final selection, poll watermark progress. |
| `/api/v1/admin/auth/*` | Public (Rate-limited) | Admin login, logout, refresh token, forgot password (send reset email), reset password (consume token). |
| `/api/v1/admin/*` | Admin JWT (`requireAdmin`) | Full CMS CRUD, Booking review & approval/rejection, Payment verification & installments, Monthly Events, Photo Selection Rooms, Contact inbox, Payments Report & CSV/PDF export, Settings. |
| `/api/v1/admin/revalidate` | Internal shared secret (called by cms.service.ts → Next.js Route Handler) | Triggers Next.js ISR `revalidatePath` for the specific page that was just edited. See §3.4. |

### 3.3 Standardized Response & Error Format

Every endpoint returns a consistent envelope:

```json
// Success
{ "success": true, "data": { ... }, "message": "Booking approved" }

// Error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [...] } }
```

**Standard error codes used throughout:**

| Code | HTTP Status | Meaning |
| :--- | :--- | :--- |
| `VALIDATION_ERROR` | 400 | Zod schema validation failed |
| `DUPLICATE_BOOKING` | 409 | Same `idempotency_key` already exists |
| `DUPLICATE_TRANSACTION` | 409 | Same Transaction ID + method already used |
| `ROOM_LOCKED` | 403 | Client tried to mutate a locked room |
| `ROOM_EXPIRED` | 410 | Room link expiry date has passed |
| `ROOM_NOT_FOUND` | 404 | Invalid or non-existent room token |
| `SELECTION_LIMIT_EXCEEDED` | 400 | Client exceeded the room's `selection_limit` |
| `UNAUTHORIZED` | 401 | Missing or invalid admin JWT or room password |
| `NOT_FOUND` | 404 | Resource does not exist |
| `INTERNAL_ERROR` | 500 | Unexpected server error (logged; details hidden from client) |

### 3.4 Next.js Rendering & Cache Invalidation Strategy

**Public Pages (Home, Portfolio, Packages, About, Contact):**
- Rendered via Next.js **Server Components with ISR** (`revalidate = 60` seconds as a safety net).
- When the admin saves any CMS change via the Express CMS service, Express makes an internal `POST` call to the Next.js Route Handler `/api/revalidate` with a **shared secret** in the header. The Route Handler calls `revalidatePath('/portfolio')`, `revalidatePath('/')`, etc. based on which section was edited.
- This achieves **on-demand ISR** — changes appear within seconds of the admin clicking Save, not after the ISR TTL expires.

**Cache tag strategy per content area:**

| Content Area | Next.js Cache Tag | Revalidated When |
| :--- | :--- | :--- |
| Home Page | `home` | Admin saves Home Page content |
| Portfolio | `portfolio` | Admin uploads/deletes/reorders portfolio items |
| Packages | `packages` | Admin edits a package |
| About | `about` | Admin edits About or team members |
| Contact | `contact` | Admin edits contact details in Settings |
| Reviews | `reviews` | Admin adds/removes/reorders testimonials |

**Booking & Photo Selection Room:** Rendered as **Client Components** for interactive form steps, live selection counters (`X of N`), and instant feedback.

---

## 4. Authentication & Authorization

### 4.1 Admin Authentication

- **Approach:** **JWT (Access + Refresh Token) stored in `HttpOnly`, `Secure`, `SameSite=Lax` cookies**, with passwords hashed via `bcrypt` (cost factor 12) or `argon2`.
- **Why `HttpOnly` Cookies instead of `localStorage`?**
  - Immune to JavaScript-based XSS token theft.
  - Works seamlessly with Next.js Middleware to protect `/admin/*` routes server-side before rendering.
  - `SameSite=Lax` works without CORS issues when frontend and backend share the same domain via a path proxy (see §8 Deployment).
- **Brute-Force & Recovery:**
  - `express-rate-limit` on `/api/v1/admin/auth/login` (max 5 attempts per 15 minutes per IP).
  - Email-based **Forgot Password** flow: single-use, 15-minute expiring hashed token stored in `admin_users.reset_token`. Consumed on use and cleared.

### 4.2 Authorization

- **v1:** Single `Admin` role enforced by `requireAdmin` middleware on all `/api/v1/admin/*` routes.
- **v2 Readiness:** `role: 'admin' | 'staff'` stored on `AdminUser` document. `updated_by` recorded on bookings and events so v2 role-based access can be enabled without schema migrations.

### 4.3 Photo Selection Room Access Control

```mermaid
sequenceDiagram
    participant Client
    participant NextJS
    participant Express
    participant DB

    Client->>NextJS: Open /room/{token}
    NextJS->>Express: GET /api/v1/rooms/{token}/meta
    Express->>DB: Find room by token
    alt Room not found
        Express-->>NextJS: 404 Not Found
    else Room expired (expiry_date < now)
        Express-->>NextJS: 410 Gone — "This link has expired. Contact the team."
    else Room found — password required, no valid cookie
        Express-->>NextJS: 200 { requiresPassword: true }
        Client->>Express: POST /api/v1/rooms/{token}/unlock { password }
        Express-->>Client: Set scoped HttpOnly roomSession cookie (1-hour expiry)
    end
    Client->>Express: GET /api/v1/rooms/{token}/photos
    Express->>Express: Verify !room.isLocked && (!room.expiryDate || room.expiryDate > now)
    Express-->>Client: Watermarked photo signed URLs + current is_selected states
    Client->>Express: PATCH /api/v1/rooms/{token}/photos/{photoId}/select
    Express->>Express: Check selection_limit server-side before saving
    Express-->>Client: { selected: true, totalSelected: 42 }
```

**Server-Side Enforcement Rules (applied on every mutation endpoint):**
- `is_locked === true` → return `ROOM_LOCKED` (403)
- `expiry_date && expiry_date < now` → return `ROOM_EXPIRED` (410)
- Selecting a photo when `total_selected >= selection_limit` → return `SELECTION_LIMIT_EXCEEDED` (400)

**Token Entropy:** Room `private_link_token` = `crypto.randomBytes(24).toString('base64url')` — 192 bits of entropy, unguessable by enumeration.

---

## 5. Media Storage, Bulk Upload & Watermarking Service

### 5.1 Storage Provider

**Cloudflare R2** (recommended) or AWS S3 (alternative). R2 is preferred because:
- Zero egress fees — critical when clients browse 500–1,500 photos per room.
- S3-compatible API — the same AWS SDK works with both.

### 5.2 Bucket Prefix Isolation

| Prefix | Access | Contents |
| :--- | :--- | :--- |
| `private/originals/{roomId}/` | Private (admin only via 5-min signed URLs) | Full-resolution originals uploaded by admin |
| `private/screenshots/{bookingId}/` | Private (admin only via 5-min signed URLs) | Client payment screenshots |
| `public/watermarked/{roomId}/` | Public CDN | Watermarked, web-optimized previews served to clients |
| `public/portfolio/` | Public CDN | Portfolio photos |
| `public/logos/` | Public CDN | Company logo and team photos |
| `public/testimonials/` | Public CDN | Client testimonial photos |

**Security rule:** `original_key` values are stored in MongoDB but **never sent to the client browser**. Only `watermarked_key` values reach the client, and they are served from the public CDN prefix.

### 5.3 Bulk Upload Flow

1. Admin requests a batch of **presigned upload URLs** from Express (`POST /api/v1/admin/rooms/:id/photos/presign`). Express returns `[{ photoId, uploadUrl, originalKey }]`.
2. The browser uploads each file **directly to R2/S3** in parallel (skips Express, avoids memory bottleneck). Max file size validated client-side (5 MB) and enforced by R2 policy.
3. After each upload completes, the browser notifies Express (`POST /api/v1/admin/rooms/:id/photos/:photoId/uploaded`).
4. Express creates a `Photo` document with `watermark_status: 'pending'` and **enqueues a watermark job** to BullMQ.

### 5.4 Watermarking Job (BullMQ + Redis + sharp)

The watermark worker (`jobs/watermark.job.ts`) processes jobs from the queue:

```mermaid
flowchart LR
    A["Photo uploaded → Express\nenqueues job to BullMQ"] --> B["BullMQ worker picks up job"]
    B --> C["Download original from R2\n(private prefix — signed URL)"]
    C --> D["sharp: resize to max 1600px wide\nComposite SVG text watermark overlay"]
    D --> E["Upload WebP/JPEG to R2\n(public/watermarked/{roomId}/)"]
    E --> F["Update Photo.watermark_status = 'ready'"]
    F --> G["Admin UI polls GET /rooms/:id/status\nand shows progress bar"]
    B -->|On failure| H["Retry up to 3×\nthen set watermark_status = 'failed'"]
    H --> I["Admin sees 'Failed' badge\nwith Retry button"]
```

**Admin UI Progress Endpoint:**
`GET /api/v1/admin/rooms/:id/status` returns:
```json
{
  "total": 150,
  "ready": 112,
  "pending": 35,
  "failed": 3,
  "isComplete": false
}
```
The admin frontend polls this every 2 seconds while `isComplete` is false. The admin cannot click "Done" (generate the private link) until `failed === 0` and `pending === 0`.

---

## 6. MongoDB Atlas Data Design

Using **Mongoose ODM** on MongoDB Atlas. The 16 collections are defined in PRD §13 (data models). Key architectural decisions:

### 6.1 Atomic Order ID Sequence

On booking **approval only** (never on submission):
```js
const counter = await Counter.findOneAndUpdate(
  { _id: 'order_id' },
  { $inc: { seq: 1 } },
  { upsert: true, new: true }
);
const orderId = String(counter.seq).padStart(5, '0') + ' WFG';
```
`UNIQUE` index on `Booking.order_id` (sparse) guarantees no duplicates even under concurrent approvals.

### 6.2 Package Snapshot on Booking

```js
packageSnapshot: {
  packageId: ObjectId,
  name: String,
  type: String,
  appliedPrice: Number,  // resolved from season_prices by season.service.ts
  season: String,        // "Wedding Season" | "Off-Season" | etc.
  advanceAmount: Number
}
```
Editing or deleting a package later never affects historical bookings or PDF receipts.

### 6.3 Seasonal Price Resolution

`season.service.ts` uses `site_settings.seasons[]` to determine which price applies:

```js
// site_settings.seasons example:
// [{ name: "Wedding Season", start_mmdd: "10-01", end_mmdd: "02-28" }]

function resolveSeasonPrice(eventDate, package) {
  const mmdd = format(eventDate, 'MM-dd');
  const season = site_settings.seasons.find(s =>
    isDateInRange(mmdd, s.start_mmdd, s.end_mmdd)
  );
  const seasonKey = season?.name ?? 'off_season';
  return package.season_prices[seasonKey] ?? package.price;
}
```
If no matching season is configured, `package.price` (base price) is used.

### 6.4 Payment Installments Array

```js
payments: [{
  method: String,          // bKash, Rocket, Nagad, Bank Transfer, custom
  transaction_id: String,  // checked for uniqueness per method
  sender_number: String,
  amount: Number,
  screenshot_key: String,  // private R2 key (optional)
  status: Enum,            // 'Pending' | 'Verified' | 'Rejected'
  verified_at: Date,
  notes: String,
  created_at: Date
}]
```
`remaining_balance` is recalculated as `packageSnapshot.appliedPrice − sum of Verified payments[].amount` every time a payment is verified or added.

### 6.5 Idempotency for Booking Submissions

```js
// booking.service.ts — createBooking()
const existing = await Booking.findOne({ idempotency_key: req.body.idempotency_key });
if (existing) {
  return existing; // return the same booking without creating a duplicate
}
```
The `idempotency_key` is a UUID generated in the browser when the booking form first loads. Unique index on `Booking.idempotency_key`.

### 6.6 Contact Messages

`contact_messages` collection stores all Contact form submissions. The admin sees an inbox at **Admin → Contact** with read/unread status. Submissions also trigger an email notification to the admin (`contact.service.ts`). This satisfies PRD US-14 ("delivered to the admin panel or admin email" — now it does both).

### 6.7 Core Indexes

```js
Booking:       { idempotency_key: 1 } unique
               { order_id: 1 } unique sparse
               { booking_status: 1, created_at: -1 }
               { event_date: 1 }
PhotoRoom:     { private_link_token: 1 } unique
Photo:         { room_id: 1, watermark_status: 1 }
               { room_id: 1, is_selected: 1 }
PortfolioItem: { category: 1, package_tier: 1, sort_order: 1 }
AdminUser:     { email: 1 } unique
ContactMessage:{ is_read: 1, created_at: -1 }
```

---

## 7. Email Automation & Receipt Service

- **Provider:** **Resend** or **SendGrid** (API-based, high deliverability). Falls back to **Nodemailer + SMTP** when the admin configures SMTP credentials in Settings.
- **PDF Payment Receipt:** Generated on-demand using **`pdfkit`** (pure Node.js, no headless Chrome). Attached to the booking confirmation email and downloadable from Admin → Bookings.
- **Reliability:** Every `email.service.ts` call writes to `email_logs` (`sent` / `failed` + error message). Booking approval succeeds even if the email fails. Admin sees a **"Retry Email"** button with a warning badge on that booking.
- **Automated Emails (all 5 triggers from PRD §12):**

| Email | Trigger | Sent To |
| :--- | :--- | :--- |
| `booking_received` | Client submits booking | Client |
| `booking_confirmed` | Admin approves booking | Client (with PDF receipt attached) |
| `booking_rejected` | Admin rejects booking | Client |
| `admin_notification` | Client submits booking | Admin |
| `room_link` *(v1.1)* | Admin generates room link | Client |

---

## 8. Deployment Topology & CORS Configuration

### 8.1 Recommended: Same Domain via Path-Based Proxy

To avoid cross-origin cookie issues, deploy both Next.js and Express under **the same domain** with a path-based proxy:

```
weddingfilmography.com/           → Next.js (Vercel)
weddingfilmography.com/api/v1/*   → Express.js (Railway / Render)
                                     proxied via Vercel rewrites or Nginx
```

**Vercel `next.config.ts` rewrite:**
```js
async rewrites() {
  return [
    { source: '/api/v1/:path*', destination: 'https://api.railway.internal/api/v1/:path*' }
  ];
}
```

**Benefit:** Cookies are **same-origin**, so `SameSite=Lax; HttpOnly; Secure` works with zero CORS configuration needed.

### 8.2 Alternative: Separate Origins (Cross-Origin)

If the frontend and API are on different origins (e.g., `app.weddingfilmography.com` and `api.weddingfilmography.com`):

- Express CORS config: `origin: 'https://app.weddingfilmography.com', credentials: true`
- Cookies must be: `SameSite=None; Secure` (requires HTTPS on both origins)
- Next.js `fetch` calls must include `credentials: 'include'`

> [!IMPORTANT]
> The same-domain path-proxy approach (§8.1) is **strongly recommended** to avoid cross-browser SameSite cookie bugs and simplify the CORS configuration.

### 8.3 Infrastructure Summary

| Service | Host | Notes |
| :--- | :--- | :--- |
| Next.js Frontend | Vercel | Auto-deploy from main branch |
| Express.js API | Railway / Render / VPS | Environment variables via platform secrets |
| MongoDB Atlas | MongoDB Atlas (M10+ cluster) | Atlas backups enabled at infrastructure level |
| Redis (BullMQ) | Railway Redis / Upstash | Required for watermarking job queue |
| Cloudflare R2 | Cloudflare | Private + public buckets; R2 Workers for CORS headers |
| Email | Resend / SendGrid | API key stored in `site_settings.smtp_config` (encrypted) |

---

## 9. Key Decisions Finalized

| # | Decision Area | Chosen Approach | Reason |
| :--- | :--- | :--- | :--- |
| 1 | **Database** | **MongoDB Atlas** | Document model fits embedded `payments[]`, `packageSnapshot`, and `counters`. Aligns with backend Mongoose code. *(Updated from PostgreSQL in PRD v1.)* |
| 2 | **Object Storage** | **Cloudflare R2** | Zero egress fees for large photo galleries. S3-compatible API. |
| 3 | **Email Delivery** | **Resend / SendGrid API** with SMTP fallback | High deliverability; admin-configurable from Settings. |
| 4 | **Admin Auth** | **HttpOnly Cookie JWT** (Access + Refresh) | XSS-safe; works with Next.js Middleware for route protection. |
| 5 | **PDF Receipts** | **`pdfkit`** server-side generation | Lightweight, pure Node.js, no headless browser dependency. |
| 6 | **Watermarking** | **BullMQ + Redis + sharp** background jobs | Non-blocking for 1,000+ photo rooms; per-photo progress tracking; retry on failure. |
| 7 | **Deployment** | **Same-domain path proxy** (Vercel + Railway) | Eliminates cross-origin cookie complexity. |
| 8 | **CMS Cache** | **On-demand ISR** via Express → Next.js revalidate webhook | Changes go live seconds after admin clicks Save, not after TTL expiry. |
| 9 | **Idempotency** | **Client-generated UUID `idempotency_key`** per booking form | Prevents duplicate bookings from double-clicks or page refresh. |
| 10 | **Seasonal Pricing** | **`site_settings.seasons[]`** with `season.service.ts` logic | Admin-configurable date ranges; booking form auto-applies correct price. |
