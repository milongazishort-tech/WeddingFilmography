# Data Flow Diagram (DFD)

## Wedding Filmography — Web Platform

| Field | Detail |
| :--- | :--- |
| **Project** | Wedding Filmography — Web Platform |
| **Document** | Data Flow Diagram (DFD) |
| **DFD Standard** | Yourdon & DeMarco Notation |
| **Source Architecture** | [architecture.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/architecture.md) |
| **Source PRD** | [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md) |
| **Date** | 27 November 2026 |

---

## Table of Contents

1. [Context Diagram (Level 0)](#1-context-diagram-level-0)
2. [Level 1 DFD — System Decomposition](#2-level-1-dfd--system-decomposition)
3. [Level 2 DFD — Process Decomposition](#3-level-2-dfd--process-decomposition)
4. [Data Dictionary](#4-data-dictionary)
5. [Data Flow Table](#5-data-flow-table)
6. [Process Table](#6-process-table)
7. [Data Store Table](#7-data-store-table)
8. [Draw.io XML](#8-drawio-xml)
9. [Validation Report](#9-validation-report)

---

## 1. Context Diagram (Level 0)

The Context Diagram shows the entire Wedding Filmography system as a single process, with all external entities and the top-level data flows between them and the system.

### 1.1 External Entities

| ID | Entity | Description |
| :--- | :--- | :--- |
| **E1** | Visitor / Prospective Client | Any member of the public who browses the site, views portfolio and packages, submits a booking with advance payment proof. |
| **E2** | Booked Client | A client whose booking is approved; accesses Photo Selection Room via private link. |
| **E3** | Admin (Business Owner) | The single authenticated admin who manages all content, verifies payments, approves bookings, tracks events, and manages photo rooms. |
| **E4** | Email Service (Resend / SendGrid) | External transactional email provider. Receives formatted email payloads and delivers them to clients and admin. |
| **E5** | Cloud Storage (Cloudflare R2) | External object storage. Stores original photos (private), watermarked previews (public), payment screenshots, portfolio images, and logo/media assets. |
| **E6** | YouTube | External video platform. Provides embeddable video iframes for portfolio and home page slider. |
| **E7** | Mobile Payment Services | External payment apps/banks (bKash, Rocket, Nagad, Bank). Clients pay externally then enter proof on the booking form. No API integration — manual verification. |
| **E8** | Redis (BullMQ) | External job queue backing store. Receives watermark job payloads and feeds them to the watermark worker. |

### 1.2 Context Diagram (Mermaid)

```mermaid
flowchart TD
    E1["E1\nVisitor /\nProspective Client"]
    E2["E2\nBooked Client"]
    E3["E3\nAdmin"]
    E4["E4\nEmail Service\nResend/SendGrid"]
    E5["E5\nCloud Storage\nCloudflare R2"]
    E6["E6\nYouTube"]
    E7["E7\nMobile Payment\nServices"]
    E8["E8\nRedis / BullMQ"]

    SYS(["0\nWedding Filmography\nWeb Platform"])

    E1 -->|"Browse requests, booking form data,\npayment proof, contact messages"| SYS
    SYS -->|"Public pages, package info,\npayment method details,\nbooking acknowledgement"| E1

    E2 -->|"Photo selections, photo comments,\nselection submission"| SYS
    SYS -->|"Watermarked photo gallery,\nlive selection counter,\nconfirmation messages"| E2

    E3 -->|"CMS edits, booking approvals/rejections,\npayment verifications, event status updates,\nroom creation, settings changes"| SYS
    SYS -->|"Admin dashboard, booking list,\npayment details, screenshots,\nselection results, reports, receipts"| E3

    SYS -->|"Formatted email payloads\n(booking confirmed, rejected,\nreceipt, admin notification)"| E4
    E4 -->|"Delivery status (sent / failed)"| SYS

    SYS -->|"Original photo upload (private),\nwatermarked preview upload (public),\npayment screenshot upload"| E5
    E5 -->|"Signed/presigned URLs,\nwatermarked image data"| SYS

    E6 -->|"Embeddable iframe content"| SYS

    SYS -->|"Watermark job payload\n(photoId, originalKey, watermarkText)"| E8
    E8 -->|"Job completion / failure events"| SYS

    E7 -->|"Clients make external payments;\npayment proof (TxID, amount)\nentered into booking form"| E1
```

---

## 2. Level 1 DFD — System Decomposition

The system is decomposed into 7 major processes. Each process interacts with one or more data stores and external entities.

### 2.1 Processes (Level 1)

| ID | Process | Description |
| :--- | :--- | :--- |
| **P1** | Manage Public Website | Serve and update all public-facing pages (Home, Portfolio, Packages, About, Contact). Handle CMS edits from admin and cache invalidation via ISR webhook. |
| **P2** | Process Booking & Payment | Accept booking form submissions, store payment proof, notify admin, support admin payment verification, approve/reject bookings, generate Order IDs and receipts, dispatch confirmation emails, create event records. |
| **P3** | Manage Photo Selection Rooms | Create rooms, upload and watermark photos via background jobs, generate private room links, serve watermarked galleries to clients, persist per-click selections (auto-save), lock rooms, provide admin download of selections. |
| **P4** | Manage Monthly Events | Display events on calendar/list by month, update event workflow status (Pending → Confirmed → Shoot Done → Editing → Delivered), track payment balances, alert on date conflicts. |
| **P5** | Generate Payments Report | Aggregate payment data, provide filters and search, export CSV/PDF payment reports for the admin. |
| **P6** | Manage System Settings | Update site settings (contact info, social links, logo, branding, email config, season date ranges), configure and toggle payment methods, manage admin credentials. |
| **P7** | Manage Admin Authentication | Handle admin login (JWT cookie), token refresh, brute-force rate limiting, forgot/reset password via email token. |

### 2.2 Data Stores (Level 1)

| ID | Data Store | Technology | Description |
| :--- | :--- | :--- | :--- |
| **DS1** | Bookings | MongoDB Atlas | All booking records including client info, package snapshot, payment installments array, booking status, payment status, remaining balance, Order ID, idempotency key. |
| **DS2** | Packages | MongoDB Atlas | Package definitions: name, type, prices, season prices, inclusions, advance amount, visibility. |
| **DS3** | Photo Rooms | MongoDB Atlas | Room metadata: name, watermark text, description, selection limit, token, password hash, expiry date, lock status. |
| **DS4** | Photos | MongoDB Atlas | Per-photo records: room reference, original/watermarked cloud storage keys, watermark_status, is_selected, client_comment, sort_order. |
| **DS5** | Events | MongoDB Atlas | Event status records linked 1:1 to approved Bookings. Status history with timestamps. |
| **DS6** | Payment Methods | MongoDB Atlas | Admin-configured payment method settings: account numbers, bank details, instructions, enabled flag. |
| **DS7** | Site Settings | MongoDB Atlas | Singleton: contact info, social links, logo key, brand colours, SMTP config, seasons array, map embed. |
| **DS8** | Portfolio Items | MongoDB Atlas | Portfolio photos and video items: media type, category, image key / YouTube URL, package tier, featured flag, sort order. |
| **DS9** | Testimonials | MongoDB Atlas | Client reviews: name, photo key, quote, rating, visibility, sort order. |
| **DS10** | Admin Users | MongoDB Atlas | Admin credentials: email, password hash, role, password reset token with expiry. |
| **DS11** | Email Logs | MongoDB Atlas | Email dispatch audit log: type, recipient, status (sent/failed), error message, timestamp. |
| **DS12** | Contact Messages | MongoDB Atlas | Contact form submissions: name, email, message, is_read, timestamp. |
| **DS13** | Counters | MongoDB Atlas | Atomic sequence counter (`order_id`) for Order ID generation. |
| **DS14** | Cloud Storage (R2) | Cloudflare R2 | Binary file storage: private originals, private payment screenshots, public watermarked previews, public portfolio/logo/testimonial images. |
| **DS15** | Job Queue | Redis (BullMQ) | Watermark job queue: holds pending/active/failed watermark jobs with photoId, keys, and retry state. |

### 2.3 Level 1 DFD (Mermaid)

```mermaid
flowchart TD
    E1["E1 Visitor /\nProspective Client"]
    E2["E2 Booked Client"]
    E3["E3 Admin"]
    E4["E4 Email Service"]
    E6["E6 YouTube"]
    E7["E7 Payment Services"]

    P1(["P1\nManage Public\nWebsite"])
    P2(["P2\nProcess Booking\n& Payment"])
    P3(["P3\nManage Photo\nSelection Rooms"])
    P4(["P4\nManage Monthly\nEvents"])
    P5(["P5\nGenerate Payments\nReport"])
    P6(["P6\nManage System\nSettings"])
    P7(["P7\nManage Admin\nAuth"])

    DS1[/"DS1 Bookings"/]
    DS2[/"DS2 Packages"/]
    DS3[/"DS3 Photo Rooms"/]
    DS4[/"DS4 Photos"/]
    DS5[/"DS5 Events"/]
    DS6[/"DS6 Payment Methods"/]
    DS7[/"DS7 Site Settings"/]
    DS8[/"DS8 Portfolio Items"/]
    DS9[/"DS9 Testimonials"/]
    DS10[/"DS10 Admin Users"/]
    DS11[/"DS11 Email Logs"/]
    DS12[/"DS12 Contact Messages"/]
    DS13[/"DS13 Counters"/]
    DS14[/"DS14 Cloud Storage R2"/]
    DS15[/"DS15 Job Queue Redis"/]

    E1 -->|"Page requests"| P1
    P1 -->|"Rendered pages, package cards,\nportfolio gallery, reviews"| E1
    E6 -.->|"Video iframe embed"| P1
    P1 --- DS2
    P1 --- DS7
    P1 --- DS8
    P1 --- DS9
    P1 --- DS12
    E3 -->|"CMS edits (text, videos, photos)"| P1
    P1 -->|"ISR revalidate webhook"| P1

    E1 -->|"Booking form + payment proof"| P2
    E7 -.->|"Client pays externally;\nenters TxID on form"| E1
    P2 -->|"Booking acknowledgement"| E1
    P2 --- DS1
    P2 --- DS2
    P2 --- DS6
    P2 --- DS13
    P2 --- DS11
    E3 -->|"Verify payment, approve/reject"| P2
    P2 -->|"Booking list, payment screenshots"| E3
    P2 -->|"Confirmation/rejection emails + PDF receipt"| E4
    P2 -->|"Write approved event"| DS5
    P2 -->|"Screenshot upload"| DS14

    E2 -->|"Photo selection toggles,\ncomments, submission"| P3
    P3 -->|"Watermarked gallery,\nlive counter, confirmation"| E2
    E3 -->|"Create room, upload photos,\nset watermark/limit/password"| P3
    P3 -->|"Private room link, selection list,\nwatermark progress status"| E3
    P3 --- DS3
    P3 --- DS4
    P3 -->|"Enqueue watermark jobs"| DS15
    DS15 -->|"Watermark job results"| P3
    P3 -->|"Original upload, watermarked upload"| DS14
    DS14 -->|"Signed original URLs,\nwatermarked URLs"| P3

    E3 -->|"Update event status,\nrecord additional payments"| P4
    P4 -->|"Monthly calendar, list view,\npayment balances, conflict alerts"| E3
    P4 --- DS5
    P4 --- DS1

    E3 -->|"Request report, filters, export"| P5
    P5 -->|"Payment summary, filtered list,\nCSV/PDF export"| E3
    P5 --- DS1
    P5 --- DS5

    E3 -->|"Update settings, payment methods,\nadmin credentials"| P6
    P6 -->|"Current settings"| E3
    P6 --- DS7
    P6 --- DS6
    P6 --- DS10

    E3 -->|"Login credentials,\nreset password request"| P7
    P7 -->|"JWT auth cookie,\nreset email link"| E3
    P7 --- DS10
    P7 -->|"Password reset email"| E4
```

---

## 3. Level 2 DFD — Process Decomposition

Each major process is decomposed into its sub-processes.

---

### 3.1 P2 — Process Booking & Payment (Level 2)

```mermaid
flowchart TD
    E1["E1\nProspective Client"]
    E3["E3\nAdmin"]
    E4["E4\nEmail Service"]

    DS1[/"DS1 Bookings"/]
    DS2[/"DS2 Packages"/]
    DS5[/"DS5 Events"/]
    DS6[/"DS6 Payment Methods"/]
    DS7[/"DS7 Site Settings\n(seasons[])"/]
    DS11[/"DS11 Email Logs"/]
    DS13[/"DS13 Counters"/]
    DS14[/"DS14 Cloud Storage R2\n(screenshots)"/]

    P2_1(["P2.1\nDisplay Booking\nForm & Methods"])
    P2_2(["P2.2\nResolve Season\nPrice"])
    P2_3(["P2.3\nValidate & Store\nBooking"])
    P2_4(["P2.4\nSend Booking\nAcknowledgement"])
    P2_5(["P2.5\nVerify Payment"])
    P2_6(["P2.6\nApprove Booking /\nGenerate Order ID"])
    P2_7(["P2.7\nReject Booking"])
    P2_8(["P2.8\nGenerate PDF\nReceipt & Send Email"])

    E1 -->|"Select package, choose event_date"| P2_1
    DS6 -->|"Enabled payment methods\n& account details"| P2_1
    DS2 -->|"Package price, advance_amount"| P2_1
    P2_1 -->|"Package + date"| P2_2
    DS7 -->|"seasons[] date ranges"| P2_2
    P2_2 -->|"Resolved season price"| P2_1
    P2_1 -->|"Booking form + payment step UI"| E1

    E1 -->|"Booking form data + payment proof\n+ idempotency_key"| P2_3
    P2_3 -->|"Check idempotency_key\n(prevent duplicates)"| DS1
    P2_3 -->|"Upload screenshot"| DS14
    P2_3 -->|"Save Booking (status: Pending)"| DS1
    P2_3 -->|"Booking saved"| P2_4
    P2_4 -->|"'Thank you' message"| E1
    P2_4 -->|"Admin notification email payload"| E4
    P2_4 -->|"Log email attempt"| DS11

    E3 -->|"View booking + screenshot,\nmark payment status"| P2_5
    P2_5 -->|"Read booking + payment details"| DS1
    DS14 -->|"Signed screenshot URL"| P2_5
    P2_5 -->|"Update payment_status\n(Advance Paid / Payment Rejected)"| DS1
    P2_5 -->|"Updated booking view"| E3

    E3 -->|"Click Approve"| P2_6
    P2_6 -->|"Read booking"| DS1
    P2_6 -->|"Atomic $inc on counter"| DS13
    DS13 -->|"Next sequence number"| P2_6
    P2_6 -->|"Write order_id,\nset status: Approved"| DS1
    P2_6 -->|"Create Event record"| DS5
    P2_6 -->|"Trigger receipt + email"| P2_8

    E3 -->|"Click Reject"| P2_7
    P2_7 -->|"Set status: Rejected"| DS1
    P2_7 -->|"Rejection email payload"| E4
    P2_7 -->|"Log email"| DS11

    P2_8 -->|"Read booking + package snapshot"| DS1
    P2_8 -->|"Generate PDF receipt (pdfkit)"| P2_8
    P2_8 -->|"Confirmation email + PDF payload"| E4
    E4 -->|"Delivery status"| P2_8
    P2_8 -->|"Log email attempt (sent/failed)"| DS11
    P2_8 -->|"Confirmed booking view,\nretry button if email failed"| E3
```

---

### 3.2 P3 — Manage Photo Selection Rooms (Level 2)

```mermaid
flowchart TD
    E2["E2\nBooked Client"]
    E3["E3\nAdmin"]

    DS3[/"DS3 Photo Rooms"/]
    DS4[/"DS4 Photos"/]
    DS14[/"DS14 Cloud Storage R2"/]
    DS15[/"DS15 Job Queue\nRedis/BullMQ"/]

    P3_1(["P3.1\nCreate Room &\nGenerate Token"])
    P3_2(["P3.2\nUpload Photos\n& Presign URLs"])
    P3_3(["P3.3\nEnqueue Watermark\nJobs"])
    P3_4(["P3.4\nProcess Watermark\n(BullMQ Worker)"])
    P3_5(["P3.5\nPoll Watermark\nProgress"])
    P3_6(["P3.6\nAuthenticate\nRoom Access"])
    P3_7(["P3.7\nServe Photo\nGallery"])
    P3_8(["P3.8\nToggle Photo\nSelection (Auto-Save)"])
    P3_9(["P3.9\nSubmit Final\nSelection"])
    P3_10(["P3.10\nAdmin Review &\nDownload Selections"])
    P3_11(["P3.11\nLock / Unlock\nRoom"])

    E3 -->|"Room name, watermark text,\ndescription, limit, password, expiry"| P3_1
    P3_1 -->|"Save room metadata,\ngenerate crypto token"| DS3
    P3_1 -->|"Private room link"| E3

    E3 -->|"Upload batch of photos"| P3_2
    P3_2 -->|"Request presigned upload URLs"| DS14
    DS14 -->|"Presigned upload URLs"| P3_2
    P3_2 -->|"Return presigned URLs to browser"| E3
    E3 -->|"Direct upload to R2\n(browser → R2)"| DS14
    E3 -->|"Notify Express: upload complete\n(photoId batch)"| P3_3
    P3_3 -->|"Create Photo records\n(watermark_status: pending)"| DS4
    P3_3 -->|"Enqueue watermark jobs\n(photoId, originalKey, watermarkText)"| DS15

    DS15 -->|"Pop watermark job"| P3_4
    P3_4 -->|"Download original\n(signed URL)"| DS14
    P3_4 -->|"Apply sharp watermark overlay\n(resize + text composite)"| P3_4
    P3_4 -->|"Upload watermarked WebP\nto public prefix"| DS14
    P3_4 -->|"Update watermark_status:\nready / failed"| DS4

    E3 -->|"Poll progress"| P3_5
    P3_5 -->|"Count by watermark_status"| DS4
    P3_5 -->|"{ total, ready, pending, failed }"| E3

    E2 -->|"Open room link (+ optional password)"| P3_6
    P3_6 -->|"Read room by token,\ncheck expiry, check is_locked"| DS3
    P3_6 -->|"Verify password (bcrypt compare)"| DS3
    P3_6 -->|"Set scoped roomSession cookie\nor 403/410 error"| E2

    E2 -->|"Request photo gallery"| P3_7
    P3_7 -->|"Read photos (watermark_status: ready)"| DS4
    P3_7 -->|"Generate public CDN URLs\n(watermarked_key)"| DS14
    P3_7 -->|"Gallery: watermarked URLs\n+ is_selected states + counter"| E2

    E2 -->|"Click to select/deselect photo"| P3_8
    P3_8 -->|"Check is_locked + expiry\non every toggle"| DS3
    P3_8 -->|"Check selection_limit\nbefore selecting"| DS4
    P3_8 -->|"Update is_selected,\nsave comment if present"| DS4
    P3_8 -->|"{ selected: bool, totalSelected: n }"| E2

    E2 -->|"Click Submit"| P3_9
    P3_9 -->|"Read room + selected photos"| DS4
    P3_9 -->|"Mark submission timestamp\nin room record"| DS3
    P3_9 -->|"Success confirmation"| E2

    E3 -->|"View or download selections"| P3_10
    P3_10 -->|"Read is_selected photos\n+ client_comments"| DS4
    P3_10 -->|"Selection list (CSV/display)\nfor admin"| E3

    E3 -->|"Lock / Unlock room"| P3_11
    P3_11 -->|"Update is_locked flag"| DS3
    P3_11 -->|"Updated room state"| E3
```

---

### 3.3 P1 — Manage Public Website (Level 2)

```mermaid
flowchart TD
    E1["E1\nVisitor"]
    E3["E3\nAdmin"]
    E4["E4\nEmail Service"]
    E6["E6\nYouTube"]

    DS2[/"DS2 Packages"/]
    DS7[/"DS7 Site Settings"/]
    DS8[/"DS8 Portfolio Items"/]
    DS9[/"DS9 Testimonials"/]
    DS11[/"DS11 Email Logs"/]
    DS12[/"DS12 Contact Messages"/]
    DS14[/"DS14 Cloud Storage R2"/]

    P1_1(["P1.1\nServe Home Page\n(ISR)"])
    P1_2(["P1.2\nServe Portfolio\n(ISR)"])
    P1_3(["P1.3\nServe Packages\n(ISR)"])
    P1_4(["P1.4\nServe About &\nContact (ISR)"])
    P1_5(["P1.5\nHandle Contact\nForm Submission"])
    P1_6(["P1.6\nAdmin CMS Edit\n+ ISR Invalidation"])

    E1 -->|"GET /"| P1_1
    DS7 -->|"Social links, logo, CTA labels"| P1_1
    DS8 -->|"Featured items"| P1_1
    DS9 -->|"Testimonials"| P1_1
    DS2 -->|"Package highlights"| P1_1
    E6 -.->|"Slider video iframes"| P1_1
    P1_1 -->|"Rendered Home page (SSR/ISR)"| E1

    E1 -->|"GET /portfolio\n?tab=photography&filter=gold"| P1_2
    DS8 -->|"Portfolio items\n(filtered by category + tier)"| P1_2
    DS14 -->|"Portfolio image CDN URLs"| P1_2
    P1_2 -->|"Filtered gallery + YouTube embeds"| E1

    E1 -->|"GET /packages"| P1_3
    DS2 -->|"All visible packages\nwith season prices"| P1_3
    DS7 -->|"seasons[] for display"| P1_3
    P1_3 -->|"Package cards with\n'Book This Package' links"| E1

    E1 -->|"GET /about, GET /contact"| P1_4
    DS7 -->|"Contact info, map embed, social links"| P1_4
    P1_4 -->|"About page, Contact page"| E1

    E1 -->|"Contact form: name, email, message"| P1_5
    P1_5 -->|"Save to contact_messages"| DS12
    P1_5 -->|"Admin notification email payload"| E4
    P1_5 -->|"Log email delivery"| DS11
    P1_5 -->|"'Message sent' confirmation"| E1

    E3 -->|"CMS: edit text, upload photos,\npaste YouTube URLs"| P1_6
    P1_6 -->|"Upload media"| DS14
    P1_6 -->|"Update DS7/DS8/DS9/DS2"| DS7
    P1_6 -->|"POST /api/revalidate\n(shared secret + path)"| P1_1
    P1_6 -->|"revalidatePath triggered\nfor changed page"| P1_2
```

---

### 3.4 P4 — Manage Monthly Events (Level 2)

```mermaid
flowchart TD
    E3["E3\nAdmin"]
    DS1[/"DS1 Bookings"/]
    DS5[/"DS5 Events"/]

    P4_1(["P4.1\nDisplay Monthly\nCalendar / List View"])
    P4_2(["P4.2\nUpdate Event\nWorkflow Status"])
    P4_3(["P4.3\nTrack Payment\nBalance"])
    P4_4(["P4.4\nDate Conflict\nDetection"])

    E3 -->|"Select month"| P4_1
    P4_1 -->|"Query events by month"| DS5
    DS1 -->|"Client name, package,\npayment balance per booking"| P4_1
    P4_1 -->|"Calendar + list: Order ID, client,\ndate, venue, package,\nstatus, payment balance"| E3

    E3 -->|"Click status badge\n(e.g. Shoot Done → Editing)"| P4_2
    P4_2 -->|"Append status_history entry\n(new status + timestamp)"| DS5
    P4_2 -->|"Updated event view"| E3

    E3 -->|"Record additional payment"| P4_3
    P4_3 -->|"Append to payments[]\nin booking"| DS1
    P4_3 -->|"Recalculate remaining_balance"| DS1
    P4_3 -->|"If balance = 0: set payment_status\nto Fully Paid"| DS1
    P4_3 -->|"Updated balance display"| E3

    DS5 -->|"Existing event dates"| P4_4
    E3 -->|"Approve booking\n(triggers conflict check)"| P4_4
    P4_4 -->|"Count events on same event_date"| DS5
    P4_4 -->|"Date conflict warning\n(non-blocking)"| E3
```

---

### 3.5 P5 — Generate Payments Report (Level 2)

```mermaid
flowchart TD
    E3["E3\nAdmin"]
    DS1[/"DS1 Bookings"/]
    DS5[/"DS5 Events"/]

    P5_1(["P5.1\nAggregate\nPayment Summary"])
    P5_2(["P5.2\nFilter & Search\nPayment List"])
    P5_3(["P5.3\nExport CSV / PDF\nReport"])

    E3 -->|"Open Payments Report"| P5_1
    DS1 -->|"All bookings with\npayment amounts + statuses"| P5_1
    P5_1 -->|"Total collected this month,\ntotal pending,\ntotal remaining balances"| E3

    E3 -->|"Apply filters: status, method,\ndate range, search by Order ID/name"| P5_2
    P5_2 -->|"MongoDB query with\naggregation pipeline"| DS1
    P5_2 -->|"Filtered payment list:\nOrder ID, client, method,\nTxID, amount, status, date"| E3

    E3 -->|"Click Export CSV / Export PDF"| P5_3
    P5_3 -->|"Fetch matching records"| DS1
    P5_3 -->|"Build CSV or pdfkit PDF\nwith payment table"| P5_3
    P5_3 -->|"File download\n(attachment)"| E3
```

---

### 3.6 P6 — Manage System Settings (Level 2)

```mermaid
flowchart TD
    E3["E3\nAdmin"]
    DS6[/"DS6 Payment Methods"/]
    DS7[/"DS7 Site Settings"/]
    DS10[/"DS10 Admin Users"/]
    DS14[/"DS14 Cloud Storage R2\n(logo/branding)"/]

    P6_1(["P6.1\nUpdate Site Settings\n& Branding"])
    P6_2(["P6.2\nConfigure Payment\nMethods"])
    P6_3(["P6.3\nUpdate Admin\nPassword"])

    E3 -->|"Contact info, social links, seasons,\nemail config, logo upload"| P6_1
    P6_1 -->|"Upload logo to public prefix"| DS14
    P6_1 -->|"Save site settings,\nseasons[], smtp_config"| DS7
    P6_1 -->|"Updated settings view"| E3

    E3 -->|"Toggle methods, edit account numbers,\nbank details, instructions, add method"| P6_2
    P6_2 -->|"Read / write payment methods"| DS6
    P6_2 -->|"Updated payment methods list"| E3

    E3 -->|"Current password, new password"| P6_3
    P6_3 -->|"Verify current password (bcrypt)\n& update password_hash"| DS10
    P6_3 -->|"'Password updated successfully'"| E3
```

---

### 3.7 P7 — Manage Admin Authentication (Level 2)

```mermaid
flowchart TD
    E3["E3\nAdmin"]
    E4["E4\nEmail Service"]
    DS10[/"DS10 Admin Users"/]
    DS11[/"DS11 Email Logs"/]

    P7_1(["P7.1\nLogin\n(Rate-Limited)"])
    P7_2(["P7.2\nRefresh\nAccess Token"])
    P7_3(["P7.3\nLogout"])
    P7_4(["P7.4\nForgot Password\n(Send Reset Email)"])
    P7_5(["P7.5\nReset Password\n(Consume Token)"])

    E3 -->|"POST /auth/login\n{ email, password }"| P7_1
    P7_1 -->|"Fetch admin by email"| DS10
    P7_1 -->|"bcrypt.compare(password, hash)"| P7_1
    P7_1 -->|"Sign Access JWT (15min)\n+ Refresh JWT (7d)"| P7_1
    P7_1 -->|"Set HttpOnly cookie pair"| E3

    E3 -->|"POST /auth/refresh\n(sends refresh cookie)"| P7_2
    P7_2 -->|"Verify refresh JWT,\nread admin"| DS10
    P7_2 -->|"Issue new Access JWT cookie"| E3

    E3 -->|"POST /auth/logout"| P7_3
    P7_3 -->|"Clear auth cookies"| E3

    E3 -->|"POST /auth/forgot-password\n{ email }"| P7_4
    P7_4 -->|"Find admin by email"| DS10
    P7_4 -->|"Generate hashed 15-min reset token,\nstore in admin_users"| DS10
    P7_4 -->|"Send reset link email"| E4
    E4 -->|"Delivery status"| P7_4
    P7_4 -->|"Log email"| DS11
    P7_4 -->|"'If email exists, reset link sent'"| E3

    E3 -->|"POST /auth/reset-password\n{ token, newPassword }"| P7_5
    P7_5 -->|"Find admin by hashed token,\ncheck expiry"| DS10
    P7_5 -->|"Update password_hash,\nclear reset_token"| DS10
    P7_5 -->|"'Password updated'"| E3
```

---

## 4. Data Dictionary

### 4.1 Data Elements

| ID | Data Element | Data Type | Size / Range | Description | Used In |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DE-01** | `idempotency_key` | String (UUID v4) | 36 chars | Generated in browser when booking form loads. Prevents duplicate booking submissions on double-click/refresh. | Booking |
| **DE-02** | `order_id` | String | "00001 WFG" – "99999 WFG" | Globally sequential Order ID. Generated atomically from `counters` collection only on booking approval. Null until approved. | Booking |
| **DE-03** | `client_name` | String | 1–100 chars | Full name of the booking client. Required. | Booking |
| **DE-04** | `phone` | String | E.164 / BD: `01XXXXXXXXX` | Client phone number. Required. Validated as Bangladesh mobile or international format. | Booking |
| **DE-05** | `email` | String | RFC 5321 | Client email address. Required. Used for all automated emails. | Booking |
| **DE-06** | `event_date` | Date | Future date only | Date of the photography/videography event. Must be ≥ 1 day in the future. | Booking, Event |
| **DE-07** | `event_type` | Enum | Wedding, Reception, Engagement, Other | Type of event being booked. | Booking |
| **DE-08** | `venue` | String | 0–200 chars | Event venue location. Optional. | Booking |
| **DE-09** | `special_requests` | Text | 0–1000 chars | Additional notes from the client. Optional. | Booking |
| **DE-10** | `booking_status` | Enum | Pending, Approved, Rejected | Workflow status of the booking record. | Booking |
| **DE-11** | `payment_status` | Enum | Unpaid, Advance Paid, Fully Paid, Payment Rejected | Payment verification state. Updated by admin manually. | Booking |
| **DE-12** | `remaining_balance` | Decimal (BDT) | ≥ 0 | `packageSnapshot.appliedPrice` minus sum of all Verified `payments[].amount`. | Booking |
| **DE-13** | `payment.method` | String | bKash, Rocket, Nagad, Bank Transfer, custom | Payment channel used by client. | Booking.payments[] |
| **DE-14** | `payment.transaction_id` | String | 6–50 chars | Transaction reference from the client's payment app. Checked for uniqueness per method. | Booking.payments[] |
| **DE-15** | `payment.sender_number` | String | Phone / account format | Phone or account number used to send payment. | Booking.payments[] |
| **DE-16** | `payment.amount` | Decimal (BDT) | > 0 | Amount paid in this installment. | Booking.payments[] |
| **DE-17** | `payment.screenshot_key` | String | R2 object key | Private R2 storage key for payment screenshot image. Never sent to client browser. | Booking.payments[] |
| **DE-18** | `payment.status` | Enum | Pending, Verified, Rejected | Admin verification status of this payment installment. | Booking.payments[] |
| **DE-19** | `packageSnapshot` | Object | — | Snapshot of package data at booking time: `{ packageId, name, type, appliedPrice, season, advanceAmount }`. Immutable after creation. | Booking |
| **DE-20** | `private_link_token` | String | 32 chars (base64url) | Cryptographically random room access token: `crypto.randomBytes(24).toString('base64url')`. 192 bits of entropy. | Photo Room |
| **DE-21** | `watermark_text` | String | 1–100 chars | Text overlaid on every photo in the room. Required, non-empty. | Photo Room |
| **DE-22** | `selection_limit` | Integer | 1–9999 | Maximum number of photos the client may select in this room. | Photo Room |
| **DE-23** | `watermark_status` | Enum | pending, ready, failed | Processing state of the background watermark job for a single photo. | Photo |
| **DE-24** | `is_selected` | Boolean | true / false | Whether the client has selected this photo. Updated per-toggle (auto-save). | Photo |
| **DE-25** | `client_comment` | Text | 0–500 chars | Optional editing note left by client on a specific photo. | Photo |
| **DE-26** | `original_key` | String | R2 object key | Private R2 key for the full-resolution original photo. Never sent to client. | Photo |
| **DE-27** | `watermarked_key` | String | R2 object key | Public R2 key for the web-optimized, watermarked preview. Served to client. | Photo |
| **DE-28** | `event_status` | Enum | Pending, Confirmed, Shoot Done, Editing, Delivered | Production workflow status of an approved event. | Event |
| **DE-29** | `season_prices` | Object | `{ key: BDT Decimal }` | Map of season name → price. Example: `{ "Wedding Season": 50000, "off_season": 40000 }`. | Package |
| **DE-30** | `seasons` | Array | `[{ name, start_mmdd, end_mmdd }]` | Admin-configured season date ranges in `site_settings`. Used by `season.service.ts` to resolve season price from `event_date`. | Site Settings |
| **DE-31** | `advance_amount` | Decimal (BDT) | > 0 | Required advance payment amount for a package. Set per package by admin. | Package |
| **DE-32** | `is_locked` | Boolean | true / false | When true: all client mutations on the Photo Selection Room are blocked server-side (not just UI). | Photo Room |
| **DE-33** | `reset_token` | String | 64 hex chars | Hashed single-use password reset token stored in `admin_users`. Cleared on use or expiry. | Admin User |
| **DE-34** | `email_type` | Enum | booking_received, booking_confirmed, booking_rejected, admin_notification, room_link | Category of automated email, stored in email_logs for audit. | Email Log |

---

## 5. Data Flow Table

| ID | Flow Name | From | To | Data Elements | Trigger |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DF-01** | Booking Form Submission | E1 (Client) | P2.3 | `idempotency_key`, `client_name`, `phone`, `email`, `event_date`, `event_type`, `venue`, `special_requests`, `package_id`, `payment.method`, `payment.transaction_id`, `payment.sender_number`, `payment.amount`, `payment.screenshot` (optional) | Client clicks "Submit" on booking Step 2 |
| **DF-02** | Package + Payment Method Display | DS2, DS6 | P2.1 | `package.name`, `package.appliedPrice`, `package.advance_amount`, `method.account_number`, `method.account_name`, `method.instructions` | Client selects package and payment method |
| **DF-03** | Season Price Resolution | DS7 | P2.2 | `site_settings.seasons[]`, `event_date` → `appliedPrice`, `season` | Booking form loads or event_date changes |
| **DF-04** | Booking Acknowledgement | P2.4 | E1 (Client) | "Thank you" success message | Booking successfully saved |
| **DF-05** | Admin Booking Notification | P2.4 | E4 (Email Service) | `client_name`, `phone`, `email`, `package`, `event_date`, `payment.method`, `payment.transaction_id`, `payment.amount` | New booking saved (status: Pending) |
| **DF-06** | Pending Booking List | DS1 | P2.5 (Admin view) | All `Booking` fields including `payments[]`, `packageSnapshot` | Admin opens Bookings → Pending |
| **DF-07** | Payment Screenshot | DS14 | P2.5 (Admin view) | Signed URL for `payment.screenshot_key` | Admin views a pending booking |
| **DF-08** | Payment Status Update | E3 (Admin) | DS1 | `payment.status` (Verified / Rejected), `payment.verified_at` | Admin clicks "Mark as Verified" or "Reject Payment" |
| **DF-09** | Order ID Generation | DS13 | P2.6 | Atomic `$inc` → formatted `order_id` string | Admin clicks "Approve" |
| **DF-10** | Booking Approval Write | P2.6 | DS1 | `order_id`, `booking_status: Approved`, `payment_status: Advance Paid` | Booking approved |
| **DF-11** | Event Record Creation | P2.6 | DS5 | `booking_id`, `event_status: Pending` | Booking approved |
| **DF-12** | Confirmation Email + PDF | P2.8 | E4 | `order_id`, `client_name`, `package_name`, `event_date`, `venue`, `payment.method`, `payment.transaction_id`, `payment.amount`, `remaining_balance`, PDF receipt attachment | Booking approved |
| **DF-13** | Rejection Email | P2.7 | E4 | `client_name`, `email`, polite rejection body | Admin clicks "Reject" |
| **DF-14** | Email Log Write | P2.4 / P2.7 / P2.8 | DS11 | `booking_id`, `email_type`, `recipient`, `status`, `error` | After every email dispatch attempt |
| **DF-15** | Presigned Upload URLs | DS14 | P3.2 | `[{ photoId, uploadUrl, originalKey }]` | Admin requests upload batch |
| **DF-16** | Direct Photo Upload | E3 (browser) | DS14 | Binary image file (private prefix) | Browser uploads directly to R2 |
| **DF-17** | Watermark Job Enqueue | P3.3 | DS15 | `{ photoId, originalKey, watermarkText, roomId }` | Express receives "upload complete" notification |
| **DF-18** | Watermark Job Process | DS15 | P3.4 | Same job payload | BullMQ worker picks up job |
| **DF-19** | Watermarked Photo Upload | P3.4 | DS14 | Watermarked WebP binary (public prefix) | sharp watermark complete |
| **DF-20** | Watermark Status Update | P3.4 | DS4 | `photo.watermark_status: ready / failed`, `watermarked_key` | Watermark job completes or fails |
| **DF-21** | Watermark Progress Poll | DS4 | P3.5 | `{ total, ready, pending, failed }` count aggregation | Admin frontend polls every 2 seconds |
| **DF-22** | Room Access Authentication | E2 (Client) | P3.6 | Room `token` (URL param), `password` (optional body) | Client opens /room/{token} |
| **DF-23** | Room Session Cookie | P3.6 | E2 (Client) | HttpOnly `roomSession` cookie (1-hour expiry) | Successful password verification |
| **DF-24** | Photo Gallery Response | P3.7 | E2 (Client) | Array of `{ photoId, watermarkedUrl, is_selected, client_comment }`, `totalSelected`, `selection_limit` | Client requests gallery |
| **DF-25** | Photo Selection Toggle | E2 (Client) | P3.8 | `photoId`, `is_selected: true/false`, optional `client_comment` | Client clicks a photo |
| **DF-26** | Auto-Save Response | P3.8 | E2 (Client) | `{ selected: bool, totalSelected: n }` | Per-click toggle saved |
| **DF-27** | Final Submission | E2 (Client) | P3.9 | `roomToken` (implicit), `submittedAt` timestamp | Client clicks "Submit" |
| **DF-28** | Selection Download | P3.10 | E3 (Admin) | CSV: `[{ photoId, filename, is_selected, client_comment }]` | Admin downloads selection list |
| **DF-29** | CMS Edit Save | E3 (Admin) | P1.6 | Varies by content type (text, YouTube URLs, image uploads) | Admin clicks "Save" in CMS |
| **DF-30** | ISR Cache Revalidation | P1.6 | Next.js Route Handler | `{ path: '/portfolio', secret: '…' }` | CMS save triggers internal webhook |
| **DF-31** | Contact Form Submission | E1 (Visitor) | P1.5 | `name`, `email`, `message` | Visitor clicks "Send Message" |
| **DF-32** | Contact Message Storage | P1.5 | DS12 | `name`, `email`, `message`, `is_read: false` | Contact form submitted |
| **DF-33** | Event Status Update | E3 (Admin) | P4.2 | `event_id`, `new_status`, `timestamp` | Admin updates status in calendar |
| **DF-34** | Additional Payment Record | E3 (Admin) | P4.3 | `payment.method`, `payment.transaction_id`, `payment.amount`, `payment.verified_at` | Admin records remaining balance payment |
| **DF-35** | Date Conflict Alert | P4.4 | E3 (Admin) | Count of events on same `event_date`, list of conflicting Order IDs | Triggered on booking approval |
| **DF-36** | Payment Report Data | DS1, DS5 | P5.1 | Aggregated totals by `payment_status`, date range | Admin opens Payments Report |
| **DF-37** | Report Export | P5.3 | E3 (Admin) | CSV or PDF file download | Admin clicks Export |
| **DF-38** | Admin Login | E3 (Admin) | P7.1 | `email`, `password` | Admin submits login form |
| **DF-39** | Auth Cookie Pair | P7.1 | E3 (Admin) | HttpOnly Access JWT (15 min) + Refresh JWT (7 days) cookies | Successful login |
| **DF-40** | Password Reset Email | P7.4 | E4 | Reset link with hashed token, 15-min expiry | Admin requests forgot password |

---

## 6. Process Table

| ID | Process Name | Level | Inputs | Outputs | Data Stores Read | Data Stores Written | Business Rules |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **P1** | Manage Public Website | 1 | Browse requests (E1), CMS edits (E3) | Public pages, ISR cache invalidation | DS2, DS7, DS8, DS9, DS12 | DS7, DS8, DS9, DS12 | Every public page fetches live data from MongoDB. ISR TTL = 60s safety net; on-demand revalidation on each CMS save. YouTube embeds use iframe only — no server storage. |
| **P1.1** | Serve Home Page (ISR) | 2 | GET / | Rendered Home page | DS7, DS8, DS9, DS2 | — | Displays slider videos, featured items, reviews, CTA buttons. |
| **P1.2** | Serve Portfolio (ISR) | 2 | GET /portfolio?tab=&filter= | Filtered gallery | DS8 | — | Filters by `category` and `package_tier`. |
| **P1.3** | Serve Packages (ISR) | 2 | GET /packages | Package cards | DS2, DS7 | — | Only `is_visible = true` packages shown. Season labels come from `site_settings.seasons`. |
| **P1.4** | Serve About & Contact (ISR) | 2 | GET /about, GET /contact | About/Contact pages | DS7 | — | Contact page shows Google Map embed from `site_settings.google_map_embed`. |
| **P1.5** | Handle Contact Form | 2 | Contact form data (E1) | "Message sent" confirmation, admin email | DS12, DS11 | DS12, DS11 | Saves message to inbox AND sends admin notification email. Rate-limited to prevent spam. |
| **P1.6** | Admin CMS Edit + ISR Invalidation | 2 | CMS edit payload (E3), media uploads | Updated content, ISR webhook call | DS2, DS7, DS8, DS9 | DS2, DS7, DS8, DS9, DS14 | After each save, calls POST /api/revalidate with shared secret + affected path(s). |
| **P2** | Process Booking & Payment | 1 | Booking form (E1), admin actions (E3) | Acknowledgement, emails, receipt | DS1, DS2, DS6, DS7 | DS1, DS5, DS11, DS14 | — |
| **P2.1** | Display Booking Form & Methods | 2 | Package selection, event_date | Form UI with payment step | DS2, DS6 | — | Only `is_enabled = true` payment methods shown. Package pre-filled if from /packages. |
| **P2.2** | Resolve Season Price | 2 | event_date, package_id | `appliedPrice`, `season` | DS2, DS7 | — | Matches `event_date` to `site_settings.seasons[]`. Falls back to `package.price` if no season matches. |
| **P2.3** | Validate & Store Booking | 2 | DF-01 booking form data | Saved Booking record | DS1, DS14 | DS1, DS14 | Zod validates all fields. Checks `idempotency_key` uniqueness. Uploads screenshot to private R2. Creates `packageSnapshot`. |
| **P2.4** | Send Booking Acknowledgement | 2 | Saved booking | Email to client + email to admin | DS11 | DS11 | Sends "booking_received" to client and "admin_notification" to admin. Email failures logged but do not block booking save. |
| **P2.5** | Verify Payment | 2 | Admin payment review (E3) | Updated payment status | DS1, DS14 | DS1 | Admin checks external bKash/bank records manually. Updates `payments[n].status`. Recalculates `remaining_balance`. |
| **P2.6** | Approve Booking / Generate Order ID | 2 | Admin approval (E3) | Order ID, event record | DS1, DS13, DS5 | DS1, DS13, DS5 | Atomic `findOneAndUpdate $inc` on counter. Formats as `00001 WFG`. Creates Event record (status: Pending). Triggers P2.8. |
| **P2.7** | Reject Booking | 2 | Admin rejection (E3) | Rejection email | DS1, DS11 | DS1, DS11 | Sets `booking_status: Rejected`. Optional admin note included in rejection email. |
| **P2.8** | Generate PDF Receipt & Send Email | 2 | Approved booking data | PDF file, confirmation email | DS1, DS11 | DS11 | pdfkit generates PDF. Attached to confirmation email. Email failure does not roll back approval. Admin sees "Retry Email" button if `email_logs.status = failed`. |
| **P3** | Manage Photo Selection Rooms | 1 | Admin room config (E3), client selections (E2) | Room link, gallery, selections | DS3, DS4, DS14, DS15 | DS3, DS4, DS14, DS15 | Flagship feature. All server-side enforcement of lock/expiry/limit. |
| **P3.1** | Create Room & Generate Token | 2 | Room config (E3) | Room document + token | — | DS3 | Token = `crypto.randomBytes(24).toString('base64url')`. Password stored as bcrypt hash. |
| **P3.2** | Upload Photos & Presign URLs | 2 | Upload request (E3) | Presigned upload URLs | DS14 | — | Returns batch of presigned PUT URLs. Browser uploads directly to R2 (private prefix). Max 5 MB per file. |
| **P3.3** | Enqueue Watermark Jobs | 2 | Upload complete notifications (E3) | Watermark job in queue | — | DS4, DS15 | Creates Photo records (status: `pending`). Enqueues BullMQ job per photo. |
| **P3.4** | Process Watermark (BullMQ Worker) | 2 | Job payload from DS15 | Watermarked photo in DS14, status update | DS4, DS14 | DS4, DS14 | Downloads original (signed URL), runs `sharp` watermark composite, uploads WebP to public prefix. Retries 3×. Sets status `ready` or `failed`. |
| **P3.5** | Poll Watermark Progress | 2 | Admin poll request | Progress counts | DS4 | — | Returns `{ total, ready, pending, failed }`. Admin cannot click "Done" until `pending=0` and `failed=0`. |
| **P3.6** | Authenticate Room Access | 2 | Room token + optional password (E2) | Session cookie or error | DS3 | — | Checks expiry_date. If password required: bcrypt compare. Issues scoped HttpOnly `roomSession` cookie (1h). |
| **P3.7** | Serve Photo Gallery | 2 | Authenticated room request (E2) | Watermarked gallery | DS3, DS4 | — | Only returns `watermark_status = ready` photos. Serves `watermarked_key` CDN URLs only. Never exposes `original_key`. |
| **P3.8** | Toggle Photo Selection (Auto-Save) | 2 | Photo click (E2) | Saved selection, counter | DS3, DS4 | DS4 | Server-side checks: `!is_locked`, `!expired`, `totalSelected < selection_limit` before each select. Deselect always allowed. Each toggle is a PATCH — no "Save Draft" button needed. |
| **P3.9** | Submit Final Selection | 2 | Submit click (E2) | Submission timestamp | DS3 | DS3 | Marks `submitted_at` on room. Admin notified (dashboard badge / email). |
| **P3.10** | Admin Review & Download Selections | 2 | Admin request (E3) | Selection list (CSV or display) | DS4 | — | Returns `{ photoId, filename, client_comment }` for all `is_selected = true` photos. |
| **P3.11** | Lock / Unlock Room | 2 | Admin toggle (E3) | Updated room | DS3 | DS3 | Sets `is_locked: true/false`. Enforced server-side on all client mutation endpoints. |
| **P4** | Manage Monthly Events | 1 | Admin actions (E3) | Calendar/list view, status updates, balance updates | DS1, DS5 | DS1, DS5 | — |
| **P4.1** | Display Monthly Calendar / List | 2 | Month selection (E3) | Filtered event list | DS1, DS5 | — | Aggregates from DS5 + DS1. Shows count per month. Dual calendar/list view. |
| **P4.2** | Update Event Workflow Status | 2 | Status change (E3) | Updated status_history | DS5 | DS5 | Appends `{ status, changed_at }` to `status_history[]`. Each change is timestamped. |
| **P4.3** | Track Payment Balance | 2 | Additional payment (E3) | Updated remaining_balance | DS1 | DS1 | Appends new installment to `payments[]`. Recalculates `remaining_balance`. Auto-sets `payment_status: Fully Paid` if balance = 0. |
| **P4.4** | Date Conflict Detection | 2 | Booking approval event_date | Conflict warning | DS5 | — | Non-blocking warning only. Admin can proceed. Shows count + Order IDs of conflicting events. |
| **P5** | Generate Payments Report | 1 | Admin report requests (E3) | Summary, filtered list, file export | DS1, DS5 | — | — |
| **P5.1** | Aggregate Payment Summary | 2 | Report open (E3) | Totals by status | DS1 | — | MongoDB aggregation pipeline on `payments[]` grouped by `payment_status`. |
| **P5.2** | Filter & Search Payment List | 2 | Filter params (E3) | Filtered payment list | DS1 | — | Filter by `payment_status`, `payment.method`, date range. Text search on `order_id`, `client_name`. |
| **P5.3** | Export CSV / PDF Report | 2 | Export request (E3) | File download | DS1 | — | CSV built inline. PDF built via pdfkit with payment table. Streamed as attachment. |
| **P6** | Manage System Settings | 1 | Admin settings changes (E3) | Updated settings | DS6, DS7, DS10 | DS6, DS7, DS10, DS14 | Centralized configuration for business contact info, branding, season ranges, and payment credentials. |
| **P6.1** | Update Site Settings & Branding | 2 | Settings form, logo file (E3) | Saved settings, logo uploaded | DS7, DS14 | DS7, DS14 | Updates contact info, social links, `seasons[]` date boundaries, and `smtp_config`. Uploads new logo to public R2 prefix. |
| **P6.2** | Configure Payment Methods | 2 | Payment method toggles & account details (E3) | Updated methods | DS6 | DS6 | Enables/disables methods (bKash, Rocket, Nagad, Bank, custom). Edits account numbers, instructions, and bank routing info. |
| **P6.3** | Update Admin Password | 2 | Current password, new password (E3) | Confirmation message | DS10 | DS10 | Verifies existing password using bcrypt compare. Hashes new password (cost factor 12) and saves to `admin_users`. |
| **P7** | Manage Admin Authentication | 1 | Admin auth actions (E3) | JWT cookies, reset email | DS10, DS11 | DS10, DS11 | Multi-step authentication layer enforcing rate limits and secure cookie issuance. |
| **P7.1** | Login (Rate-Limited) | 2 | email, password (E3) | JWT cookie pair | DS10 | — | Rate limit: 5 attempts / 15 min / IP. bcrypt compare. Issues Access JWT (15 min) + Refresh JWT (7 days) in HttpOnly cookies. |
| **P7.2** | Refresh Access Token | 2 | Refresh token cookie (E3) | New Access JWT cookie | DS10 | — | Validates active refresh token, checks admin existence, and issues fresh 15-minute Access JWT cookie. |
| **P7.3** | Logout | 2 | Logout request (E3) | Cleared cookies | — | — | Invalidates and clears both Access and Refresh HttpOnly authentication cookies. |
| **P7.4** | Forgot Password | 2 | email (E3) | Reset email | DS10, DS11 | DS10, DS11 | Generates crypto random token, stores hash + 15-min expiry. Sends reset link. Always returns "if email exists, link sent" to prevent user enumeration. |
| **P7.5** | Reset Password | 2 | token, newPassword (E3) | Updated password | DS10 | DS10 | Finds admin by hashed token, verifies not expired. Updates `password_hash` (bcrypt). Clears `reset_token` and `reset_token_expires_at`. |

---

## 7. Data Store Table

| ID | Data Store | Technology | Capacity Est. | Key Indexes | Sensitive Data | Backup |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DS1** | Bookings | MongoDB Atlas | ~500 docs/year | `idempotency_key` (unique), `order_id` (unique sparse), `booking_status + created_at`, `event_date` | `payments[].screenshot_key`, `payments[].transaction_id`, `email`, `phone` | Atlas automated daily backup |
| **DS2** | Packages | MongoDB Atlas | < 50 docs | `is_visible + sort_order` | None | Atlas backup |
| **DS3** | Photo Rooms | MongoDB Atlas | ~50–200 docs | `private_link_token` (unique), `is_locked`, `expiry_date` | `password` (bcrypt hash) | Atlas backup |
| **DS4** | Photos | MongoDB Atlas | 500K+ docs | `room_id + watermark_status`, `room_id + is_selected`, `room_id + sort_order` | `original_key` (references private R2 file) | Atlas backup |
| **DS5** | Events | MongoDB Atlas | ~500 docs/year | `booking_id` (unique), `event_status`, `event_date` (via Booking join) | None | Atlas backup |
| **DS6** | Payment Methods | MongoDB Atlas | < 10 docs | `is_enabled + sort_order` | `account_number`, `bank_name` | Atlas backup |
| **DS7** | Site Settings | MongoDB Atlas | 1 singleton doc | `_id` | `smtp_config.api_key` (encrypted at rest) | Atlas backup |
| **DS8** | Portfolio Items | MongoDB Atlas | < 500 docs | `category + package_tier + sort_order`, `is_featured` | None | Atlas backup |
| **DS9** | Testimonials | MongoDB Atlas | < 100 docs | `is_visible + sort_order` | None | Atlas backup |
| **DS10** | Admin Users | MongoDB Atlas | 1 doc (v1) | `email` (unique) | `password_hash`, `reset_token` (hashed) | Atlas backup |
| **DS11** | Email Logs | MongoDB Atlas | ~2K docs/year | `booking_id`, `status`, `sent_at` | `recipient` (email address) | Atlas backup |
| **DS12** | Contact Messages | MongoDB Atlas | ~500 docs/year | `is_read + created_at` | `email` | Atlas backup |
| **DS13** | Counters | MongoDB Atlas | 1 doc | `_id: 'order_id'` | None | Atlas backup |
| **DS14** | Cloud Storage (R2) | Cloudflare R2 | ~1–5 TB | Prefix-based path routing | Private originals + payment screenshots (private bucket, signed-URL only) | R2 replication |
| **DS15** | Job Queue | Redis (BullMQ) | In-memory + persistence | Queue name, job ID | None | Redis AOF persistence |

---

## 8. Draw.io XML

The following XML can be imported directly into [draw.io](https://draw.io) (File → Import from → XML).

### 8.1 Context Diagram (Draw.io XML)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<mxGraphModel dx="1422" dy="762" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1654" pageHeight="1169" math="0" shadow="0">
  <root>
    <mxCell id="0"/>
    <mxCell id="1" parent="0"/>

    <!-- Central System Process -->
    <mxCell id="10" value="0&#xa;Wedding Filmography&#xa;Web Platform" style="ellipse;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=13;fontStyle=1;verticalAlign=middle;" vertex="1" parent="1">
      <mxGeometry x="577" y="434" width="260" height="120" as="geometry"/>
    </mxCell>

    <!-- External Entities -->
    <mxCell id="11" value="E1&#xa;Visitor / Prospective Client" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="80" y="130" width="180" height="60" as="geometry"/>
    </mxCell>
    <mxCell id="12" value="E2&#xa;Booked Client" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="80" y="470" width="180" height="60" as="geometry"/>
    </mxCell>
    <mxCell id="13" value="E3&#xa;Admin (Business Owner)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="1130" y="300" width="180" height="60" as="geometry"/>
    </mxCell>
    <mxCell id="14" value="E4&#xa;Email Service&#xa;(Resend/SendGrid)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="577" y="740" width="180" height="60" as="geometry"/>
    </mxCell>
    <mxCell id="15" value="E5&#xa;Cloud Storage&#xa;(Cloudflare R2)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="900" y="740" width="180" height="60" as="geometry"/>
    </mxCell>
    <mxCell id="16" value="E6&#xa;YouTube" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="577" y="130" width="180" height="60" as="geometry"/>
    </mxCell>
    <mxCell id="17" value="E7&#xa;Mobile Payment Services&#xa;(bKash, Rocket, Nagad, Bank)" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="80" y="740" width="210" height="60" as="geometry"/>
    </mxCell>
    <mxCell id="18" value="E8&#xa;Redis / BullMQ" style="rounded=0;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontSize=11;fontStyle=1;" vertex="1" parent="1">
      <mxGeometry x="1130" y="740" width="180" height="60" as="geometry"/>
    </mxCell>

    <!-- Data Flows -->
    <mxCell id="20" value="Browse requests, booking form data, payment proof" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;exitX=1;exitY=0.5;exitDx=0;exitDy=0;" edge="1" source="11" target="10" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="21" value="Public pages, package info, acknowledgement" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;exitX=0;exitY=0.5;exitDx=0;exitDy=0;" edge="1" source="10" target="11" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="22" value="Photo selections, comments, submission" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="12" target="10" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="23" value="Watermarked gallery, counter, confirmation" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="10" target="12" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="24" value="CMS edits, approvals, verifications, settings" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="13" target="10" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="25" value="Dashboard, booking list, reports, receipts" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="10" target="13" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="26" value="Formatted email payloads" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="10" target="14" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="27" value="Delivery status" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="14" target="10" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="28" value="Photo uploads, watermarked uploads, screenshots" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="10" target="15" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="29" value="Signed URLs, watermarked image data" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="15" target="10" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="30" value="Video iframe embed" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;dashed=1;" edge="1" source="16" target="10" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="31" value="Clients pay externally; enter TxID on form" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;dashed=1;" edge="1" source="17" target="11" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="32" value="Watermark job payload" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="10" target="18" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
    <mxCell id="33" value="Job completion / failure events" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="18" target="10" parent="1">
      <mxGeometry relative="1" as="geometry"/>
    </mxCell>
  </root>
</mxGraphModel>
```

### 8.2 Level 1 DFD (Draw.io XML)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<mxGraphModel dx="1800" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="2338" pageHeight="1654" math="0" shadow="0">
  <root>
    <mxCell id="0"/>
    <mxCell id="1" parent="0"/>

    <!-- External Entities (yellow rectangles) -->
    <mxCell id="E1" value="E1&#xa;Visitor / Client" style="rounded=0;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=10;fontStyle=1;whiteSpace=wrap;" vertex="1" parent="1"><mxGeometry x="40" y="400" width="140" height="50" as="geometry"/></mxCell>
    <mxCell id="E2" value="E2&#xa;Booked Client" style="rounded=0;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=10;fontStyle=1;whiteSpace=wrap;" vertex="1" parent="1"><mxGeometry x="40" y="700" width="140" height="50" as="geometry"/></mxCell>
    <mxCell id="E3" value="E3&#xa;Admin" style="rounded=0;fillColor=#fff2cc;strokeColor=#d6b656;fontSize=10;fontStyle=1;whiteSpace=wrap;" vertex="1" parent="1"><mxGeometry x="2140" y="550" width="140" height="50" as="geometry"/></mxCell>
    <mxCell id="E4" value="E4&#xa;Email Service" style="rounded=0;fillColor=#f8cecc;strokeColor=#b85450;fontSize=10;fontStyle=1;whiteSpace=wrap;" vertex="1" parent="1"><mxGeometry x="1050" y="1400" width="140" height="50" as="geometry"/></mxCell>
    <mxCell id="E6" value="E6&#xa;YouTube" style="rounded=0;fillColor=#f8cecc;strokeColor=#b85450;fontSize=10;fontStyle=1;whiteSpace=wrap;" vertex="1" parent="1"><mxGeometry x="40" y="80" width="140" height="50" as="geometry"/></mxCell>

    <!-- Process Bubbles (circles) -->
    <mxCell id="P1" value="P1&#xa;Manage Public&#xa;Website" style="ellipse;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=10;fontStyle=1;whiteSpace=wrap;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="380" y="80" width="160" height="80" as="geometry"/></mxCell>
    <mxCell id="P2" value="P2&#xa;Process Booking&#xa;&amp; Payment" style="ellipse;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=10;fontStyle=1;whiteSpace=wrap;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="700" y="380" width="160" height="80" as="geometry"/></mxCell>
    <mxCell id="P3" value="P3&#xa;Manage Photo&#xa;Selection Rooms" style="ellipse;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=10;fontStyle=1;whiteSpace=wrap;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="700" y="680" width="160" height="80" as="geometry"/></mxCell>
    <mxCell id="P4" value="P4&#xa;Manage Monthly&#xa;Events" style="ellipse;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=10;fontStyle=1;whiteSpace=wrap;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="1200" y="380" width="160" height="80" as="geometry"/></mxCell>
    <mxCell id="P5" value="P5&#xa;Generate&#xa;Payments Report" style="ellipse;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=10;fontStyle=1;whiteSpace=wrap;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="1200" y="680" width="160" height="80" as="geometry"/></mxCell>
    <mxCell id="P6" value="P6&#xa;Manage System&#xa;Settings" style="ellipse;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=10;fontStyle=1;whiteSpace=wrap;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="1700" y="380" width="160" height="80" as="geometry"/></mxCell>
    <mxCell id="P7" value="P7&#xa;Admin Auth" style="ellipse;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=10;fontStyle=1;whiteSpace=wrap;verticalAlign=middle;" vertex="1" parent="1"><mxGeometry x="1700" y="680" width="160" height="80" as="geometry"/></mxCell>

    <!-- Data Stores (open rectangles) -->
    <mxCell id="DS1" value="DS1  Bookings" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="390" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS2" value="DS2  Packages" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="380" y="300" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS3" value="DS3  Photo Rooms" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="690" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS4" value="DS4  Photos" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="750" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS5" value="DS5  Events" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="1430" y="390" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS6" value="DS6  Payment Methods" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="510" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS7" value="DS7  Site Settings" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="380" y="230" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS8" value="DS8  Portfolio Items" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="380" y="180" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS9" value="DS9  Testimonials" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="380" y="130" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS11" value="DS11  Email Logs" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="570" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS12" value="DS12  Contact Messages" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="380" y="350" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS13" value="DS13  Counters" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="450" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS14" value="DS14  Cloud Storage R2" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="850" width="180" height="40" as="geometry"/></mxCell>
    <mxCell id="DS15" value="DS15  Job Queue Redis" style="shape=mxgraph.dfd.dataStore;whiteSpace=wrap;html=1;fontSize=10;" vertex="1" parent="1"><mxGeometry x="940" y="800" width="180" height="40" as="geometry"/></mxCell>

    <!-- Connectors / Data Flows -->
    <mxCell id="c1" value="Page requests / Content" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E1" target="P1" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c2" value="Booking &amp; payment proof" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E1" target="P2" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c3" value="Acknowledgement" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P2" target="E1" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c4" value="Photo selections &amp; submit" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E2" target="P3" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c5" value="Gallery &amp; Counter" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P3" target="E2" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c6" value="CMS edits" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E3" target="P1" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c7" value="Approvals &amp; verifications" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E3" target="P2" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c8" value="Room creation &amp; upload" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E3" target="P3" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c9" value="Event updates" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E3" target="P4" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c10" value="Report requests" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E3" target="P5" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c11" value="Settings changes" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E3" target="P6" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c12" value="Credentials" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="E3" target="P7" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c13" value="Emails + Receipts" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P2" target="E4" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c14" value="Booking &amp; payments" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P2" target="DS1" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c15" value="Approved event" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P2" target="DS5" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c16" value="Atomic order_id" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P2" target="DS13" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c17" value="Rooms metadata" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P3" target="DS3" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c18" value="Photos &amp; selections" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P3" target="DS4" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c19" value="Queue watermark jobs" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P3" target="DS15" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c20" value="Media upload/stream" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P3" target="DS14" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c21" value="Calendar data" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P4" target="DS5" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c22" value="Balance updates" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P4" target="DS1" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c23" value="Payment aggregates" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P5" target="DS1" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c24" value="Settings store" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P6" target="DS7" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
    <mxCell id="c25" value="Auth lookup" style="edgeStyle=orthogonalEdgeStyle;html=1;fontSize=9;" edge="1" source="P7" target="DS10" parent="1"><mxGeometry relative="1" as="geometry"/></mxCell>
  </root>
</mxGraphModel>
```

---

## 9. Validation Report

### 9.1 DFD Completeness Checks

| Check | Status | Notes |
| :--- | :--- | :--- |
| All PRD external entities represented | ✅ Pass | E1–E8 all present in Context Diagram |
| All PRD processes represented | ✅ Pass | P1–P7 at Level 1; 32 sub-processes at Level 2 |
| All 16 MongoDB collections represented | ✅ Pass | DS1–DS15 (DS14 covers all R2 paths) |
| All PRD data models have corresponding data stores | ✅ Pass | DS1–DS15 map to all 16 PRD §13 models |
| Every external entity has at least one inbound and one outbound flow | ✅ Pass | Verified in Context Diagram and DF Table |
| All data flows have named entries in Data Flow Table | ✅ Pass | DF-01 through DF-40 documented |
| All Level 2 processes trace back to a Level 1 parent | ✅ Pass | P1.1–P1.6, P2.1–P2.8, P3.1–P3.11, P4.1–P4.4, P5.1–P5.3, P7.1–P7.5 |
| No black holes (process with inputs but no outputs) | ✅ Pass | Verified — every process has at least one outgoing flow |
| No miracles (process with outputs but no inputs) | ✅ Pass | Verified — every process has at least one incoming flow |
| Sensitive data flows identified and protected | ✅ Pass | `original_key`, `payment.screenshot_key`, `password_hash`, `reset_token`, `smtp_config.api_key` all annotated |

### 9.2 Architecture Consistency Checks

| Architecture Decision | DFD Representation | Status |
| :--- | :--- | :--- |
| HttpOnly Cookie JWT for admin auth | P7.1 issues cookie; P7.2 refreshes via cookie | ✅ Consistent |
| Room token = `crypto.randomBytes(24)` | DE-20, P3.1 | ✅ Consistent |
| Direct-to-R2 presigned upload (browser bypasses Express) | P3.2 → E3 → DS14 (browser → R2 direct) | ✅ Consistent |
| BullMQ watermark job queue | P3.3 → DS15 → P3.4 flow | ✅ Consistent |
| Atomic `$inc` Order ID counter | P2.6 → DS13 → P2.6 (read-write) | ✅ Consistent |
| Package snapshot on booking | DE-19, P2.3 creates `packageSnapshot` | ✅ Consistent |
| Season price resolution via `site_settings.seasons[]` | P2.2 reads DS7.seasons, outputs `appliedPrice` | ✅ Consistent |
| Idempotency key prevents duplicate bookings | DE-01, P2.3 checks DS1 for existing key | ✅ Consistent |
| On-demand ISR cache invalidation | P1.6 → `revalidatePath` webhook → P1.1/P1.2 | ✅ Consistent |
| Email failure does not block approval | P2.8 logs to DS11; booking approved regardless | ✅ Consistent |
| Auto-save per photo toggle (no draft button needed) | P3.8 is PATCH per click; DF-25/DF-26 | ✅ Consistent |
| `original_key` never sent to client browser | P3.7 serves only `watermarked_key` CDN URLs | ✅ Consistent |
| Server-side lock/expiry enforcement on every mutation | P3.8, P3.9 check DS3 on every call | ✅ Consistent |
| Contact messages stored in DB AND email to admin | P1.5 writes DS12 AND triggers email | ✅ Consistent |
| `payments[]` array supports installments | DS1 structure, P4.3 appends new installment | ✅ Consistent |

### 9.3 PRD Requirement Coverage

| PRD Section | Requirement | Covered in DFD | Location |
| :--- | :--- | :--- | :--- |
| §6.1 Home Page | Video slider, reviews, CTAs, featured work | ✅ | P1.1, DS7, DS8, DS9 |
| §6.2 Portfolio | Photo/video tabs, package filter, lightbox | ✅ | P1.2, DS8, DS14 |
| §6.3 Packages | Cards, season prices, "Book This Package" | ✅ | P1.3, DS2, P2.1 |
| §6.4 Booking | Two-step form, payment methods, submission | ✅ | P2.1, P2.2, P2.3, DF-01–DF-05 |
| §6.6 Contact | Form, map, storage in admin inbox | ✅ | P1.5, DS12 |
| §7 Booking & Payment | Full approval flow, Order ID, receipt | ✅ | P2.3–P2.8, DS1, DS13 |
| §7.2 Payment Statuses | Unpaid → Advance Paid → Fully Paid → Rejected | ✅ | P2.5, P4.3, DS1 |
| §7.3 Remaining Balance | Recalculated on each verified installment | ✅ | P4.3, DE-12 |
| §7.4 Payment Receipt | PDF generated on approval, attached to email | ✅ | P2.8, E4 |
| §8 Photo Selection Room | Full room lifecycle | ✅ | P3.1–P3.11, DS3, DS4, DS14, DS15 |
| §10.1 Dashboard | Counts for bookings, events, selections | ✅ | Aggregates from DS1, DS5, DS3 |
| §10.6 Monthly Events | Calendar, status workflow, payment balance | ✅ | P4.1–P4.4, DS5, DS1 |
| §10.10 Payments Report | Summary, filters, CSV/PDF export | ✅ | P5.1–P5.3, DS1 |
| §12 Email Automation | 5 email trigger types + logging | ✅ | P2.4, P2.7, P2.8, P7.4, DS11 |
| §14 NFR Security | Private originals, signed URLs, bcrypt, rate limit | ✅ | DE-26/27, P3.6, P7.1, DS10 |
