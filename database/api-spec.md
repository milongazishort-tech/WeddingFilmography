# Wedding Filmography — API Specification & Reference

**Version:** 1.0.0  
**Base URL:** `/api/v1`  
**Content-Type:** `application/json` (or `multipart/form-data` for file uploads)  
**Standard Architecture & Schema Alignment:** Compliant with `PRD.md`, `architecture.md`, `DFD.md`, and `database-schema.md`.

---

## 1. Global API Architecture & Conventions

### 1.1 Base URL & Namespaces
All API routes are prefixed by `/api/v1` and segmented into four distinct namespaces:

| Namespace | Access / Auth Level | Description |
|---|---|---|
| `/api/v1/public/*` | **Public** (No Auth, IP Rate Limited) | Public website data (CMS read-only, packages, portfolio, booking checkout submit, contact messages). |
| `/api/v1/rooms/:token/*` | **Room Token / Password Cookie** | Client photo selection galleries. Protected by 32-char cryptographic token and optional bcrypt password cookie. |
| `/api/v1/admin/auth/*` | **Public** (Strict Rate Limited) | Administrative authentication, login, refresh tokens, and password reset flows. |
| `/api/v1/admin/*` | **Admin JWT** (`requireAdmin` Middleware) | Full management back-office: bookings, payments, event workflows, photo rooms, CMS, reports, and settings. |
| `/api/v1/internal/*` | **Shared Secret Header** | Webhooks and internal sync routines (e.g. Next.js ISR revalidation). |

---

### 1.2 Authentication & Security Model

#### Admin Authentication (JWT in HttpOnly Cookies)
- **Access Token:** Stored in `access_token` cookie. Expiry: **15 minutes**. Signed with `JWT_ACCESS_SECRET`. Payload contains `{ sub: adminId, email, role }`.
- **Refresh Token:** Stored in `refresh_token` cookie. Expiry: **7 days**. Path: `/api/v1/admin/auth/refresh`. Signed with `JWT_REFRESH_SECRET`. SHA-256 hash stored in `admin_users.refresh_token_hash`.
- **Cookie Flags:** `HttpOnly; Secure; SameSite=Lax` (Same-domain proxy) or `SameSite=None` (Cross-domain HTTPS).
- **Authorization Header (Fallback):** Express middleware also accepts `Authorization: Bearer <access_token>` for non-browser/CLI clients.

#### Client Selection Room Authentication
- **URL Token (`token`):** 32-character hexadecimal token (`crypto.randomBytes(16).toString('hex')`) in route path (`/api/v1/rooms/:token`).
- **Room Password Cookie:** If `photo_rooms.password` is set, accessing gallery resources requires a signed HttpOnly session cookie `room_session_<token>` issued upon calling `/api/v1/rooms/:token/verify-password`.

#### CSRF & Idempotency
- **Idempotency Key:** Mandatory header `X-Idempotency-Key: <UUIDv4>` on checkout booking submissions (`POST /api/v1/public/bookings`) to prevent duplicate charge transactions or double bookings on network retry.
- **CSRF Protection:** State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require custom header `X-Requested-With: XMLHttpRequest` or standard origin verification.

---

### 1.3 Version Control Strategy & Lifecycle Policy

The Wedding Filmography platform implements a structured URI path versioning scheme (`/api/v{major}`) coupled with SemVer (Semantic Versioning) for non-breaking iterations:

#### 1.3.1 Versioning Principles
- **URI Path Versioning:** The major version is explicitly embedded in the path prefix (`/api/v1`). Any backward-incompatible structural modification (e.g. removing fields, altering authentication schemes, changing primary keys or route formats) mandates a major increment (`/api/v2`).
- **Semantic Versioning (`MAJOR.MINOR.PATCH`):**
  - `MAJOR`: Breaking changes, schema shifts, or removed namespaces (e.g., v1 -> v2).
  - `MINOR`: Backward-compatible new endpoints, optional query params, or additive response fields (e.g., v1.1.0).
  - `PATCH`: Internal optimizations, bug fixes, validation tightening without schema breakage (e.g., v1.0.1).
- **Additive Evolution:** New response fields and optional request parameters are always added backward-compatibly without incrementing the major version. Clients are instructed to ignore unrecognized JSON fields.

#### 1.3.2 Deprecation & Sunset Timeline
When an API version transition is announced:
1. **Deprecation Notice Window:** A minimum notice period of **6 months** is provided prior to sunsetting an active major version.
2. **Deprecation HTTP Headers:** Deprecated endpoints return RFC 8594 standard headers:
   ```http
   Deprecation: @1767225600
   Sunset: Wed, 01 Jul 2027 00:00:00 GMT
   Link: <https://api.weddingfilmography.com/docs/v2-migration>; rel="successor-version"
   ```
3. **Sunset Behavior:** Upon reaching sunset date, the deprecated endpoint responds with `410 Gone`:
   ```json
   {
     "success": false,
     "error": {
       "code": "API_VERSION_SUNSET",
       "message": "API version v1 has been sunset. Please migrate to /api/v2.",
       "migration_url": "https://api.weddingfilmography.com/docs/v2-migration"
     }
   }
   ```

---

### 1.4 Centralized Error Handling Architecture

Error handling in Express.js is governed by a unified middleware architecture with custom operational error classes, standard HTTP status code mapping, and deterministic error response structures.

#### 1.4.1 Standard Error Response Payload
Every failed request produces an error object with `success: false`, a machine-readable `code`, a human-readable `message`, and optional structured `details` (e.g. per-field validation failures):

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The submitted payload contains validation errors.",
    "details": [
      {
        "field": "phone",
        "message": "Phone number must be a valid 11-digit Bangladeshi mobile number."
      },
      {
        "field": "event_date",
        "message": "Event date cannot be in the past."
      }
    ],
    "timestamp": "2026-11-27T15:35:00.000Z",
    "path": "/api/v1/public/bookings",
    "request_id": "req_8f1b2c3d4e5f"
  }
}
```

#### 1.4.2 Comprehensive Error Catalog & HTTP Mapping

| HTTP Code | Error Code (`code`) | Trigger Condition | Example Scenario |
|---|---|---|---|
| `400` | `BAD_REQUEST` | Malformed JSON or invalid query/path parameters | Sending non-numeric value where integer expected |
| `400` | `SELECTION_LIMIT_EXCEEDED` | Client attempts to select more photos than room limit | Client selects 101 photos in a 100-limit room |
| `401` | `UNAUTHORIZED` | Missing or invalid authentication token | Missing `access_token` cookie on admin routes |
| `401` | `INVALID_CREDENTIALS` | Incorrect email or password on login | Admin login password mismatch |
| `401` | `INVALID_PASSWORD` | Incorrect room password entered | Client password check failed for locked room |
| `401` | `TOKEN_EXPIRED` | Expired JWT access or refresh token | Access token past 15-minute validity |
| `403` | `FORBIDDEN` | Authenticated user lacks required role or rights | Staff user accessing admin-only settings |
| `403` | `ROOM_LOCKED` | Selection room is frozen/locked by admin or client | Attempting to select/comment in submitted room |
| `404` | `NOT_FOUND` | Target resource does not exist | Invalid `booking_id` or non-existent photo ID |
| `404` | `ROOM_NOT_FOUND` | Private gallery link token does not exist | Malformed 32-character URL token |
| `409` | `CONFLICT` | Unique key violation or state machine race condition | Duplicate payment TRX ID or booking date collision |
| `409` | `IDEMPOTENCY_CONFLICT` | Simultaneous request with identical idempotency key | Double-clicking booking submission button |
| `410` | `ROOM_EXPIRED` | Photo selection room validity date has passed | Client visits room after `expiry_date` |
| `422` | `VALIDATION_ERROR` | Request body failed Zod validation schema | Invalid email, missing required snapshot fields |
| `429` | `RATE_LIMIT_EXCEEDED` | Request threshold exceeded for client IP/session | More than 5 failed login attempts in 15 mins |
| `500` | `INTERNAL_SERVER_ERROR`| Uncaught server error or database disconnection | MongoDB query timeout, unhandled rejection |
| `502` | `BAD_GATEWAY` | External service integration failure | Cloudflare R2 presigning or Resend email API down |

#### 1.4.3 Custom `AppError` Hierarchy (`src/utils/AppError.ts`)
```typescript
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational: boolean;
  public readonly details?: Array<{ field?: string; message: string }>;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: Array<{ field?: string; message: string }>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Concrete Specialized Subclasses:
export class ValidationError extends AppError {
  constructor(details: Array<{ field?: string; message: string }>) {
    super('The submitted payload contains validation errors.', 422, 'VALIDATION_ERROR', details);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} was not found.`, 404, 'NOT_FOUND');
  }
}

export class RoomLockedError extends AppError {
  constructor() {
    super('This photo room is locked. Further selections or changes are disabled.', 403, 'ROOM_LOCKED');
  }
}

export class RoomExpiredError extends AppError {
  constructor() {
    super('This photo room has expired. Please contact studio support for reactivation.', 410, 'ROOM_EXPIRED');
  }
}
```

#### 1.4.4 Centralized Express Error Middleware (`src/middlewares/errorHandler.ts`)
The global error middleware intercepts all exceptions across controllers, sanitizes internal database traces in production, and emits structured logs:

```typescript
import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { logger } from '../utils/logger';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details || undefined;

  // 1. Zod Schema Validation Errors
  if (err instanceof ZodError) {
    statusCode = 422;
    code = 'VALIDATION_ERROR';
    message = 'The submitted payload contains validation errors.';
    details = err.errors.map(e => ({
      field: e.path.join('.'),
      message: e.message
    }));
  }

  // 2. Mongoose Duplicate Key Error (E11000)
  if (err.name === 'MongoServerError' && err.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${duplicateField} already exists.`;
    details = [{ field: duplicateField, message: `${duplicateField} must be unique.` }];
  }

  // 3. Mongoose Cast Error (Invalid ObjectId)
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'BAD_REQUEST';
    message = `Invalid format for resource identifier: ${err.value}`;
  }

  // 4. JWT Verification & Expiry Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'UNAUTHORIZED';
    message = 'Authentication token is invalid.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired. Please re-authenticate.';
  }

  // 5. Audit Logging
  if (statusCode >= 500) {
    logger.error('Unhandled Server Exception', {
      error: err.stack,
      path: req.originalUrl,
      method: req.method,
      ip: req.ip,
      requestId: req.headers['x-request-id']
    });
  } else {
    logger.warn('Client Operational Warning', {
      statusCode,
      code,
      message,
      path: req.originalUrl,
      method: req.method
    });
  }

  // 6. Production Stack Sanitization
  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
      request_id: (req.headers['x-request-id'] as string) || undefined,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }
  });
};
```

---

### 1.5 Global Rate Limiting Policies

| Route Pattern | Window | Max Hits | Purpose |
|---|---|---|---|
| `/api/v1/admin/auth/login` | 15 mins | 5 requests | Prevent brute-force credential stuffing |
| `/api/v1/admin/auth/forgot-password` | 60 mins | 3 requests | Prevent email spamming / denial of wallet |
| `/api/v1/public/bookings` | 15 mins | 5 requests | Prevent booking spam / reservation flooding |
| `/api/v1/public/contact` | 15 mins | 3 requests | Prevent contact inbox bot attacks |
| `/api/v1/rooms/:token/verify-password` | 15 mins | 10 requests | Prevent gallery password cracking |
| `/api/v1/rooms/:token/select` | 1 min | 120 requests | High burst limit for rapid photo selection clicks |
| General `/api/v1/*` | 15 mins | 300 requests | Standard DDoS mitigation |

---

## 2. API Endpoint Summary Index

```
Public Namespace:
  GET    /api/v1/public/home                          - Get Homepage content & slider videos
  GET    /api/v1/public/packages                      - Get published packages & seasonal pricing
  GET    /api/v1/public/portfolio                     - Get portfolio photos and videos
  GET    /api/v1/public/testimonials                  - Get published client reviews
  GET    /api/v1/public/about                         - Get studio story & team members
  GET    /api/v1/public/contact-info                  - Get studio address, social links & map embed
  GET    /api/v1/public/payment-methods               - Get active payment channels for checkout
  POST   /api/v1/public/bookings                      - Submit booking request with advance payment
  POST   /api/v1/public/contact                       - Submit general client inquiry

Client Photo Selection Room Namespace:
  GET    /api/v1/rooms/:token                         - Get room metadata & password requirement
  POST   /api/v1/rooms/:token/verify-password         - Authenticate room with password
  GET    /api/v1/rooms/:token/photos                  - List watermarked photos with selection state
  PATCH  /api/v1/rooms/:token/photos/:photoId/select  - Toggle selection state for a photo
  PATCH  /api/v1/rooms/:token/photos/:photoId/comment - Add / update client retouching comment
  POST   /api/v1/rooms/:token/submit                  - Finalize and lock photo selections
  GET    /api/v1/rooms/:token/status                  - Get real-time selection counts & limits

Admin Authentication Namespace:
  POST   /api/v1/admin/auth/login                     - Authenticate admin & receive cookies
  POST   /api/v1/admin/auth/refresh                   - Rotate access token via refresh token
  POST   /api/v1/admin/auth/logout                    - Invalidate session & clear cookies
  POST   /api/v1/admin/auth/forgot-password           - Request password reset email
  POST   /api/v1/admin/auth/reset-password            - Set new password using reset token
  GET    /api/v1/admin/auth/me                        - Get authenticated user profile

Admin Bookings & Payment Namespace:
  GET    /api/v1/admin/bookings                       - List & filter bookings with pagination
  GET    /api/v1/admin/bookings/:id                   - Get booking details with payment history
  PATCH  /api/v1/admin/bookings/:id/status            - Approve or reject booking
  POST   /api/v1/admin/bookings/:id/payments          - Record installment payment
  PATCH  /api/v1/admin/bookings/:id/payments/:pId     - Verify or reject payment installment
  GET    /api/v1/admin/bookings/:id/receipt           - Generate & download PDF payment receipt
  POST   /api/v1/admin/bookings/:id/retry-email       - Retry failed transactional email

Admin Production & Events Namespace:
  GET    /api/v1/admin/events/calendar                - Get monthly calendar event schedule
  GET    /api/v1/admin/events                         - List production events with filter/search
  PATCH  /api/v1/admin/events/:id/status              - Update production status milestone
  POST   /api/v1/admin/events/:id/acknowledge-conflict- Acknowledge date conflict flag

Admin Photo Selection Rooms Namespace:
  POST   /api/v1/admin/rooms                          - Create new photo selection room
  GET    /api/v1/admin/rooms                          - List all photo rooms with pagination
  GET    /api/v1/admin/rooms/:id                      - Get detailed room status & photos
  PUT    /api/v1/admin/rooms/:id                      - Update room settings & expiry date
  DELETE /api/v1/admin/rooms/:id                      - Delete room and schedule R2 cleanup
  PATCH  /api/v1/admin/rooms/:id/lock                 - Lock or unlock room manually
  POST   /api/v1/admin/rooms/:id/photos/presign       - Generate presigned R2 upload URLs
  POST   /api/v1/admin/rooms/:id/photos/uploaded      - Confirm photo upload & queue watermarking
  GET    /api/v1/admin/rooms/:id/watermark-status     - Poll BullMQ watermark processing progress
  DELETE /api/v1/admin/rooms/:id/photos/:photoId      - Delete individual photo from room
  GET    /api/v1/admin/rooms/:id/export-selections    - Export client selected filenames (CSV/TXT)

Admin CMS & Content Management:
  GET    /api/v1/admin/cms/home                       - Get home content for editing
  PUT    /api/v1/admin/cms/home                       - Update homepage sliders & CTA
  GET    /api/v1/admin/packages                       - List all packages including hidden
  POST   /api/v1/admin/packages                       - Create new service package
  PUT    /api/v1/admin/packages/:id                   - Update service package
  DELETE /api/v1/admin/packages/:id                   - Delete service package
  PATCH  /api/v1/admin/packages/:id/toggle-visibility - Toggle public package visibility
  GET    /api/v1/admin/portfolio                      - List portfolio items
  POST   /api/v1/admin/portfolio                      - Add portfolio photo or video item
  PUT    /api/v1/admin/portfolio/:id                  - Update portfolio item
  DELETE /api/v1/admin/portfolio/:id                  - Delete portfolio item
  GET    /api/v1/admin/testimonials                   - List all testimonials
  POST   /api/v1/admin/testimonials                   - Create testimonial
  PUT    /api/v1/admin/testimonials/:id               - Update testimonial
  DELETE /api/v1/admin/testimonials/:id               - Delete testimonial
  GET    /api/v1/admin/cms/about                      - Get about content & team members
  PUT    /api/v1/admin/cms/about                      - Update about story text & achievements
  POST   /api/v1/admin/cms/team                       - Add team member
  PUT    /api/v1/admin/cms/team/:id                   - Update team member
  DELETE /api/v1/admin/cms/team/:id                   - Remove team member

Admin Payment Methods & Channels:
  GET    /api/v1/admin/payment-methods                - List all configured payment methods
  POST   /api/v1/admin/payment-methods                - Create new receiving payment method
  PUT    /api/v1/admin/payment-methods/:id            - Update payment method
  DELETE /api/v1/admin/payment-methods/:id            - Delete payment method
  PATCH  /api/v1/admin/payment-methods/:id/toggle     - Toggle method active status

Admin Financial Reports & Inquiries:
  GET    /api/v1/admin/reports/payments               - Generate financial report & method breakdown
  GET    /api/v1/admin/reports/payments/export        - Export report to CSV or PDF
  GET    /api/v1/admin/contacts                       - List received contact messages
  PATCH  /api/v1/admin/contacts/:id/read              - Mark message as read/unread
  DELETE /api/v1/admin/contacts/:id                   - Delete contact inquiry

Admin Site Settings:
  GET    /api/v1/admin/settings                       - Get studio brand, email & season configs
  PUT    /api/v1/admin/settings                       - Update settings & season date ranges
  POST   /api/v1/admin/settings/test-email            - Send test email verification

Internal Infrastructure:
  POST   /api/v1/internal/revalidate                  - Trigger Next.js on-demand ISR revalidation
```

---

## 3. Public Endpoints (`/api/v1/public/*`)

### 3.1 Get Home Page Content
- **Path:** `/api/v1/public/home`
- **Method:** `GET`
- **Auth Required:** No
- **Query Parameters:** None
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "slider_videos": [
      {
        "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        "youtube_id": "dQw4w9WgXcQ",
        "sort_order": 1
      }
    ],
    "intro_heading": "Capturing Timeless Love Stories",
    "intro_text": "We craft cinematic wedding films and photography that preserve your most treasured emotions.",
    "featured_items": [
      {
        "type": "photo",
        "key_or_url": "public/portfolio/featured-wedding-01.webp",
        "sort_order": 1
      }
    ],
    "cta_book_label": "Book Your Date",
    "cta_packages_label": "Explore Packages",
    "cta_book_visible": true,
    "cta_packages_visible": true
  }
}
```

---

### 3.2 Get Packages & Pricing
- **Path:** `/api/v1/public/packages`
- **Method:** `GET`
- **Auth Required:** No
- **Query Parameters:**
  - `date` *(optional, ISO Date String)*: e.g. `2026-12-15`. When provided, the API automatically checks active seasons and calculates the effective applied price.
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "674712000000000000000001",
      "name": "Gold Combination (Photo + Cinema)",
      "type": "Combined",
      "base_price": "70000.00",
      "applied_price": "75000.00",
      "active_season": "Wedding Season",
      "inclusions": "2 Top Cinematographers\n2 Senior Photographers\n1 Cinematic Teaser (3-5 min)\n1 Full Film (20-30 min)\n100 Retouched Photos\nAll Raw Files Delivered",
      "edited_photos": 100,
      "video_length": "20–30 minutes",
      "team_size": 4,
      "advance_amount": "20000.00",
      "sort_order": 1
    }
  ]
}
```

---

### 3.3 Get Portfolio Gallery
- **Path:** `/api/v1/public/portfolio`
- **Method:** `GET`
- **Auth Required:** No
- **Query Parameters:**
  - `category` *(optional, string)*: `'Photography'` | `'Cinematography'`
  - `package_tier` *(optional, string)*: e.g. `'Gold'`, `'Platinum'`
  - `is_featured` *(optional, boolean)*: `true` | `false`
  - `page` *(optional, integer)*: Default `1`
  - `limit` *(optional, integer)*: Default `30`
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "674715000000000000000001",
      "media_type": "photo",
      "category": "Photography",
      "image_url": "https://pub-r2.weddingfilmography.com/portfolio/wedding-portrait-01.webp",
      "package_tier": "Gold",
      "is_featured": true,
      "sort_order": 1
    },
    {
      "_id": "674715000000000000000002",
      "media_type": "video",
      "category": "Cinematography",
      "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "youtube_id": "dQw4w9WgXcQ",
      "package_tier": "Platinum",
      "is_featured": true,
      "sort_order": 2
    }
  ],
  "meta": {
    "page": 1,
    "limit": 30,
    "total": 48,
    "total_pages": 2
  }
}
```

---

### 3.4 Get Testimonials
- **Path:** `/api/v1/public/testimonials`
- **Method:** `GET`
- **Auth Required:** No
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "674716000000000000000001",
      "client_name": "Tariqul & Fahmida",
      "photo_url": "https://pub-r2.weddingfilmography.com/testimonials/tariqul.webp",
      "quote": "Their team captured our wedding with immense patience and cinematic brilliance!",
      "rating": 5,
      "sort_order": 1
    }
  ]
}
```

---

### 3.5 Get About & Studio Profile
- **Path:** `/api/v1/public/about`
- **Method:** `GET`
- **Auth Required:** No
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "story_text": "Founded in 2018, Wedding Filmography has documented over 500 unforgettable celebrations.",
    "why_choose_us": "We blend documentary realism with high-end color grading and emotional storytelling.",
    "achievements": [
      {
        "title": "Best Wedding Cinematographer Award",
        "description": "Awarded by Dhaka Creative Guild",
        "year": 2024
      }
    ],
    "team_members": [
      {
        "_id": "674717000000000000000001",
        "name": "Kamrul Hassan",
        "role": "Lead Director of Photography",
        "photo_url": "https://pub-r2.weddingfilmography.com/team/kamrul.webp",
        "sort_order": 1
      }
    ]
  }
}
```

---

### 3.6 Get Contact Info & Site Metadata
- **Path:** `/api/v1/public/contact-info`
- **Method:** `GET`
- **Auth Required:** No
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "phone": "+8801711002233",
    "email": "hello@weddingfilmography.com",
    "address": "House 12, Road 4, Dhanmondi, Dhaka 1209, Bangladesh",
    "whatsapp_number": "+8801711002233",
    "social_links": {
      "facebook": "https://facebook.com/weddingfilmography",
      "instagram": "https://instagram.com/weddingfilmography",
      "youtube": "https://youtube.com/@weddingfilmography",
      "tiktok": "https://tiktok.com/@weddingfilmography"
    },
    "brand_colours": {
      "primary": "#0D0D0D",
      "secondary": "#D4AF37"
    },
    "logo_url": "https://pub-r2.weddingfilmography.com/branding/logo.png",
    "google_map_embed": "https://www.google.com/maps/embed?pb=..."
  }
}
```

---

### 3.7 Get Active Payment Receiving Channels
- **Path:** `/api/v1/public/payment-methods`
- **Method:** `GET`
- **Auth Required:** No
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "674718000000000000000001",
      "method_name": "bKash Merchant",
      "account_number": "01711002233",
      "account_name": "Wedding Filmography Ltd",
      "instructions": "Go to bKash App > Make Payment > Enter Counter 1.",
      "bank_name": null,
      "branch": null,
      "routing_number": null
    },
    {
      "_id": "674718000000000000000002",
      "method_name": "City Bank Account",
      "account_number": "1102938475001",
      "account_name": "Wedding Filmography Ltd",
      "bank_name": "The City Bank Limited",
      "branch": "Dhanmondi Branch",
      "routing_number": "225271822",
      "instructions": "Transfer via BEFTN or NPSB and write client name in remarks."
    }
  ]
}
```

---

### 3.8 Submit Booking Request (Checkout)
- **Path:** `/api/v1/public/bookings`
- **Method:** `POST`
- **Auth Required:** No
- **Headers:**
  - `Content-Type: multipart/form-data` *(if screenshot attached)* or `application/json`
  - `X-Idempotency-Key: <UUIDv4>` *(Mandatory)*
- **Request Body (Form-Data or JSON):**
```json
{
  "idempotency_key": "c890f5a7-932d-4f18-bb28-98e3b2bfa120",
  "client_name": "Tanzid Hossain",
  "phone": "01711002233",
  "email": "tanzid.wedding@example.com",
  "package_id": "674712000000000000000001",
  "event_date": "2026-12-15T18:00:00.000Z",
  "event_type": "Wedding",
  "venue": "Sena Kunja Hall, Dhaka Cantonment",
  "special_requests": "Please prioritize candid moments during dinner.",
  "payment": {
    "method": "bKash Merchant",
    "transaction_id": "TRX982736412",
    "sender_number": "01711002233",
    "amount": "20000.00"
  }
}
```
*Note: If sending via `multipart/form-data`, include file field `payment_screenshot` (image max 5MB).*
- **Response `201 Created`:**
```json
{
  "success": true,
  "message": "Booking request received successfully. Our team will verify your payment and contact you shortly.",
  "data": {
    "booking_id": "674719000000000000000001",
    "client_name": "Tanzid Hossain",
    "event_date": "2026-12-15T18:00:00.000Z",
    "booking_status": "Pending",
    "payment_status": "Unpaid",
    "package_name": "Gold Combination (Photo + Cinema)",
    "applied_price": "75000.00",
    "advance_required": "20000.00",
    "remaining_balance": "75000.00"
  }
}
```

---

### 3.9 Submit Contact Inquiry
- **Path:** `/api/v1/public/contact`
- **Method:** `POST`
- **Auth Required:** No
- **Request Body:**
```json
{
  "name": "Nafis Fuad",
  "email": "nafis@example.com",
  "message": "Hello, do you travel outside Dhaka for destination weddings in Sylhet?"
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "message": "Thank you for reaching out. Your message has been sent successfully."
}
```

---

## 4. Client Photo Selection Room Endpoints (`/api/v1/rooms/:token/*`)

### 4.1 Get Room Metadata & Auth Check
- **Path:** `/api/v1/rooms/:token`
- **Method:** `GET`
- **Auth Required:** Token in URL
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "room_name": "Rahim & Nusrat Wedding Gallery",
    "description": "Please select your top 100 photos for the luxury wedding album.",
    "selection_limit": 100,
    "has_password": true,
    "is_locked": false,
    "is_expired": false,
    "expiry_date": "2027-01-15T23:59:59.000Z",
    "total_photos": 450,
    "selected_count": 42
  }
}
```

---

### 4.2 Verify Room Password
- **Path:** `/api/v1/rooms/:token/verify-password`
- **Method:** `POST`
- **Auth Required:** Token in URL
- **Request Body:**
```json
{
  "password": "ClientPassword123"
}
```
- **Response `200 OK` (Sets `room_session_<token>` HttpOnly Cookie):**
```json
{
  "success": true,
  "message": "Password verified successfully."
}
```
- **Response `401 Unauthorized`:**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_PASSWORD",
    "message": "The password you entered is incorrect."
  }
}
```

---

### 4.3 List Watermarked Photos
- **Path:** `/api/v1/rooms/:token/photos`
- **Method:** `GET`
- **Auth Required:** Token + Session Cookie (if password set)
- **Query Parameters:**
  - `page` *(optional, integer)*: Default `1`
  - `limit` *(optional, integer)*: Default `60`
  - `filter` *(optional, string)*: `'all'` | `'selected'` | `'unselected'`
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "674720000000000000000001",
      "watermarked_url": "https://pub-r2.weddingfilmography.com/public/watermarked/room-123/img_001.webp",
      "watermark_status": "ready",
      "is_selected": true,
      "client_comment": "Please remove the background reflection here.",
      "sort_order": 1
    }
  ],
  "meta": {
    "page": 1,
    "limit": 60,
    "total": 450,
    "total_pages": 8
  }
}
```

---

### 4.4 Toggle Photo Selection (Auto-save)
- **Path:** `/api/v1/rooms/:token/photos/:photoId/select`
- **Method:** `PATCH`
- **Auth Required:** Token + Session Cookie
- **Request Body:**
```json
{
  "is_selected": true
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "photo_id": "674720000000000000000001",
    "is_selected": true,
    "current_selected_count": 43,
    "selection_limit": 100
  }
}
```
- **Response `400 Bad Request` (Limit Exceeded):**
```json
{
  "success": false,
  "error": {
    "code": "SELECTION_LIMIT_EXCEEDED",
    "message": "You have already reached your selection limit of 100 photos."
  }
}
```

---

### 4.5 Save Photo Retouching Comment
- **Path:** `/api/v1/rooms/:token/photos/:photoId/comment`
- **Method:** `PATCH`
- **Auth Required:** Token + Session Cookie
- **Request Body:**
```json
{
  "comment": "Kindly remove skin blemishes and color-correct the flowers."
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "photo_id": "674720000000000000000001",
    "client_comment": "Kindly remove skin blemishes and color-correct the flowers."
  }
}
```

---

### 4.6 Submit Final Selection
- **Path:** `/api/v1/rooms/:token/submit`
- **Method:** `POST`
- **Auth Required:** Token + Session Cookie
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Selections submitted and gallery locked successfully. Our editing team has been notified.",
  "data": {
    "room_id": "674714000000000000000001",
    "is_locked": true,
    "submitted_at": "2026-11-27T15:30:00.000Z",
    "total_selected": 100
  }
}
```

---

### 4.7 Get Selection Room Status
- **Path:** `/api/v1/rooms/:token/status`
- **Method:** `GET`
- **Auth Required:** Token + Session Cookie
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "total_photos": 450,
    "selected_photos": 100,
    "selection_limit": 100,
    "is_locked": true,
    "submitted_at": "2026-11-27T15:30:00.000Z"
  }
}
```

---

## 5. Admin Authentication Endpoints (`/api/v1/admin/auth/*`)

### 5.1 Admin Login
- **Path:** `/api/v1/admin/auth/login`
- **Method:** `POST`
- **Auth Required:** No (Strict Rate-Limit: 5 req / 15 min)
- **Request Body:**
```json
{
  "email": "admin@weddingfilmography.com",
  "password": "SuperSecretAdminPassword#2026"
}
```
- **Response `200 OK` (Sets `access_token` and `refresh_token` in HttpOnly Cookies):**
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "user": {
      "id": "674711000000000000000001",
      "email": "admin@weddingfilmography.com",
      "role": "admin"
    }
  }
}
```

---

### 5.2 Refresh Access Token
- **Path:** `/api/v1/admin/auth/refresh`
- **Method:** `POST`
- **Auth Required:** Valid `refresh_token` cookie
- **Request Body:** None
- **Response `200 OK` (Replaces `access_token` cookie):**
```json
{
  "success": true,
  "message": "Token refreshed successfully."
}
```

---

### 5.3 Admin Logout
- **Path:** `/api/v1/admin/auth/logout`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:** None
- **Response `200 OK` (Clears cookies and wipes token hash in DB):**
```json
{
  "success": true,
  "message": "Logged out successfully."
}
```

---

### 5.4 Forgot Password
- **Path:** `/api/v1/admin/auth/forgot-password`
- **Method:** `POST`
- **Auth Required:** No
- **Request Body:**
```json
{
  "email": "admin@weddingfilmography.com"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "If an account with that email exists, password reset instructions have been sent."
}
```

---

### 5.5 Reset Password
- **Path:** `/api/v1/admin/auth/reset-password`
- **Method:** `POST`
- **Auth Required:** No
- **Request Body:**
```json
{
  "token": "4a7b9c1d8e2f...",
  "new_password": "NewSecurePassword#2026"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Password reset successfully. You may now login with your new credentials."
}
```

---

### 5.6 Get Authenticated User Profile
- **Path:** `/api/v1/admin/auth/me`
- **Method:** `GET`
- **Auth Required:** Admin JWT (`requireAdmin`)
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "id": "674711000000000000000001",
    "email": "admin@weddingfilmography.com",
    "role": "admin"
  }
}
```

---

## 6. Admin Bookings & Payment Endpoints (`/api/v1/admin/bookings/*`)

### 6.1 List & Search Bookings
- **Path:** `/api/v1/admin/bookings`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Query Parameters:**
  - `status` *(optional)*: `'Pending'` | `'Approved'` | `'Rejected'`
  - `payment_status` *(optional)*: `'Unpaid'` | `'Advance Paid'` | `'Fully Paid'` | `'Payment Rejected'`
  - `search` *(optional)*: Search string matching `client_name`, `phone`, `email`, or `order_id`
  - `start_date` *(optional)*: Filter by `event_date` start range
  - `end_date` *(optional)*: Filter by `event_date` end range
  - `page` *(optional)*: Default `1`
  - `limit` *(optional)*: Default `20`
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "_id": "674719000000000000000001",
      "order_id": "00001 WFG",
      "client_name": "Tanzid Hossain",
      "phone": "01711002233",
      "email": "tanzid.wedding@example.com",
      "event_date": "2026-12-15T18:00:00.000Z",
      "event_type": "Wedding",
      "package_name": "Gold Combination (Photo + Cinema)",
      "total_price": "75000.00",
      "remaining_balance": "55000.00",
      "booking_status": "Approved",
      "payment_status": "Advance Paid",
      "created_at": "2026-11-27T10:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 128,
    "total_pages": 7
  }
}
```

---

### 6.2 Get Detailed Booking
- **Path:** `/api/v1/admin/bookings/:id`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "_id": "674719000000000000000001",
    "order_id": "00001 WFG",
    "idempotency_key": "c890f5a7-932d-4f18-bb28-98e3b2bfa120",
    "client_name": "Tanzid Hossain",
    "phone": "01711002233",
    "email": "tanzid.wedding@example.com",
    "package_id": "674712000000000000000001",
    "package_snapshot": {
      "package_id": "674712000000000000000001",
      "name": "Gold Combination (Photo + Cinema)",
      "type": "Combined",
      "applied_price": "75000.00",
      "season": "Wedding Season",
      "advance_amount": "20000.00"
    },
    "event_date": "2026-12-15T18:00:00.000Z",
    "event_type": "Wedding",
    "venue": "Sena Kunja Hall, Dhaka Cantonment",
    "special_requests": "Focus on candid family moments.",
    "booking_status": "Approved",
    "payment_status": "Advance Paid",
    "remaining_balance": "55000.00",
    "payments": [
      {
        "_id": "674721000000000000000001",
        "method": "bKash Merchant",
        "transaction_id": "TRX982736412",
        "sender_number": "01711002233",
        "amount": "20000.00",
        "screenshot_url": "https://pub-r2.weddingfilmography.com/private/screenshots/screenshot-123.jpg",
        "status": "Verified",
        "verified_at": "2026-11-27T11:00:00.000Z",
        "notes": "Verified against bKash merchant portal.",
        "created_at": "2026-11-27T10:00:00.000Z"
      }
    ],
    "email_status": {
      "last_sent": "2026-11-27T11:00:05.000Z",
      "has_failed": false
    }
  }
}
```

---

### 6.3 Approve or Reject Booking
- **Path:** `/api/v1/admin/bookings/:id/status`
- **Method:** `PATCH`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "status": "Approved",
  "reason": "Advance verified, team assigned."
}
```
*Note: If `status === 'Approved'`, the atomic counter generates sequential `order_id` (e.g. `00002 WFG`), creates corresponding `Event` record, generates PDF receipt, and enqueues confirmation email.*
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Booking approved successfully.",
  "data": {
    "booking_id": "674719000000000000000001",
    "order_id": "00002 WFG",
    "booking_status": "Approved",
    "event_id": "674722000000000000000001"
  }
}
```

---

### 6.4 Record New Installment Payment
- **Path:** `/api/v1/admin/bookings/:id/payments`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "method": "Bank Transfer",
  "transaction_id": "FT26328734",
  "sender_number": "1102938475",
  "amount": "30000.00",
  "notes": "Second installment received via City Bank.",
  "status": "Verified"
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "message": "Installment payment recorded successfully.",
  "data": {
    "payment_id": "674721000000000000000002",
    "remaining_balance": "25000.00",
    "payment_status": "Advance Paid"
  }
}
```

---

### 6.5 Verify or Reject Payment Installment
- **Path:** `/api/v1/admin/bookings/:id/payments/:paymentId`
- **Method:** `PATCH`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "status": "Verified",
  "notes": "TRX confirmed by accounts department."
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Payment status updated.",
  "data": {
    "payment_id": "674721000000000000000001",
    "status": "Verified",
    "remaining_balance": "55000.00",
    "payment_status": "Advance Paid"
  }
}
```

---

### 6.6 Download PDF Payment Receipt
- **Path:** `/api/v1/admin/bookings/:id/receipt`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Query Parameters:**
  - `download` *(optional, boolean)*: `true` sets `Content-Disposition: attachment; filename="Receipt-00001WFG.pdf"`
- **Response `200 OK`:**
  - `Content-Type: application/pdf`
  - Binary stream of the pdfkit generated receipt.

---

### 6.7 Retry Transactional Email
- **Path:** `/api/v1/admin/bookings/:id/retry-email`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "email_type": "booking_confirmed"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Email dispatch triggered successfully."
}
```

---

## 7. Admin Production & Events Endpoints (`/api/v1/admin/events/*`)

### 7.1 Get Monthly Event Calendar & Counts
- **Path:** `/api/v1/admin/events/calendar`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Query Parameters:**
  - `year` *(required, integer)*: e.g. `2026`
  - `month` *(required, integer, 1-12)*: e.g. `12`
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "year": 2026,
    "month": 12,
    "total_events_in_month": 18,
    "events": [
      {
        "_id": "674722000000000000000001",
        "booking_id": "674719000000000000000001",
        "order_id": "00001 WFG",
        "client_name": "Tanzid Hossain",
        "phone": "01711002233",
        "event_date": "2026-12-15T18:00:00.000Z",
        "event_type": "Wedding",
        "venue": "Sena Kunja Hall, Dhaka",
        "package_name": "Gold Combination (Photo + Cinema)",
        "event_status": "Confirmed",
        "payment_status": "Advance Paid",
        "remaining_balance": "55000.00",
        "conflict_acknowledged": false
      }
    ],
    "date_conflicts": [
      {
        "date": "2026-12-15",
        "count": 2,
        "booking_ids": ["674719000000000000000001", "674719000000000000000009"]
      }
    ]
  }
}
```

---

### 7.2 Update Production Milestone Status
- **Path:** `/api/v1/admin/events/:id/status`
- **Method:** `PATCH`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "status": "Shoot Done",
  "note": "Filming and photography completed at Sena Kunja."
}
```
*Valid statuses:* `'Pending'` | `'Confirmed'` | `'Shoot Done'` | `'Editing'` | `'Delivered'`
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Event status updated.",
  "data": {
    "event_id": "674722000000000000000001",
    "event_status": "Shoot Done",
    "status_history": [
      {
        "status": "Confirmed",
        "changed_at": "2026-11-27T11:00:00.000Z",
        "changed_by": "admin"
      },
      {
        "status": "Shoot Done",
        "changed_at": "2026-12-16T02:00:00.000Z",
        "changed_by": "admin"
      }
    ]
  }
}
```

---

### 7.3 Acknowledge Event Date Conflict
- **Path:** `/api/v1/admin/events/:id/acknowledge-conflict`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Date conflict acknowledged by admin."
}
```

---

## 8. Admin Photo Selection Rooms Endpoints (`/api/v1/admin/rooms/*`)

### 8.1 Create Photo Selection Room
- **Path:** `/api/v1/admin/rooms`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "room_name": "Tanzid & Nusrat Wedding Gallery",
  "watermark_text": "WEDDING FILMOGRAPHY - PROOF ONLY",
  "description": "Please select 100 photos for album printing.",
  "selection_limit": 100,
  "password": "OptionalClientPassword#123",
  "expiry_date": "2027-01-31T23:59:59.000Z",
  "booking_id": "674719000000000000000001"
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "message": "Photo selection room created successfully.",
  "data": {
    "room_id": "674714000000000000000001",
    "room_name": "Tanzid & Nusrat Wedding Gallery",
    "private_link_token": "9e2a874b3f1c0d5e6a7b8c9d0e1f2a3b",
    "private_link_url": "https://weddingfilmography.com/gallery/9e2a874b3f1c0d5e6a7b8c9d0e1f2a3b",
    "selection_limit": 100,
    "is_locked": false,
    "created_at": "2026-11-27T15:35:00.000Z"
  }
}
```

---

### 8.2 Generate Presigned R2 Upload URLs (Batch Upload)
- **Path:** `/api/v1/admin/rooms/:id/photos/presign`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "files": [
    {
      "filename": "DSC_0001.JPG",
      "content_type": "image/jpeg",
      "size": 4200000
    },
    {
      "filename": "DSC_0002.JPG",
      "content_type": "image/jpeg",
      "size": 4350000
    }
  ]
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": [
    {
      "filename": "DSC_0001.JPG",
      "upload_url": "https://<account-id>.r2.cloudflarestorage.com/wfg-private/private/originals/674714000000000000000001/uuid-1.jpg?X-Amz-Signature=...",
      "original_key": "private/originals/674714000000000000000001/uuid-1.jpg"
    },
    {
      "filename": "DSC_0002.JPG",
      "upload_url": "https://<account-id>.r2.cloudflarestorage.com/wfg-private/private/originals/674714000000000000000001/uuid-2.jpg?X-Amz-Signature=...",
      "original_key": "private/originals/674714000000000000000001/uuid-2.jpg"
    }
  ]
}
```

---

### 8.3 Confirm Upload & Enqueue Watermark Job
- **Path:** `/api/v1/admin/rooms/:id/photos/uploaded`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "photos": [
    {
      "original_key": "private/originals/674714000000000000000001/uuid-1.jpg",
      "sort_order": 1
    },
    {
      "original_key": "private/originals/674714000000000000000001/uuid-2.jpg",
      "sort_order": 2
    }
  ]
}
```
- **Response `202 Accepted`:**
```json
{
  "success": true,
  "message": "Photos registered. Watermarking jobs enqueued to BullMQ.",
  "data": {
    "enqueued_count": 2
  }
}
```

---

### 8.4 Poll Watermarking Progress
- **Path:** `/api/v1/admin/rooms/:id/watermark-status`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "room_id": "674714000000000000000001",
    "total_photos": 150,
    "ready": 120,
    "pending": 28,
    "failed": 2,
    "percentage": 80.0
  }
}
```

---

### 8.5 Toggle Room Lock / Unlock
- **Path:** `/api/v1/admin/rooms/:id/lock`
- **Method:** `PATCH`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "is_locked": true
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Room lock state updated.",
  "data": {
    "room_id": "674714000000000000000001",
    "is_locked": true
  }
}
```

---

### 8.6 Export Selected Photo Filenames
- **Path:** `/api/v1/admin/rooms/:id/export-selections`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Query Parameters:**
  - `format` *(optional, string)*: `'csv'` | `'txt'` | `'json'` (Default `'csv'`)
- **Response `200 OK` (when `format=csv`):**
  - `Content-Type: text/csv`
  - `Content-Disposition: attachment; filename="Selections-Room-674714.csv"`
```csv
Photo ID,Original Key,Client Comment,Selected At
674720000000000000000001,private/originals/room-1/uuid-1.jpg,"Remove glare",2026-11-27T15:20:00Z
```

---

### 8.7 Delete Photo Selection Room
- **Path:** `/api/v1/admin/rooms/:id`
- **Method:** `DELETE`
- **Auth Required:** Admin JWT
- **Request Body:** None
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Room deleted and background deletion of R2 assets scheduled."
}
```

---

## 9. Admin CMS & Content Management Endpoints

### 9.1 Update Homepage CMS
- **Path:** `/api/v1/admin/cms/home`
- **Method:** `PUT`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "slider_videos": [
    {
      "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "youtube_id": "dQw4w9WgXcQ",
      "sort_order": 1
    }
  ],
  "intro_heading": "Capturing Timeless Love Stories",
  "intro_text": "We craft cinematic wedding films and photography that preserve your most treasured emotions.",
  "featured_items": [
    {
      "type": "photo",
      "key_or_url": "public/portfolio/featured-wedding-01.webp",
      "sort_order": 1
    }
  ],
  "cta_book_label": "Book Your Date",
  "cta_packages_label": "Explore Packages",
  "cta_book_visible": true,
  "cta_packages_visible": true
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Homepage CMS updated successfully and cache revalidated."
}
```

---

### 9.2 Packages Management (CRUD)
- **`GET /api/v1/admin/packages`**: List all packages (including hidden)
- **`POST /api/v1/admin/packages`**: Create new package
  - **Request Body:**
```json
{
  "name": "Platinum Cinema Exclusive",
  "type": "Cinematography",
  "price": "90000.00",
  "season_prices": {
    "Wedding Season": "100000.00"
  },
  "inclusions": "3 Cinema Shooters\n4K Drone Footage\nFull Feature Film\nTrailer Teaser",
  "edited_photos": 0,
  "video_length": "30-40 minutes",
  "team_size": 3,
  "advance_amount": "30000.00",
  "is_visible": true,
  "sort_order": 1
}
```
- **`PUT /api/v1/admin/packages/:id`**: Update existing package
- **`DELETE /api/v1/admin/packages/:id`**: Delete package
- **`PATCH /api/v1/admin/packages/:id/toggle-visibility`**: Quick toggle `is_visible`

---

### 9.3 Portfolio Management (CRUD)
- **`GET /api/v1/admin/portfolio`**: List portfolio with pagination and admin filters
- **`POST /api/v1/admin/portfolio`**: Add portfolio item
  - **Request Body:**
```json
{
  "media_type": "video",
  "category": "Cinematography",
  "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  "youtube_id": "dQw4w9WgXcQ",
  "package_tier": "Platinum",
  "is_featured": true,
  "sort_order": 1
}
```
- **`PUT /api/v1/admin/portfolio/:id`**: Update portfolio item
- **`DELETE /api/v1/admin/portfolio/:id`**: Delete portfolio item

---

### 9.4 Testimonials Management (CRUD)
- **`GET /api/v1/admin/testimonials`**: List all testimonials
- **`POST /api/v1/admin/testimonials`**: Create testimonial
  - **Request Body:**
```json
{
  "client_name": "Arif & Sanjida",
  "photo_key": "testimonials/arif.webp",
  "quote": "Unbelievable video quality. Loved every frame!",
  "rating": 5,
  "is_visible": true,
  "sort_order": 1
}
```
- **`PUT /api/v1/admin/testimonials/:id`**: Update testimonial
- **`DELETE /api/v1/admin/testimonials/:id`**: Delete testimonial

---

### 9.5 About Page & Team Members Management
- **`GET /api/v1/admin/cms/about`**: Get story, why choose us, achievements, team
- **`PUT /api/v1/admin/cms/about`**: Update story, why choose us, achievements
- **`POST /api/v1/admin/cms/team`**: Add team member
  - **Request Body:**
```json
{
  "name": "Tanvir Ahmed",
  "role": "Chief Colorist & Senior Editor",
  "photo_key": "team/tanvir.webp",
  "sort_order": 2,
  "is_visible": true
}
```
- **`PUT /api/v1/admin/cms/team/:id`**: Update team member
- **`DELETE /api/v1/admin/cms/team/:id`**: Remove team member

---

## 10. Admin Payment Methods Endpoints (`/api/v1/admin/payment-methods/*`)

### 10.1 Create Payment Receiving Method
- **Path:** `/api/v1/admin/payment-methods`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "method_name": "Nagad Merchant",
  "account_number": "01811223344",
  "account_name": "Wedding Filmography Ltd",
  "instructions": "Send Money or Payment with booking name as reference.",
  "is_enabled": true,
  "sort_order": 2
}
```
- **Response `201 Created`:**
```json
{
  "success": true,
  "data": {
    "_id": "674718000000000000000003",
    "method_name": "Nagad Merchant",
    "account_number": "01811223344",
    "is_enabled": true
  }
}
```

---

### 10.2 Toggle Payment Method Active State
- **Path:** `/api/v1/admin/payment-methods/:id/toggle`
- **Method:** `PATCH`
- **Auth Required:** Admin JWT
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Payment method status updated."
}
```

---

## 11. Admin Financial Reports & Inquiries (`/api/v1/admin/reports/*`, `/contacts`)

### 11.1 Monthly Financial Payment Report
- **Path:** `/api/v1/admin/reports/payments`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Query Parameters:**
  - `start_date` *(optional)*: e.g. `2026-11-01`
  - `end_date` *(optional)*: e.g. `2026-11-30`
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "period": {
      "start": "2026-11-01T00:00:00.000Z",
      "end": "2026-11-30T23:59:59.000Z"
    },
    "summary": {
      "total_contract_value": "1500000.00",
      "total_collected": "650000.00",
      "total_outstanding_balance": "850000.00",
      "total_bookings": 20
    },
    "breakdown_by_method": [
      {
        "method": "bKash Merchant",
        "total_collected": "400000.00",
        "transaction_count": 14
      },
      {
        "method": "City Bank Account",
        "total_collected": "250000.00",
        "transaction_count": 6
      }
    ]
  }
}
```

---

### 11.2 Export Financial Report
- **Path:** `/api/v1/admin/reports/payments/export`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Query Parameters:**
  - `format` *(required)*: `'csv'` | `'pdf'`
  - `start_date` *(optional)*: ISO Date
  - `end_date` *(optional)*: ISO Date
- **Response `200 OK`:**
  - `Content-Type: text/csv` or `application/pdf`
  - `Content-Disposition: attachment; filename="Payments-Report-Nov-2026.csv"`

---

### 11.3 List & Manage Contact Messages
- **`GET /api/v1/admin/contacts`**: List received inquiries (filter `is_read=false|true`)
- **`PATCH /api/v1/admin/contacts/:id/read`**: Mark inquiry as read/unread
- **`DELETE /api/v1/admin/contacts/:id`**: Remove inquiry

---

## 12. Admin Site Settings Endpoints (`/api/v1/admin/settings/*`)

### 12.1 Get Site Settings
- **Path:** `/api/v1/admin/settings`
- **Method:** `GET`
- **Auth Required:** Admin JWT
- **Response `200 OK`:**
```json
{
  "success": true,
  "data": {
    "phone": "+8801711002233",
    "email": "bookings@weddingfilmography.com",
    "address": "Dhanmondi, Dhaka",
    "whatsapp_number": "+8801711002233",
    "social_links": {
      "facebook": "https://facebook.com/weddingfilmography",
      "instagram": "https://instagram.com/weddingfilmography",
      "youtube": "https://youtube.com/@weddingfilmography",
      "tiktok": "https://tiktok.com/@weddingfilmography"
    },
    "logo_key": "branding/logo.png",
    "brand_colours": {
      "primary": "#0D0D0D",
      "secondary": "#D4AF37"
    },
    "smtp_config": {
      "provider": "resend",
      "from_name": "Wedding Filmography",
      "from_email": "bookings@weddingfilmography.com",
      "api_key_configured": true
    },
    "seasons": [
      {
        "name": "Wedding Season",
        "start_mmdd": "10-01",
        "end_mmdd": "02-28"
      }
    ],
    "google_map_embed": "https://maps.google.com/..."
  }
}
```

---

### 12.2 Update Site Settings & Seasons
- **Path:** `/api/v1/admin/settings`
- **Method:** `PUT`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "phone": "+8801711002233",
  "email": "bookings@weddingfilmography.com",
  "address": "Dhanmondi, Dhaka",
  "whatsapp_number": "+8801711002233",
  "social_links": {
    "facebook": "https://facebook.com/weddingfilmography",
    "instagram": "https://instagram.com/weddingfilmography",
    "youtube": "https://youtube.com/@weddingfilmography",
    "tiktok": "https://tiktok.com/@weddingfilmography"
  },
  "brand_colours": {
    "primary": "#0D0D0D",
    "secondary": "#D4AF37"
  },
  "smtp_config": {
    "provider": "resend",
    "api_key": "re_123456789",
    "from_name": "Wedding Filmography",
    "from_email": "bookings@weddingfilmography.com"
  },
  "seasons": [
    {
      "name": "Wedding Season",
      "start_mmdd": "10-01",
      "end_mmdd": "02-28"
    }
  ],
  "google_map_embed": "https://maps.google.com/..."
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Settings updated successfully."
}
```

---

### 12.3 Test Email Configuration
- **Path:** `/api/v1/admin/settings/test-email`
- **Method:** `POST`
- **Auth Required:** Admin JWT
- **Request Body:**
```json
{
  "recipient": "admin@weddingfilmography.com"
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "message": "Test email sent successfully. Check your inbox."
}
```

---

## 13. Internal & Webhook Endpoints (`/api/v1/internal/*`)

### 13.1 Next.js ISR On-Demand Revalidation
- **Path:** `/api/v1/internal/revalidate`
- **Method:** `POST`
- **Auth Required:** Secret Header (`X-Revalidate-Secret: <INTERNAL_REVALIDATION_SECRET>`)
- **Request Body:**
```json
{
  "paths": ["/", "/packages", "/portfolio", "/about", "/contact"]
}
```
- **Response `200 OK`:**
```json
{
  "success": true,
  "revalidated": true,
  "paths": ["/", "/packages", "/portfolio", "/about", "/contact"],
  "timestamp": "2026-11-27T15:40:00.000Z"
}
```
