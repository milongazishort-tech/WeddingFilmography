# Requirement Validation Report

## Wedding Filmography — Web Platform

| Field | Detail |
| :--- | :--- |
| **Reviewed Document** | [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md) (v2.0) |
| **Related Analysis** | [prd-analysis.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/prd-analysis.md) |
| **Validation Dimensions** | Missing Flow, Edge Case, Error Handling, Security, Validation, Permission, Notification, Exception |
| **Date** | 27 November 2026 |

---

## Validation Summary Matrix

| # | Dimension | PRD Coverage Status | Risk Level | Key Finding |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **Missing Flow** | Partial | High | Missing admin password recovery, booking cancellation/refund, remaining-balance installment flow, and photo-room draft auto-save. |
| 2 | **Edge Case** | Weak | High | Unhandled scenarios: multi-day weddings, simultaneous room editing, partial/over-payment, duplicate Transaction IDs, and date conflicts. |
| 3 | **Error Handling** | Missing | High | No defined behavior for failed emails, failed image uploads/watermarking, YouTube embed failures, or network drops during booking. |
| 4 | **Security** | Partial | High | Mentions HTTPS, auth, and right-click block, but lacks brute-force protection, signed URLs for private media, upload sanitization, and session rules. |
| 5 | **Validation** | Minimal | Medium | Mentions "required fields validated" (US-07) and selection limit (US-10), but lacks format, size, date, phone, and Transaction ID validation rules. |
| 6 | **Permission** | Partial | Medium | Single admin vs. public users is clear, but lacks room-link access rules (locked/expired states), admin route protection, and future v2 RBAC boundaries. |
| 7 | **Notification** | Partial | Medium | Covers 4 core emails + optional room link email, but lacks payment-rejected details, balance-paid confirmation, room-submitted alert details, and retry rules. |
| 8 | **Exception** | Missing | High | No handling for expired/locked rooms mid-session, payment gateway/bank typos, deleted packages linked to old bookings, or Order ID collisions. |

---

## 1. Missing Flow

Flows that are implied by the business or missing from [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md):

| ID | Missing Flow | Where It Applies | Impact & Recommended Requirement |
| :--- | :--- | :--- | :--- |
| **MF-01** | **Admin "Forgot Password" / Account Recovery** | Admin Login (§5.1, §10.9) | Currently only "Change admin password" (§10.9) exists while logged in. Add an email-based password reset flow with expiring reset tokens. |
| **MF-02** | **Remaining Balance / Second Payment Flow** | Events & Bookings (§7.3, §10.6) | §10.6 says admin updates the amount when additional payments arrive, but there is no UI flow for recording installment method, Transaction ID, date, and issuing an updated receipt. |
| **MF-03** | **Booking Cancellation & Refund Flow** | Bookings & Events (§10.5, §10.6) | No flow exists if an **Approved** client cancels before the shoot. Must define: status change (`Cancelled`), calendar removal, Order ID retirement, and refund tracking in Payments Report. |
| **MF-04** | **Photo Selection Room Draft / Save Progress Flow** | Photo Selection (§8.1, US-10) | Selecting 100–200 photos takes multiple sessions. Add an auto-save draft flow so selections and comments persist if the client closes and reopens the link before clicking Submit. |
| **MF-05** | **Client Re-submission After Payment Rejection** | Booking & Payment (§7.2, §10.5) | If `payment_status` is `Payment Rejected` (e.g., typo in Transaction ID), there is no flow for the client to submit corrected payment details without creating a duplicate booking. |
| **MF-06** | **Admin Room Re-open / Unlock Flow** | Photo Selection (§8.2, AS-12) | Locking is specified, but there is no flow for unlocking a room if a client requests to swap 2–3 photos after submitting. |
| **MF-07** | **Contact Form Inbox / Response Flow** | Contact Page (§6.6, US-14) | US-14 states messages go to "admin panel or admin email", but §10 (Admin Panel) has no Contact Messages module and §13 has no data model. |

---

## 2. Edge Case

Boundary and real-world scenarios not addressed in [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md):

| ID | Edge Case | Related PRD Section | Recommended Handling |
| :--- | :--- | :--- | :--- |
| **EC-01** | **Multi-day / Multi-event Weddings** | §6.4, §13.1, §13.6 | A single wedding often spans Holud, Wedding, and Reception on 2–3 dates. Clarify if one booking supports multiple dates or requires separate bookings. |
| **EC-02** | **Concurrent Photo Selection on Shared Link** | §8.1 (Step 9–13) | Couples/families share one private link across devices. If two devices select photos at once, selections can overwrite or exceed `selection_limit`. Enforce server-side limit checks and state sync. |
| **EC-03** | **Client Selects Fewer Photos Than Limit** | §8.1, US-12 | US-12 allows submit when ≥ 1 photo is selected. Confirm whether submitting 60 of 100 is allowed with a confirmation prompt ("You selected 60 of 100. Submit anyway?"). |
| **EC-04** | **Partial or Over-Payment by Client** | §6.4, §7.3 | Client enters `amount_paid` less than or greater than `advance_amount`. Define whether the system blocks, warns, or accepts and lets admin verify. |
| **EC-05** | **Package Deleted or Price Changed After Booking** | §10.4, §13.1 | `Booking` references `package_id`. If admin edits a package price or deletes a package later, existing bookings and receipts must preserve the **snapshot price and package name** from booking time. |
| **EC-06** | **Event Date in the Past or Same-Day Booking** | §6.4 | Date picker must block past dates and optionally enforce a minimum lead time (e.g., ≥ 2 days ahead). |
| **EC-07** | **Date Conflict with Multiple Teams** | §10.6 (Step 8) | A wedding studio may have 2–3 shooting teams. Clarify that date conflict shows a **non-blocking warning** (showing how many events are already on that date) rather than blocking approval. |
| **EC-08** | **Zero Enabled Payment Methods** | §6.4, §10.9 | If admin accidentally disables all payment methods, Step 2 of Booking cannot proceed. Prevent disabling the last active method or show a fallback message. |
| **EC-09** | **Season Boundary / Unknown Season Price** | §6.3, §13.2 | No date rules map `event_date` to `wedding_season` vs. `off_season`. Define season date ranges in Settings or let admin confirm seasonal pricing. |

---

## 3. Error Handling

[PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md) currently has **no dedicated error-handling requirements**. The following must be specified:

| ID | Failure Scenario | Expected System & User Behavior |
| :--- | :--- | :--- |
| **EH-01** | **Email Service Failure (SMTP / Resend / SendGrid down)** | Booking approval and Order ID generation must **not** fail silently or roll back if email sending fails. Log the failure, queue automatic retries, and show a "Retry Send Email" button + warning badge in Admin → Bookings. |
| **EH-02** | **Bulk Photo Upload Failure in Selection Room** | When uploading 500+ event photos, individual file failures (network drop, corrupt image) must not abort the whole batch. Show per-file progress, retry failed files, and clearly indicate which photos succeeded vs. failed. |
| **EH-03** | **Watermarking Job Failure** | Never expose an unwatermarked `original_url` as a fallback if watermarking fails. Mark the photo as `Processing Failed` in admin and allow retry. |
| **EH-04** | **Invalid or Private YouTube Link** | If admin pastes a broken, private, or non-embeddable YouTube URL on Home/Portfolio, validate the URL format and display a clean fallback thumbnail/message on the frontend instead of a broken iframe. |
| **EH-05** | **Payment Screenshot Upload Failure** | If upload fails (size/network), show a clear inline error allowing retry without clearing the rest of the booking form fields. |
| **EH-06** | **Database / API Timeout on Booking Submit** | Prevent duplicate booking submissions (disable submit button while in-flight + idempotency check) and show a friendly retry message if the request times out. |

---

## 4. Security

Review of security controls against PRD §14 and §8.2:

| ID | Security Area | Current PRD State | Gap & Required Control |
| :--- | :--- | :--- | :--- |
| **SEC-01** | **Original Photo & Screenshot Protection** | §13.4 has `original_url` & `watermarked_url`; §13.1 has `payment_screenshot`. | Store `original_url` and `payment_screenshot` in **private cloud buckets** (not public URLs). Serve only via short-lived signed URLs to authenticated admins. |
| **SEC-02** | **Photo Selection Room Link Entropy** | §8.1 generates a "private link". | Use cryptographically random tokens (e.g., UUIDv4 or 32+ char unguessable slug), not sequential IDs like `/room/1`, to prevent enumeration. |
| **SEC-03** | **Room Password & Admin Login Brute-Force** | §8.1 has optional room password; §5.1 has admin login. | Enforce rate limiting (e.g., max 5 failed attempts per 15 min), strong password hashing (`bcrypt`/`argon2`), and HTTP-only secure session cookies / short-lived JWTs. |
| **SEC-04** | **File Upload Security** | §6.4 (payment screenshot), §8.1 (room photos), §10.3 (portfolio). | Validate MIME type + magic bytes (allow only `image/jpeg`, `image/png`, `image/webp`), strip EXIF metadata if needed, enforce max file size, and sanitize filenames. |
| **SEC-05** | **YouTube URL & Rich-Text XSS Prevention** | §10.2, §10.3, §10.8 (admin-edited text & URLs). | Whitelist YouTube domains (`youtube.com`, `youtu.be`) when parsing embed IDs. Sanitize any HTML/text inputs before rendering. |
| **SEC-06** | **HTTPS & Security Headers** | §14 mentions "HTTPS everywhere". | Add CSP (Content Security Policy) allowing YouTube iframes and image CDN only, plus CSRF protection on state-changing admin endpoints. |
| **SEC-07** | **Watermark Bypass Reality** | §8.2 disables right-click and download. | Clarify that right-click blocking is a UI deterrent only; **server-side burned-in watermarks** on reduced-resolution web previews are the actual security control. |

---

## 5. Validation

Input and business-rule validations missing from [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md):

| ID | Field / Entity | Missing Validation Rule |
| :--- | :--- | :--- |
| **VAL-01** | **Phone Number & Sender Number** | Validate format (e.g., Bangladesh mobile format `01XXXXXXXXX` / `+8801XXXXXXXXX` or international E.164 if overseas clients book). |
| **VAL-02** | **Email Address** | Standard RFC email format validation on Booking and Contact forms, plus SMTP email validation in Settings. |
| **VAL-03** | **Transaction ID (`transaction_id`)** | Minimum/maximum length, alphanumeric trimming, and uniqueness check (warn or block if the same `transaction_id` + `payment_method` already exists in another booking). |
| **VAL-04** | **Amount Paid (`amount_paid`)** | Must be a positive number (`> 0`), numeric only, and not exceed reasonable bounds. |
| **VAL-05** | **Payment Screenshot** | Max file size (e.g., 5 MB) and allowed formats (`JPG`, `PNG`, `WEBP`). |
| **VAL-06** | **Event Date (`event_date`)** | Must be a valid future date (not in the past). |
| **VAL-07** | **Photo Selection Room Limits** | `selection_limit` must be `≥ 1`; `expiry_date` must be in the future; `watermark_text` must not be empty. |
| **VAL-08** | **Photo Comments (`client_comment`)** | Enforce a character limit (e.g., max 250–500 characters per photo) to prevent abuse. |
| **VAL-09** | **YouTube Links** | Validate that pasted links resolve to a valid YouTube video ID before saving in Home/Portfolio CMS. |

---

## 6. Permission

Access control and authorization checks needed across [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md):

| ID | Actor / Resource | Current State & Missing Rule |
| :--- | :--- | :--- |
| **PERM-01** | **Admin API & Route Protection** | Every `/admin/*` page and `/api/admin/*` endpoint must enforce valid admin session authentication. Unauthenticated requests must return `401 Unauthorized` and redirect to login. |
| **PERM-02** | **Locked Photo Selection Room** | When `is_locked = true`, client APIs (`PUT /select`, `POST /comment`, `POST /submit`) must reject mutations server-side (`403 Forbidden`), not just hide buttons in the UI. |
| **PERM-03** | **Expired Photo Selection Room** | When `current_date > expiry_date`, client access to view/select photos must be blocked server-side with a clear "This link has expired" message, while Admin retains full access. |
| **PERM-04** | **Public vs. Hidden Packages** | Packages with `is_visible = false` must be excluded from public APIs (`GET /packages`) and rejected if someone tries to submit a booking for a hidden `package_id`. |
| **PERM-05** | **Public Payment Method Visibility** | Disabled payment methods (`is_enabled = false`) must not be returned by public booking endpoints. |
| **PERM-06** | **Future Multi-Admin Readiness (v2)** | Even with 1 admin in v1, tag audit actions (`approved_by`, `status_updated_by`) cleanly so v2 role-based access (e.g., Editor vs. Owner) can be added without schema rewrites. |

---

## 7. Notification

Review of PRD §12 (Email Automation) and in-app notifications:

| ID | Event / Trigger | Gap in Current PRD | Recommended Requirement |
| :--- | :--- | :--- | :--- |
| **NOTIF-01** | **Admin Alert: Client Submits Photo Selection** | §8.1 Step 13 & US-12 say "Admin is notified", but §12 has **no email/notification entry** for this event. | Add an automated email (and dashboard badge) to Admin when a client submits a Photo Selection Room. |
| **NOTIF-02** | **Client Email: Remaining Balance / Fully Paid** | §10.6 lets admin record final payment, but §12 has no notification. | Specify whether the client receives an updated receipt email when `payment_status` changes to `Fully Paid`. |
| **NOTIF-03** | **Client Email: Booking Rejection Reason** | §12 says "No specific reason required." | Allow an **optional** admin note (e.g., "Invalid Transaction ID — please contact us" or "Date unavailable") to be included in the rejection email. |
| **NOTIF-04** | **Admin In-App Notification Center** | §10.1 shows pending counts on Dashboard, but no real-time/unread alerts. | Add unread indicators for new bookings, new contact messages, and newly submitted photo selections. |
| **NOTIF-05** | **Email Template Branding & Sender Config** | §12 mentions logo and Settings config. | Specify fallback sender behavior if SMTP is not yet configured (prevent silent crashes during testing/launch). |

---

## 8. Exception

Unexpected states and concurrency/system exceptions not covered in [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md):

| ID | Exception Scenario | Impact | Recommended Handling |
| :--- | :--- | :--- | :--- |
| **EX-01** | **Order ID Race Condition** | If two bookings are approved simultaneously, sequential `00001 WFG` generation could collide or duplicate. | Generate `order_id` atomically using a database sequence / transaction lock (`UNIQUE` constraint on `order_id`). |
| **EX-02** | **Room Expires or Is Locked Mid-Session** | Client opens a room before expiry, spends 1 hour selecting, and hits Submit after expiry/lock. | Return a clear, friendly error message explaining the room was locked/expired and advising them to contact the team. |
| **EX-03** | **Admin Deletes a Photo While Client Is Viewing Room** | Client clicks or submits a photo ID that was just deleted by admin. | Gracefully ignore deleted photo IDs or refresh the gallery with a notice. |
| **EX-04** | **Duplicate Booking Submission (Double-Click / Refresh)** | Client refreshes the confirmation page or double-clicks Submit, creating two Pending bookings. | Disable Submit during API call, redirect to a dedicated `/booking/success` state, and apply idempotency or duplicate-check (same email + event_date + package within 5 minutes). |
| **EX-05** | **Client Enters Wrong Email on Booking** | Confirmation email with Order ID bounces. | Allow admin to **edit client email** on a booking and **resend** the confirmation email + receipt. |
| **EX-06** | **Storage Quota / File Limit Exceeded** | Uploading 2,000 high-res photos in one room hits server memory or cloud limits. | Define max photo count per room, client-side resize/compression before upload (or chunked direct-to-cloud uploads), and clear quota error messages. |

---

## Next Steps

1. Review the **High Risk** items across **Missing Flow**, **Edge Case**, **Error Handling**, and **Security** first.
2. Confirm decisions on the open business rules (especially **MF-02** multi-installment payments, **EC-01** multi-day events, **EC-09** seasonal pricing rules, and **NOTIF-01/02** emails).
3. Update [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md) to incorporate the approved validation rules, error handling, and missing data models before UI/UX wireframing and database schema design begin.
