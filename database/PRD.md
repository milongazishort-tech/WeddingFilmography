# Product Requirements Document (PRD)

## Wedding Filmography — Web Platform

| Field       | Detail                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------- |
| **Product** | Wedding Filmography Website & Admin Platform                                                                        |
| **Version** | 2.0                                                                                                                 |
| **Date**    | 27 November 2026                                                                                                    |
| **Status**  | Draft                                                                                                               |
| **Source**  | [idea.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/idea.md)                             |

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Goals](#2-goals)
3. [User Roles](#3-user-roles)
4. [User Flow](#4-user-flow)
5. [Admin Flow](#5-admin-flow)
6. [Page-by-Page Requirements](#6-page-by-page-requirements)
7. [Booking and Payment Flow](#7-booking-and-payment-flow)
8. [Photo Selection Room](#8-photo-selection-room)
9. [User Stories](#9-user-stories)
10. [Admin Panel Requirements](#10-admin-panel-requirements)
11. [Admin Stories](#11-admin-stories)
12. [Email Automation](#12-email-automation)
13. [Data Models](#13-data-models)
14. [Non-Functional Requirements](#14-non-functional-requirements)
15. [Tech Stack](#15-tech-stack)
16. [Development Phases](#16-development-phases)
17. [Out-of-Scope Items (v1.0)](#17-out-of-scope-items-v10)
18. [Acceptance Criteria Summary](#18-acceptance-criteria-summary)
19. [Assumptions and Open Questions](#19-assumptions-and-open-questions)

---

## 1. Project Overview

Wedding Filmography is a full-stack web platform for a wedding photography and cinematography business. It serves two audiences:

- **Clients** who discover the brand, browse the portfolio, choose a package, pay an advance and book an event online.
- **The internal team** who manages every aspect of the business — content, bookings, payments, events and photo delivery — through a single admin panel, with no coding required.

### 1.1 Problem Statement

Wedding photography businesses in the local market rely on Facebook pages and manual WhatsApp coordination. There is no unified system to showcase work, accept bookings, collect advance payments, track events, or let clients select their edited photos. This leads to lost leads, miscommunication, payment disputes and an unprofessional client experience.

### 1.2 Vision

Deliver a clean, mobile-first website that:

1. **Attracts** — showcases the portfolio with filterable photos and embedded YouTube films.
2. **Converts** — presents transparent packages, season-wise pricing, and a smooth booking-with-payment flow.
3. **Operates** — gives the team a code-free admin panel to manage content, verify payments, approve bookings, track events and generate receipts.
4. **Differentiates** — the watermarked, link-based Photo Selection Room is the standout feature that competitors lack.

### 1.3 Success Metrics

| Metric                              | Target (first 6 months) |
| ------------------------------------ | ----------------------- |
| Online bookings per month            | ≥ 15                    |
| Average booking-to-confirmation time | < 24 hours              |
| Client photo-selection adoption      | 90 % of delivered events|
| Payment verification turnaround      | < 12 hours              |
| Mobile Lighthouse performance score  | ≥ 90                    |
| Portfolio page bounce rate           | < 40 %                  |

---

## 2. Goals

| # | Goal                                                                                       |
| - | ------------------------------------------------------------------------------------------ |
| 1 | Build a professional, responsive website that showcases photography and cinematography work.|
| 2 | Let clients browse packages, book an event and pay an advance — all in one flow.            |
| 3 | Give the admin full control over every page, every photo, every video and every price.       |
| 4 | Automate booking confirmations, Order ID generation, payment receipts and email notifications.|
| 5 | Provide a secure Photo Selection Room where clients pick their favourite photos from watermarked previews. |
| 6 | Track all events month by month with status updates and payment balances.                    |

---

## 3. User Roles

### 3.1 Public Users

| Role                   | Description                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Visitor**            | Anyone who lands on the website. They can browse all public pages (Home, Portfolio, Packages, About, Contact) without logging in.                   |
| **Prospective Client** | A visitor who decides to book. They fill in the booking form, pay an advance and submit the request. No account or login required.                  |
| **Booked Client**      | A client whose booking has been approved. They receive a confirmation email with their Order ID and, later, a private Photo Selection Room link.    |

### 3.2 Admin Users

| Role                      | Description                                                                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Business Owner / Admin** | The primary operator. Full access to every admin feature: content, bookings, payments, events, photo selection rooms and settings.       |
| **Team Member** *(v2)*     | Staff with limited permissions (for example, can upload photos but cannot change packages or pricing). Planned for a future release.     |

---

## 4. User Flow

This is the complete journey a client follows, from first visit to photo selection.

### 4.1 Step-by-Step Flow

1. **Visit the Home Page** — the client sees a full-screen video slider, featured work, package highlights, reviews, and clear "Book Now" and "View Packages" buttons.
2. **Browse the Portfolio** — the client clicks Portfolio and chooses Photography or Cinematography. They can filter by package (Silver, Gold, Platinum) to see real examples of each tier.
3. **View Packages** — the client clicks Packages and compares pricing, inclusions, edited photo counts, video lengths and team sizes. Season-wise pricing is shown clearly.
4. **Click "Book This Package"** — the client clicks the booking button on their chosen package. The Booking page opens with that package already selected.
5. **Fill the Booking Form** — the client enters their name, phone, email, event date, event type, venue and any special requests.
6. **Pay the Advance** — the client selects a payment method (bKash, Rocket, Nagad, Bank Transfer, or any method the admin has enabled). The system shows the company's account details and the advance amount. The client makes the payment externally, then enters the Transaction ID, sender number and amount paid, and optionally uploads a screenshot.
7. **Submit the Booking** — the client submits the form and sees a confirmation message: "Thank you, your booking request has been received. We will verify your payment and confirm shortly."
8. **Receive Confirmation** — after the admin verifies the payment and approves the booking, the client receives an email with their Order ID (00001 WFG, 00002 WFG, etc.), booking details and a payment receipt.
9. **Photo Selection** — after the event and photo shoot, the admin creates a Photo Selection Room and sends the client a private link. The client opens the link, browses watermarked photos, selects their favourites (with a live counter), and submits.

### 4.2 User Flow Diagram

```mermaid
flowchart TD
    A["Visit Home Page"] --> B["Browse Portfolio"]
    A --> C["View Packages"]
    B --> C
    C --> D["Click 'Book This Package'"]
    D --> E["Fill Booking Form"]
    E --> F["Select Payment Method"]
    F --> G["See company account details and advance amount"]
    G --> H["Enter Transaction ID, sender number, amount"]
    H --> I["Upload payment screenshot (optional)"]
    I --> J["Submit Booking"]
    J --> K["See 'Thank you' message"]
    K --> L["Admin verifies payment"]
    L --> M{Approved?}
    M -->|Yes| N["Receive confirmation email with Order ID and receipt"]
    M -->|No| O["Receive polite rejection email"]
    N --> P["Event day — shoot happens"]
    P --> Q["Receive Photo Selection Room link"]
    Q --> R["Open link and browse watermarked photos"]
    R --> S["Select favourites with live counter"]
    S --> T["Submit final selection"]
```

---

## 5. Admin Flow

This is the complete journey the admin follows to manage the website and business.

### 5.1 Step-by-Step Flow

1. **Log in** — the admin opens the admin panel URL and logs in with their credentials.
2. **Dashboard** — the admin sees a summary: total bookings this month, pending bookings, upcoming events, recent photo selection submissions and total revenue.
3. **Manage Home Page content** — edit slider videos (paste YouTube links), intro text, featured photos, CTA buttons and reviews.
4. **Manage Portfolio** — upload, delete and reorder photos; paste YouTube links for videos; assign items to package tiers.
5. **Manage Packages** — add, edit, delete or hide packages; update prices, season rates and inclusions.
6. **Manage About Page** — edit the company story, team member profiles, achievements and "why choose us" section.
7. **Review Pending Bookings** — open the bookings list, see all pending bookings with client details and payment information.
8. **Verify Payment** — check the Transaction ID, sender number, amount and screenshot against actual payment records. Update payment status.
9. **Approve or Reject** — click Approve to generate the Order ID, send the confirmation email with payment receipt and add the event to the calendar. Or click Reject to send a polite rejection email.
10. **Manage Monthly Events** — view events in calendar or list view by month. Update each event's status (Pending → Confirmed → Shoot Done → Editing → Delivered). Track payment balance (advance paid vs remaining).
11. **Create a Photo Selection Room** — enter room name and watermark text, write a package-wise description, set the selection limit, optionally set a password and expiry date, upload all photos (watermark is applied automatically), click Done, copy the private link and send it to the client.
12. **Review Client Selections** — view or download the client's selected photos. Lock the room after the client submits.
13. **Manage Settings** — update contact details, social links, logo, email settings, payment method settings and admin password.

### 5.2 Admin Flow Diagram

```mermaid
flowchart TD
    A["Admin logs in"] --> B["Dashboard overview"]
    B --> C["Manage Content"]
    B --> D["Review Pending Bookings"]
    B --> E["Manage Monthly Events"]
    B --> F["Photo Selection Rooms"]
    B --> G["Settings"]

    C --> C1["Edit Home Page"]
    C --> C2["Edit Portfolio"]
    C --> C3["Edit Packages"]
    C --> C4["Edit About Page"]
    C --> C5["Manage Reviews"]

    D --> D1["View booking details and payment info"]
    D1 --> D2["Verify payment"]
    D2 --> D3{Decision}
    D3 -->|Approve| D4["Generate Order ID"]
    D4 --> D5["Send confirmation email with receipt"]
    D5 --> D6["Event added to calendar"]
    D3 -->|Reject| D7["Send rejection email"]

    E --> E1["Select month"]
    E1 --> E2["View events in calendar or list"]
    E2 --> E3["Update event status"]
    E3 --> E4["Track payment balance"]

    F --> F1["Create New Room"]
    F1 --> F2["Upload photos with watermark"]
    F2 --> F3["Generate private link"]
    F3 --> F4["Send link to client"]
    F4 --> F5["Review client selection"]
    F5 --> F6["Lock room"]

    G --> G1["Contact and social links"]
    G --> G2["Payment method settings"]
    G --> G3["Email settings"]
    G --> G4["Admin credentials"]
```

---

## 6. Page-by-Page Requirements

### 6.1 Home Page

| Element                | Detail                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------- |
| Video slider           | Full-screen slider at the top. Videos added by pasting YouTube links. Admin-configurable.|
| Company intro          | A short paragraph about Wedding Filmography. Editable by admin.                         |
| Featured work          | A grid of featured photos and films. Admin chooses which items to feature.              |
| Package highlights     | Cards showing top packages with pricing teasers. Links to the Packages page.            |
| Client reviews         | A carousel of testimonials with client name, photo, quote and rating.                   |
| Call-to-action buttons | "Book Now" and "View Packages" buttons, prominently placed. Labels editable by admin.   |
| Footer                 | Contact details, social media links and a floating WhatsApp button.                     |

### 6.2 Portfolio Page

| Element           | Detail                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------- |
| Main tabs         | Two tabs: **Photography** and **Cinematography**.                                       |
| Package filter    | Within each tab, filter by package tier (Silver, Gold, Platinum, etc.) so visitors see real work from each tier. |
| Photo gallery     | Responsive grid with lightbox view. Photos uploaded by admin.                           |
| Video display     | Videos embedded from YouTube links pasted by admin. Play inline on the page.            |
| Content control   | Admin can upload, delete, reorder and assign every item to a package from the admin panel.|

### 6.3 Packages Page

| Element            | Detail                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------- |
| Package cards      | One card per package. Types: Photography, Cinematography, Editing, Combined.            |
| Card content       | Price, inclusions, number of edited photos, video length, team size.                    |
| Season pricing     | Each card shows season-wise pricing (wedding season vs off-season) clearly.             |
| Booking button     | "Book This Package" button on every card. Navigates to the Booking page with that package pre-selected. |
| Admin control      | Admin can add, edit, delete, hide and reorder packages from the admin panel.             |

### 6.4 Booking Page (with Payment)

The booking page has two steps: a booking form and a payment step.

#### Step 1 — Booking Form

| Field            | Type                                            | Required |
| ---------------- | ----------------------------------------------- | -------- |
| Client name      | Text                                            | Yes      |
| Phone number     | Tel                                             | Yes      |
| Email            | Email                                           | Yes      |
| Package          | Dropdown (pre-filled if coming from Packages page) | Yes   |
| Event date       | Date picker                                     | Yes      |
| Event type       | Dropdown (Wedding, Reception, Engagement, etc.) | Yes      |
| Venue            | Text                                            | No       |
| Special requests | Textarea                                        | No       |

#### Step 2 — Payment

After filling the booking form, the client proceeds to the payment step.

| Element                     | Detail                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------- |
| Payment method selection    | Radio buttons or cards showing all enabled methods: bKash, Rocket, Nagad, Bank Transfer, and any other method the admin has added. |
| Company account details     | After the client selects a method, the system shows the company's account number, account name and any instructions for that method. The admin configures these details in the admin panel. |
| Advance amount              | The required advance amount is shown clearly. This amount is set per package by the admin. |
| Transaction ID              | Text input. The client enters the Transaction ID from their payment.                    |
| Sender number               | Text input. The phone number or account number used to send the payment.                |
| Amount paid                 | Number input. The amount the client actually sent.                                       |
| Payment screenshot          | File upload (optional). The client can upload a screenshot of the payment confirmation.  |

#### After Submission

- The client sees a confirmation message: **"Thank you, your booking request has been received. We will verify your payment and confirm shortly."**
- The booking appears in the admin panel as **Pending** with all payment details attached.
- The admin verifies the payment manually and then approves or rejects the booking.

### 6.5 About Page

| Element          | Detail                                              |
| ---------------- | --------------------------------------------------- |
| Company story    | "Our story" section. Editable by admin.              |
| Team members     | Profiles with photos, names and roles. Admin-managed.|
| Achievements     | Awards and milestones. Editable by admin.            |
| Why choose us    | Working style and unique selling points.             |

### 6.6 Contact Page

| Element        | Detail                                                      |
| -------------- | ----------------------------------------------------------- |
| Contact form   | Name, email and message fields. Submissions go to admin.     |
| Phone and email| Displayed on the page. Editable from admin settings.         |
| Address        | Physical address. Editable from admin settings.              |
| Map            | Embedded Google Map showing the business location.           |
| Social links   | Facebook, Instagram, YouTube, TikTok, WhatsApp.              |

---

## 7. Booking and Payment Flow

### 7.1 Complete Flow

```mermaid
sequenceDiagram
    participant Client
    participant Website
    participant Admin
    participant System

    Client->>Website: Fill booking form (name, phone, email, package, date, venue)
    Website->>Client: Show payment step with enabled methods
    Client->>Client: Pay advance externally (bKash, Rocket, Nagad, bank)
    Client->>Website: Enter Transaction ID, sender number, amount, upload screenshot
    Client->>Website: Submit booking
    Website->>System: Save booking as Pending with payment details
    System-->>Admin: Notify — new pending booking
    Admin->>System: Review booking and payment details
    Admin->>System: Verify payment against actual records
    Admin->>System: Update payment status to Advance Paid
    Admin->>System: Click Approve
    System->>System: Generate Order ID (00001 WFG, 00002 WFG, ...)
    System->>System: Generate payment receipt
    System-->>Client: Send confirmation email with Order ID and receipt
    System->>System: Add event to monthly calendar
```

### 7.2 Payment Statuses

Each booking carries a payment status that the admin updates manually.

| Status              | Meaning                                                                |
| ------------------- | ---------------------------------------------------------------------- |
| **Unpaid**          | No payment received yet. Default status when a booking arrives without valid payment details. |
| **Advance Paid**    | The advance amount has been verified. The booking can be approved.       |
| **Fully Paid**      | The full package price has been paid (advance + remaining balance).      |
| **Payment Rejected**| The payment could not be verified. The admin may reject the booking.     |

### 7.3 Remaining Balance

- Each booking stores: **package price**, **advance amount paid** and **remaining balance** (package price minus advance).
- The remaining balance is visible to the admin in the booking detail view and in the monthly event list.
- When additional payments are made later, the admin manually updates the amount paid and the status changes to Fully Paid when the balance reaches zero.

### 7.4 Payment Receipt

- When the admin approves a booking, the system generates a **payment receipt** containing:
  - Order ID
  - Client name and contact
  - Package name and price
  - Advance amount paid
  - Payment method and Transaction ID
  - Remaining balance
  - Date of payment
- The receipt is included in the confirmation email and can also be downloaded from the admin panel.

---

## 8. Photo Selection Room

> [!IMPORTANT]
> This is the most important feature and the key differentiator. It must be polished, intuitive and secure.

### 8.1 How It Works

1. Admin clicks **Create New Room** and enters a room name (for example, "Rahim & Nusrat – 15 Dec 2026").
2. Admin enters **watermark text** (for example, "Wedding Filmography"). This text is automatically placed over every photo to protect the images.
3. Admin writes a **description** for the client (for example, "Please select your 100 best photos for special editing"). The description changes based on the client's package.
4. Admin sets the **selection limit** (for example, 100 or 200).
5. *(Optional)* Admin sets a **password** and **expiry date** for the room link.
6. Admin **uploads all event photos** (bulk drag-and-drop supported).
7. The system **applies the watermark** automatically to every photo.
8. Admin clicks **Done**. A **private link** is generated.
9. Admin **copies the link** and sends it to the client (via WhatsApp or email).
10. The client opens the link, browses all watermarked photos and **selects their favourites**.
11. A **live counter** shows "X of N selected" (for example, "75 of 100 selected").
12. The client can add a **short comment** on any photo (for example, "remove the background person").
13. The client clicks **Submit**. The admin is notified.
14. The admin **views or downloads** the list of selected photos.
15. The admin can **lock the room** after submission to prevent further changes.

### 8.2 Selection Room Rules

| Rule                 | Detail                                                                     |
| -------------------- | -------------------------------------------------------------------------- |
| Watermarking         | Admin-defined text overlaid on every photo automatically.                   |
| Selection limit      | Configurable per room (100, 200, etc.). Client cannot exceed the limit.     |
| Live counter         | Client sees "X of N selected" updated in real time.                         |
| **Auto-save drafts** | **Every photo selection toggle and comment is saved server-side immediately (via `PATCH /rooms/:token/photos/:id/select`). The client can close the browser and return later — progress is preserved automatically before the final Submit.** |
| Download protection  | Right-click disabled. Images are served with watermark only. Original files are stored in a private cloud bucket and never served to the client browser. |
| Access control       | Optional password and expiry date for each room link. Token uses `crypto.randomBytes(24)` for unguessable URLs. |
| Room locking         | Admin can lock the room after the client submits to prevent changes. Lock is enforced server-side — not just in the UI. |
| Photo comments       | Client can add a short note on any photo (max 500 characters).              |

### 8.3 Photo Selection Flow Diagram

```mermaid
sequenceDiagram
    participant Admin
    participant System
    participant Client

    Admin->>System: Create Room (name, watermark, description, limit)
    Admin->>System: Upload all event photos
    System->>System: Apply watermark to every photo
    Admin->>System: Set password and expiry (optional)
    Admin->>System: Click Done
    System-->>Admin: Generate private link
    Admin->>Client: Send link (WhatsApp or email)
    Client->>System: Open link (enter password if required)
    Client->>System: Browse watermarked photos
    Client->>System: Select favourites (live counter: X of N)
    Client->>System: Add comments on photos (optional)
    Client->>System: Submit final selection
    System-->>Admin: Notify — selection submitted
    Admin->>System: View or download selected photos
    Admin->>System: Lock room (optional)
```

---

## 9. User Stories

### 9.1 Home Page

**US-01: See the company's best work immediately**
> As a **visitor**, I want to see a full-screen video slider and featured photos on the home page, so that I can quickly judge the quality of the work.

Acceptance Criteria:
- [ ] The home page loads with a video slider at the top, playing YouTube-embedded videos.
- [ ] Featured photos and films are displayed below the slider.
- [ ] A "Book Now" button and a "View Packages" button are visible without scrolling on desktop.
- [ ] Client reviews are displayed in a carousel.
- [ ] The page is fully responsive on mobile, tablet and desktop.

**US-02: Contact the company easily**
> As a **visitor**, I want to see contact details and a WhatsApp button on every page, so that I can reach the company without searching.

Acceptance Criteria:
- [ ] The footer shows phone number, email and social media links on every page.
- [ ] A floating WhatsApp button is visible on every page.
- [ ] Clicking the WhatsApp button opens WhatsApp with the company's number.

---

### 9.2 Portfolio

**US-03: Browse photography and cinematography work**
> As a **visitor**, I want to browse the portfolio filtered by Photography or Cinematography, so that I can see the type of work I am interested in.

Acceptance Criteria:
- [ ] The Portfolio page has two tabs: Photography and Cinematography.
- [ ] Clicking a tab shows only that type of work.
- [ ] Photos open in a lightbox when clicked.
- [ ] Videos play inline from YouTube embeds.

**US-04: See examples of a specific package**
> As a **visitor**, I want to filter portfolio items by package (Silver, Gold, Platinum), so that I can see what my chosen package looks like in real work.

Acceptance Criteria:
- [ ] Each tab has a filter for package tiers.
- [ ] Selecting a filter shows only items tagged with that package.
- [ ] The filter resets when switching tabs.

---

### 9.3 Packages

**US-05: Compare packages and pricing**
> As a **visitor**, I want to see all packages with their prices, inclusions and season-wise pricing, so that I can choose the best option for my budget.

Acceptance Criteria:
- [ ] Each package card shows: name, price, season pricing, inclusions, edited photo count, video length and team size.
- [ ] At least two seasons are shown (wedding season and off-season).
- [ ] All packages load on a single page.

**US-06: Book a specific package directly**
> As a **visitor**, I want to click "Book This Package" and go to the booking page with that package already selected, so that I do not have to select it again.

Acceptance Criteria:
- [ ] Clicking "Book This Package" navigates to the Booking page.
- [ ] The package dropdown on the Booking page is pre-filled with the selected package.

---

### 9.4 Booking and Payment

**US-07: Book an event online**
> As a **prospective client**, I want to fill a booking form with my details, pay an advance and submit the request, so that I can book a photographer without visiting in person.

Acceptance Criteria:
- [ ] The booking form collects: name, phone, email, package, event date, event type, venue and special requests.
- [ ] All required fields are validated before the form can proceed.
- [ ] After filling the form, the client sees a payment step.

**US-08: Pay the advance online**
> As a **prospective client**, I want to select a payment method, see the company's account details and the advance amount, and enter my payment information, so that I can confirm my booking with payment.

Acceptance Criteria:
- [ ] All admin-enabled payment methods are shown (bKash, Rocket, Nagad, Bank Transfer, etc.).
- [ ] After selecting a method, the company's account number and instructions are displayed.
- [ ] The advance amount for the selected package is shown clearly.
- [ ] The client can enter Transaction ID, sender number and amount paid.
- [ ] The client can optionally upload a payment screenshot.
- [ ] After submission, the client sees a message: "Thank you, your booking request has been received. We will verify your payment and confirm shortly."

**US-09: Receive booking confirmation**
> As a **booked client**, I want to receive a confirmation email with my Order ID and payment receipt after the admin approves, so that I have proof of my booking and payment.

Acceptance Criteria:
- [ ] The email contains: Order ID, client name, package, event date, venue, advance paid, remaining balance and payment method.
- [ ] The email includes a payment receipt (inline or as an attachment).
- [ ] The Order ID follows the format 00001 WFG, 00002 WFG, etc.

---

### 9.5 Photo Selection

**US-10: Select favourite photos from a private link**
> As a **booked client**, I want to open a private link, browse all my event photos and select my favourites, so that the team knows which photos to edit.

Acceptance Criteria:
- [ ] The link opens a gallery of watermarked photos.
- [ ] The client can click on a photo to select or deselect it.
- [ ] Every selection toggle is saved to the server immediately — the client can close the browser and return later without losing progress.
- [ ] A live counter shows "X of N selected" and updates in real time.
- [ ] The client cannot select more than the allowed limit.
- [ ] Right-click and download are disabled. Original photo URLs are never exposed in the browser.

**US-11: Add comments on photos**
> As a **booked client**, I want to add a short comment on any photo (for example, "remove the background person"), so that the editing team knows my preferences.

Acceptance Criteria:
- [ ] Each photo has an option to add a text comment.
- [ ] The comment is saved and visible to the admin.

**US-12: Submit final selection**
> As a **booked client**, I want to submit my final photo selection and know that it has been received, so that editing can begin.

Acceptance Criteria:
- [ ] A "Submit" button is visible when at least one photo is selected.
- [ ] After submission, the client sees a success message.
- [ ] The admin is notified of the submission.
- [ ] If the room is locked by the admin, the client can no longer change the selection.

---

### 9.6 About and Contact

**US-13: Learn about the team**
> As a **visitor**, I want to read about the company's story, team members and achievements, so that I feel confident about hiring them.

Acceptance Criteria:
- [ ] The About page shows a company story, team members with photos and achievements.
- [ ] The page is fully editable by the admin.

**US-14: Contact the company**
> As a **visitor**, I want to send a message through a contact form, so that I can ask a question without calling.

Acceptance Criteria:
- [ ] The Contact page has a form with name, email and message fields.
- [ ] After submission, the visitor sees a success message.
- [ ] The message is delivered to the admin panel or admin email.
- [ ] The page shows the phone number, email, address, map and social links.

---

## 10. Admin Panel Requirements

> [!NOTE]
> The admin panel is the control centre. Every piece of public-facing content is editable from here without any coding.

### 10.1 Dashboard

- Summary cards showing: total bookings this month, pending bookings, upcoming events (next 7 days), recent photo selection submissions, total revenue this month.
- Quick links to: Pending Bookings, Create Photo Selection Room, Monthly Events.

### 10.2 Home Page Management

1. Admin navigates to **Admin → Home Page**.
2. **Video slider:** paste, replace or reorder YouTube URLs.
3. **Text sections:** edit intro copy, section headings, featured section text.
4. **Photos:** upload or remove featured images.
5. **Buttons:** edit labels, links and toggle visibility of CTAs.
6. Click **Save** → changes go live.

### 10.3 Portfolio Management

1. Admin navigates to **Admin → Portfolio**.
2. Select tab: Photography or Cinematography.
3. **Upload** new photos (bulk upload supported) or **paste YouTube link** for videos.
4. **Assign** each item to a package tier (Silver, Gold, Platinum, etc.).
5. **Reorder** items via drag-and-drop.
6. **Delete** items individually or in bulk.

### 10.4 Package Management

1. Admin navigates to **Admin → Packages**.
2. **Add new package** → fill in: name, type (Photography, Cinematography, Editing, Combined), price, season prices, inclusions, team size, deliverables, advance amount.
3. **Edit** existing package details and pricing.
4. **Delete** or **archive** a package.
5. Toggle **visibility** (hide a package without deleting it).

### 10.5 Booking and Payment Management

1. Admin opens **Admin → Bookings**.
2. Bookings are listed in tabs: **Pending**, **Approved**, **Rejected**, **All**.
3. Each booking shows: client name, phone, email, package, event date, event type, venue, special requests, payment method, Transaction ID, sender number, amount paid, payment screenshot and payment status.
4. **Verify payment:** Admin checks the payment details against actual payment records. Updates payment status (Unpaid → Advance Paid, or → Payment Rejected).
5. **Approve:** Admin clicks Approve. The system generates the Order ID, creates a payment receipt, sends the confirmation email to the client and adds the event to the monthly calendar.
6. **Reject:** Admin clicks Reject. The system sends a polite rejection email to the client.
7. **View receipt:** Admin can view or download the payment receipt for any approved booking.

#### Booking and Payment Flow Diagram (Admin Side)

```mermaid
flowchart LR
    A["New booking arrives"] --> B["Pending list with payment details"]
    B --> C["Admin verifies payment"]
    C --> D{Payment valid?}
    D -->|Yes| E["Set status: Advance Paid"]
    E --> F["Click Approve"]
    F --> G["Order ID generated"]
    G --> H["Receipt generated"]
    H --> I["Confirmation email sent"]
    I --> J["Event added to calendar"]
    D -->|No| K["Set status: Payment Rejected"]
    K --> L["Click Reject"]
    L --> M["Rejection email sent"]
```

### 10.6 Monthly Event Management

1. Admin opens **Admin → Events**.
2. Selects month from a month picker or scrolls the calendar.
3. Sees all events for that month with count (for example, "December — 22 events").
4. Each event shows: Order ID, client name, phone, event date, venue, package, event status and **payment status with remaining balance**.
5. **Calendar view** and **list view** are both available.
6. Admin clicks an event to update its status through the workflow:
   **Pending → Confirmed → Shoot Done → Editing → Delivered**.
7. Each status change is timestamped.
8. **Date conflict warning:** if a new booking falls on an already-booked date, the admin sees a warning.
9. **Payment tracking:** the admin can see advance paid, remaining balance and payment status for every event. When additional payments are received, the admin updates the amount.

### 10.7 Photo Selection Room Management

1. Admin opens **Admin → Photo Selection → Create New Room**.
2. Enters room name (for example, "Rahim & Nusrat – 15 Dec 2026").
3. Enters watermark text (for example, "Wedding Filmography").
4. Writes client instruction (for example, "Please select your 100 best photos for special editing"). The instruction is based on the client's package.
5. Sets selection limit (for example, 100).
6. *(Optional)* Sets password and expiry date.
7. Uploads all event photos (bulk drag-and-drop).
8. System applies watermark automatically to every photo.
9. Clicks **Done** → private link generated.
10. Admin copies link and sends to client.
11. After client submits, admin views the selection list under the room, can download it, and optionally locks the room.

### 10.8 About Page and Reviews Management

**About Page:**
1. Admin navigates to **Admin → About**.
2. Edits: company story, team member profiles (name, photo, role), achievements and "why choose us" section.
3. Click **Save** → changes go live.

**Reviews / Testimonials:**
1. Admin opens **Admin → Reviews**.
2. **Add** a new testimonial: client name, photo, quote, rating.
3. **Reorder** testimonials for the home page carousel.
4. **Delete** or **hide** a testimonial.

### 10.9 Settings

| Setting                | Detail                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------- |
| **Contact details**    | Phone, email, physical address.                                                         |
| **Social links**       | Facebook, Instagram, YouTube, TikTok, WhatsApp number.                                  |
| **Logo and branding**  | Upload logo, set brand colours.                                                         |
| **Email settings**     | SMTP or email service configuration for automated emails.                                |
| **Payment settings**   | Enable or disable payment methods; edit account numbers, account names, bank details and payment instructions for each method. Add new payment methods. Set the advance amount per package. |
| **Admin credentials**  | Change admin password and email.                                                        |

### 10.10 Payments Report

A dedicated section for payment overview and tracking.

| Feature               | Detail                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------- |
| Payment summary       | Total collected this month, total pending, total remaining balances.                     |
| Payment list          | All payments with: Order ID, client name, method, Transaction ID, amount, status, date. |
| Filter and search     | Filter by payment status, method, date range. Search by Order ID or client name.         |
| Export                | Download payment data as CSV or PDF for record-keeping.                                  |

---

## 11. Admin Stories

### 11.1 Dashboard

**AS-01: See business overview at a glance**
> As an **admin**, I want to see a dashboard with this month's bookings, pending requests, upcoming events and revenue, so that I know the state of the business immediately after logging in.

Acceptance Criteria:
- [ ] Dashboard shows: total bookings this month, pending bookings, upcoming events (next 7 days), recent photo selection submissions, total revenue this month.
- [ ] Quick links navigate to Pending Bookings, Create Photo Selection Room and Monthly Events.

---

### 11.2 Home Page

**AS-02: Edit the home page content**
> As an **admin**, I want to change slider videos, intro text, featured photos, review carousel and CTA buttons from the admin panel, so that I can keep the home page fresh without a developer.

Acceptance Criteria:
- [ ] Admin can paste, replace and reorder YouTube URLs for the slider.
- [ ] Admin can edit all text sections.
- [ ] Admin can upload and remove featured images.
- [ ] Admin can change button labels and toggle their visibility.
- [ ] Changes go live after clicking Save.

---

### 11.3 Portfolio

**AS-03: Manage portfolio items**
> As an **admin**, I want to upload photos, paste YouTube links, assign items to packages and reorder them, so that the portfolio always shows our best and most recent work.

Acceptance Criteria:
- [ ] Admin can upload photos in bulk.
- [ ] Admin can paste YouTube links to add videos.
- [ ] Admin can assign each item to a package tier.
- [ ] Admin can reorder items with drag-and-drop.
- [ ] Admin can delete items individually or in bulk.

---

### 11.4 Packages

**AS-04: Manage packages and pricing**
> As an **admin**, I want to add, edit, hide and delete packages with season-wise pricing, so that I can keep our offerings and prices up to date.

Acceptance Criteria:
- [ ] Admin can create a new package with: name, type, price, season prices, inclusions, team size, deliverables and advance amount.
- [ ] Admin can edit any field of an existing package.
- [ ] Admin can hide a package (not visible on website but not deleted).
- [ ] Admin can delete or archive a package.

---

### 11.5 Bookings and Payments

**AS-05: Review and verify pending bookings**
> As an **admin**, I want to see all pending bookings with their payment details (method, Transaction ID, sender number, amount, screenshot), so that I can verify the payment before approving.

Acceptance Criteria:
- [ ] Pending bookings list shows all client and payment details.
- [ ] Admin can view the payment screenshot.
- [ ] Admin can update payment status to: Advance Paid or Payment Rejected.

**AS-06: Approve a booking**
> As an **admin**, I want to click Approve on a verified booking, so that the system generates an Order ID, sends a confirmation email with a payment receipt and adds the event to the calendar.

Acceptance Criteria:
- [ ] Clicking Approve generates a sequential Order ID (00001 WFG, 00002 WFG, ...).
- [ ] A payment receipt is generated with all booking and payment details.
- [ ] A confirmation email is sent to the client with the Order ID and receipt.
- [ ] The event is added to the monthly event calendar.

**AS-07: Reject a booking**
> As an **admin**, I want to click Reject on a booking, so that the client receives a polite rejection email.

Acceptance Criteria:
- [ ] Clicking Reject sends a polite rejection email to the client.
- [ ] The booking status changes to Rejected.
- [ ] Rejected bookings are moved to the Rejected tab.

**AS-08: Track payment balances**
> As an **admin**, I want to see the advance paid, remaining balance and payment status for every booking and event, so that I can track who still owes money.

Acceptance Criteria:
- [ ] Each booking and event shows: package price, advance paid, remaining balance and payment status.
- [ ] Admin can update the amount paid when additional payments are received.
- [ ] Payment status automatically changes to Fully Paid when the remaining balance reaches zero.

**AS-09: View payments report**
> As an **admin**, I want to see a payments report with totals, filters and export options, so that I can keep track of all income.

Acceptance Criteria:
- [ ] Report shows: total collected this month, total pending, total remaining balances.
- [ ] All payments are listed with Order ID, client name, method, Transaction ID, amount, status and date.
- [ ] Admin can filter by payment status, method and date range.
- [ ] Admin can search by Order ID or client name.
- [ ] Admin can export the report as CSV or PDF.

---

### 11.6 Monthly Events

**AS-10: Manage events by month**
> As an **admin**, I want to see all events for a selected month in a calendar or list view with status and payment details, so that I can plan the team's workload and track payments.

Acceptance Criteria:
- [ ] Admin can select a month and see all events with count (for example, "December — 22 events").
- [ ] Calendar view and list view are both available.
- [ ] Each event shows: Order ID, client name, phone, date, venue, package, status and payment balance.
- [ ] Admin can update event status: Pending → Confirmed → Shoot Done → Editing → Delivered.
- [ ] A warning is shown if a new booking falls on an already-booked date.
- [ ] Each status change is timestamped.

---

### 11.7 Photo Selection Room

**AS-11: Create a photo selection room**
> As an **admin**, I want to create a room, upload photos, set a watermark and description, and generate a private link, so that I can send it to the client for photo selection.

Acceptance Criteria:
- [ ] Admin can create a room with: name, watermark text, description, selection limit.
- [ ] Admin can optionally set a password and expiry date.
- [ ] Admin can upload photos in bulk (drag-and-drop).
- [ ] Watermark text is applied to every photo automatically.
- [ ] A private link is generated after clicking Done.
- [ ] Admin can copy the link to share with the client.

**AS-12: Review client photo selection**
> As an **admin**, I want to view the photos the client selected and download the list, so that I can begin editing the right photos.

Acceptance Criteria:
- [ ] Admin can see all selected photos with any comments the client added.
- [ ] Admin can download the selection list.
- [ ] Admin can lock the room to prevent further changes by the client.

---

### 11.8 About and Reviews

**AS-13: Edit the About page**
> As an **admin**, I want to edit the company story, team members and achievements from the admin panel, so that the About page stays current.

Acceptance Criteria:
- [ ] Admin can edit all text sections of the About page.
- [ ] Admin can add, edit and remove team members with their photos.
- [ ] Admin can add, edit and remove achievements.
- [ ] Changes go live after clicking Save.

**AS-14: Manage client testimonials**
> As an **admin**, I want to add, reorder and remove client testimonials, so that the best reviews appear on the home page.

Acceptance Criteria:
- [ ] Admin can add a testimonial with: client name, photo, quote and rating.
- [ ] Admin can reorder testimonials.
- [ ] Admin can delete or hide a testimonial.

---

### 11.9 Settings

**AS-15: Configure website settings**
> As an **admin**, I want to update contact details, social links, logo, email settings and admin credentials, so that the website information is always correct.

Acceptance Criteria:
- [ ] Admin can update phone, email, address, social links and WhatsApp number.
- [ ] Admin can upload a new logo.
- [ ] Admin can configure SMTP or email service settings.
- [ ] Admin can change their password.

**AS-16: Configure payment methods**
> As an **admin**, I want to enable or disable payment methods and edit account details for each method, so that clients always see the correct payment information.

Acceptance Criteria:
- [ ] Admin can enable or disable: bKash, Rocket, Nagad, Bank Transfer.
- [ ] Admin can add new payment methods with a custom name.
- [ ] For each method, admin can edit: account number, account name, instructions.
- [ ] For Bank Transfer, admin can also edit: bank name, branch, routing number.
- [ ] Only enabled methods are shown to clients on the Booking page.
- [ ] Admin can set the advance amount per package.

---

## 12. Email Automation

| Email                   | Trigger                                      | Contents                                                                                   |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| **Booking received**    | Client submits a booking                     | "Thank you, we have received your booking request. We will verify your payment and confirm shortly." |
| **Booking confirmed**   | Admin approves the booking                   | Order ID, booking details (name, package, date, venue), payment receipt (advance paid, remaining balance, Transaction ID, method). |
| **Booking rejected**    | Admin rejects the booking                    | Polite message explaining the booking could not be confirmed. No specific reason required.   |
| **Admin notification**  | A new booking is submitted                   | Email to admin with all booking and payment details for quick review.                        |
| **Photo selection ready** *(optional, v1.1)* | Admin creates a room and generates a link | Email to client with the private link and instructions.                                      |

> [!TIP]
> All email templates should be simple, clean and branded with the Wedding Filmography logo. The admin can configure the sender name and email address from Settings.

---

## 13. Data Models

### 13.1 Booking

| Field              | Type      | Notes                                                                 |
| ------------------ | --------- | --------------------------------------------------------------------- |
| id                 | ObjectId  | MongoDB primary key                                                   |
| idempotency_key    | String    | UUID generated client-side when the form opens; prevents duplicate submissions on double-click or page refresh. Unique index. |
| order_id           | String    | Generated on approval only: "00001 WFG". Null until approved. Unique sparse index. |
| client_name        | String    | Required                                                              |
| phone              | String    | Required. Validated as E.164 or BD mobile format.                     |
| email              | String    | Required. RFC email format.                                           |
| package_id         | ObjectId  | References Package                                                    |
| package_snapshot   | Object    | `{ packageId, name, type, appliedPrice, season, advanceAmount }` — snapshot of package at time of booking so price edits do not affect historical records. |
| event_date         | Date      | Required. Must be a future date.                                      |
| event_type         | String    | Wedding, Reception, Engagement, etc.                                  |
| venue              | String    | Optional                                                              |
| special_requests   | Text      | Optional                                                              |
| booking_status     | Enum      | `Pending`, `Approved`, `Rejected`                                     |
| payment_status     | Enum      | `Unpaid`, `Advance Paid`, `Fully Paid`, `Payment Rejected`            |
| remaining_balance  | Decimal   | Calculated: `package_snapshot.appliedPrice` − sum of all verified `payments[].amount` |
| **payments**       | **Array** | **Embedded array of payment installments (see sub-schema below). Replaces flat single-payment fields to support advance + remaining balance installments.** |
| created_at         | Timestamp | Auto                                                                  |
| updated_at         | Timestamp | Auto                                                                  |

**`payments[]` Sub-Schema (each installment):**

| Field          | Type      | Notes                                                             |
| -------------- | --------- | ----------------------------------------------------------------- |
| method         | String    | bKash, Rocket, Nagad, Bank Transfer, or custom admin-added method |
| transaction_id | String    | Entered by client or admin. Checked for uniqueness per method.    |
| sender_number  | String    | Phone or account number used to send payment                      |
| amount         | Decimal   | Amount paid in this installment                                   |
| screenshot_key | String    | Cloud storage key for payment screenshot (optional)               |
| status         | Enum      | `Pending`, `Verified`, `Rejected`                                 |
| verified_at    | Timestamp | Timestamp when admin verified this payment                        |
| notes          | String    | Optional admin notes (e.g., "partial payment accepted")           |
| created_at     | Timestamp | When this payment record was added                                |

### 13.2 Package

| Field             | Type      | Notes                                            |
| ----------------- | --------- | ------------------------------------------------ |
| id                | UUID      | Primary key                                      |
| name              | String    | For example, "Gold Photography"                  |
| type              | Enum      | Photography, Cinematography, Editing, Combined   |
| price             | Decimal   | Base price                                       |
| season_prices     | JSON      | For example, {"wedding_season": 50000, "off_season": 40000} |
| inclusions        | Text      | What is included                                 |
| edited_photos     | Integer   | Number of edited photos                          |
| video_length      | String    | For example, "15 minutes"                        |
| team_size         | Integer   | Number of team members                           |
| advance_amount    | Decimal   | Required advance payment                         |
| is_visible        | Boolean   | Show or hide on the website                      |
| sort_order        | Integer   | Display order                                    |
| created_at        | Timestamp | Auto                                             |

### 13.3 Photo Selection Room

| Field             | Type      | Notes                                            |
| ----------------- | --------- | ------------------------------------------------ |
| id                | ObjectId  | MongoDB primary key                              |
| room_name         | String    | For example, "Rahim & Nusrat – 15 Dec 2026"     |
| watermark_text    | String    | Text overlaid on every photo. Required, non-empty.|
| description       | Text      | Instruction for the client (package-wise)        |
| selection_limit   | Integer   | Maximum photos the client can select (≥ 1)       |
| password          | String    | Optional. Stored as bcrypt hash.                 |
| expiry_date       | Date      | Optional. Must be a future date.                 |
| private_link_token| String    | 32-char+ `crypto.randomBytes(24).toString('base64url')` unguessable token. Used in URL: `/room/{token}` |
| is_locked         | Boolean   | Prevents any further client mutations when true  |
| booking_id        | ObjectId  | Optional reference to a Booking                  |
| created_at        | Timestamp | Auto                                             |

### 13.4 Photo

| Field              | Type      | Notes                                                              |
| ------------------ | --------- | ------------------------------------------------------------------ |
| id                 | ObjectId  | MongoDB primary key                                                |
| room_id            | ObjectId  | References Photo Selection Room. Indexed.                          |
| original_key       | String    | Cloud storage key in private bucket. Never exposed to client browser. |
| watermarked_key    | String    | Cloud storage key in public bucket. Web-optimized, watermarked.    |
| watermark_status   | Enum      | `pending`, `ready`, `failed` — updated by background watermark job |
| is_selected        | Boolean   | Whether the client selected this photo. Updated per-toggle (auto-save). |
| client_comment     | Text      | Optional. Max 500 characters.                                      |
| sort_order         | Integer   | Display order in the room gallery                                  |

### 13.5 Payment Method (Admin-Configured)

| Field          | Type      | Notes                                            |
| -------------- | --------- | ------------------------------------------------ |
| id             | ObjectId  | MongoDB primary key                              |
| method_name    | String    | bKash, Rocket, Nagad, Bank Transfer, custom      |
| account_number | String    | The company's account number                     |
| account_name   | String    | Name on the account                              |
| bank_name      | String    | For bank transfer only                           |
| branch         | String    | For bank transfer only                           |
| routing_number | String    | For bank transfer only                           |
| instructions   | Text      | Any special instructions for the client          |
| is_enabled     | Boolean   | Show or hide on the booking page                 |
| sort_order     | Integer   | Display order                                    |

### 13.6 Event (Monthly Calendar)

| Field             | Type      | Notes                                                              |
| ----------------- | --------- | ------------------------------------------------------------------ |
| id                | ObjectId  | MongoDB primary key                                                |
| booking_id        | ObjectId  | References Booking (one-to-one). Indexed.                          |
| event_status      | Enum      | `Pending`, `Confirmed`, `Shoot Done`, `Editing`, `Delivered`       |
| status_history    | Array     | `[{ status, changed_at, changed_by }]` — full audit trail of status changes |
| conflict_acknowledged | Boolean | True if admin confirmed this date despite an existing booking on the same date |

> [!NOTE]
> Events are derived from approved bookings. The Event record extends a Booking with status tracking for the production workflow. `status_history` stores every transition with a timestamp so both calendar and list views can show when each status was reached.

---

### 13.7 Admin User

| Field                  | Type      | Notes                                                         |
| ---------------------- | --------- | ------------------------------------------------------------- |
| id                     | ObjectId  | MongoDB primary key                                           |
| email                  | String    | Admin login email. Unique index.                              |
| password_hash          | String    | bcrypt hash (cost factor 12) or argon2                        |
| role                   | Enum      | `admin` (v1). `staff` added in v2 for limited-permission team members. |
| reset_token            | String    | Single-use, hashed password reset token. Null when not active.|
| reset_token_expires_at | Timestamp | Expiry of the reset token (15 minutes after issue)            |
| created_at             | Timestamp | Auto                                                          |
| updated_at             | Timestamp | Auto                                                          |

### 13.8 Site Settings

| Field          | Type   | Notes                                                              |
| -------------- | ------ | ------------------------------------------------------------------ |
| id             | ObjectId | Singleton document (only one record)                             |
| phone          | String | Business phone number                                              |
| email          | String | Business contact email                                             |
| address        | String | Physical address                                                   |
| whatsapp_number| String | WhatsApp contact number                                            |
| social_links   | Object | `{ facebook, instagram, youtube, tiktok }` — editable URLs        |
| logo_key       | String | Cloud storage key for the logo image                               |
| brand_colours  | Object | `{ primary, secondary }` hex values                                |
| smtp_config    | Object | Email service: `{ provider, api_key, from_name, from_email }`. Encrypted at rest. |
| seasons        | Array  | **`[{ name, start_mmdd, end_mmdd }]`** — defines which months/dates map to which season price on the Packages page and Booking form. Example: `[{ name: "Wedding Season", start_mmdd: "10-01", end_mmdd: "02-28" }]` |
| google_map_embed | String | Embed URL for the Contact page map                               |
| updated_at     | Timestamp | Auto                                                            |

### 13.9 Home Page Content

| Field           | Type   | Notes                                                              |
| --------------- | ------ | ------------------------------------------------------------------ |
| id              | ObjectId | Singleton document                                               |
| slider_videos   | Array  | `[{ youtube_url, youtube_id, sort_order }]` — video slider items  |
| intro_text      | String | Short company introduction paragraph                               |
| intro_heading   | String | Section heading                                                    |
| featured_items  | Array  | `[{ type: 'photo'/'video', key_or_url, sort_order }]`             |
| cta_book_label  | String | Label for the "Book Now" button                                    |
| cta_packages_label | String | Label for the "View Packages" button                            |
| cta_book_visible   | Boolean | Show or hide "Book Now" button                                  |
| cta_packages_visible | Boolean | Show or hide "View Packages" button                           |
| updated_at      | Timestamp | Auto                                                            |

### 13.10 Portfolio Item

| Field       | Type      | Notes                                                              |
| ----------- | --------- | ------------------------------------------------------------------ |
| id          | ObjectId  | MongoDB primary key                                                |
| media_type  | Enum      | `photo` or `video`                                                 |
| category    | Enum      | `Photography` or `Cinematography`                                  |
| image_key   | String    | Cloud storage key (for photos only)                                |
| youtube_url | String    | YouTube embed URL (for videos only)                                |
| youtube_id  | String    | Extracted YouTube video ID                                         |
| package_tier| String    | Tag: Silver, Gold, Platinum, etc. (admin-defined, matches Package names) |
| is_featured | Boolean   | Show on Home Page featured grid                                    |
| sort_order  | Integer   | Display order per category                                         |
| created_at  | Timestamp | Auto                                                               |

### 13.11 Testimonial

| Field      | Type      | Notes                                   |
| ---------- | --------- | --------------------------------------- |
| id         | ObjectId  | MongoDB primary key                     |
| client_name| String    | Name of the reviewer                    |
| photo_key  | String    | Cloud storage key for client photo      |
| quote      | Text      | Review text                             |
| rating     | Integer   | 1–5 stars                               |
| is_visible | Boolean   | Show or hide on the home page carousel  |
| sort_order | Integer   | Display order                           |
| created_at | Timestamp | Auto                                    |

### 13.12 About Page Content

| Field            | Type   | Notes                                              |
| ---------------- | ------ | -------------------------------------------------- |
| id               | ObjectId | Singleton document                               |
| story_text       | Text   | Company story section                              |
| why_choose_us    | Text   | "Why choose us" / working style section            |
| achievements     | Array  | `[{ title, description, year }]`                   |
| updated_at       | Timestamp | Auto                                            |

### 13.13 Team Member

| Field      | Type      | Notes                                   |
| ---------- | --------- | --------------------------------------- |
| id         | ObjectId  | MongoDB primary key                     |
| name       | String    | Team member name                        |
| role       | String    | Job title / role                        |
| photo_key  | String    | Cloud storage key for member photo      |
| sort_order | Integer   | Display order on the About page         |
| is_visible | Boolean   | Show or hide                            |

### 13.14 Contact Message

| Field      | Type      | Notes                                                   |
| ---------- | --------- | ------------------------------------------------------- |
| id         | ObjectId  | MongoDB primary key                                     |
| name       | String    | Sender name                                             |
| email      | String    | Sender email                                            |
| message    | Text      | Message body                                            |
| is_read    | Boolean   | Whether the admin has read the message                  |
| created_at | Timestamp | Auto                                                    |

### 13.15 Email Log

| Field       | Type      | Notes                                                   |
| ----------- | --------- | ------------------------------------------------------- |
| id          | ObjectId  | MongoDB primary key                                     |
| booking_id  | ObjectId  | References Booking (optional — null for contact emails) |
| email_type  | String    | `booking_received`, `booking_confirmed`, `booking_rejected`, `admin_notification`, `room_link` |
| recipient   | String    | Email address the message was sent to                   |
| status      | Enum      | `sent`, `failed`                                        |
| error       | String    | Error message if status is `failed`                     |
| sent_at     | Timestamp | Auto                                                    |

### 13.16 Counter (Order ID Sequence)

| Field | Type    | Notes                                                                 |
| ----- | ------- | --------------------------------------------------------------------- |
| _id   | String  | `"order_id"` — the counter name                                       |
| seq   | Integer | Incremented atomically via `$inc` on each booking approval. Formatted as `00001 WFG`, `00002 WFG`, etc. |

---

## 14. Non-Functional Requirements

| Requirement       | Detail                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------- |
| **Performance**   | Pages load in under 3 seconds on 3G. Lighthouse performance score ≥ 90.                |
| **Responsiveness**| Fully responsive on mobile, tablet and desktop. Mobile-first design.                    |
| **Security**      | Admin panel behind authentication. Photo selection rooms optionally password-protected. HTTPS everywhere. Right-click and download disabled on watermarked photos. |
| **Scalability**   | Support up to 500 bookings per year and 50 active photo selection rooms at any time.    |
| **Usability**     | Clean, elegant design with large photos and plenty of white space. First-time visitors should understand the website in seconds. Simple menu: Home, Portfolio, Packages, About, Contact, Book Now. |
| **Reliability**   | 99.5% uptime. Database backups handled at infrastructure level.                         |
| **SEO**           | Basic meta tags, OpenGraph tags and semantic HTML for search engine visibility.          |
| **Browser support**| Latest two versions of Chrome, Firefox, Safari and Edge.                               |
| **Accessibility** | Alt text on images. Readable font sizes. Sufficient colour contrast.                    |

---

## 15. Tech Stack

| Layer          | Technology                                                              |
| -------------- | ----------------------------------------------------------------------- |
| Frontend       | Next.js (App Router + TypeScript) — SSR/ISR for SEO + fast SPA navigation |
| Backend / API  | Node.js with Express.js (TypeScript) — Layered Monolith                 |
| Database       | **MongoDB Atlas** via Mongoose ODM — flexible document model fits booking snapshots, embedded payment arrays, and photo room metadata |
| Image storage  | Cloudflare R2 (or AWS S3) — private bucket for originals/screenshots, public bucket for watermarked previews; server-side watermarking via `sharp` |
| Video          | YouTube embeds (no self-hosting of videos)                               |
| Email          | Transactional email service (Resend or SendGrid) with Nodemailer SMTP fallback; `pdfkit` for PDF receipts |
| Job queue      | BullMQ + Redis — background watermarking jobs with per-photo progress tracking |
| Hosting        | Next.js on Vercel + Express.js on Railway/Render/VPS + MongoDB Atlas    |

> [!NOTE]
> The database was updated from PostgreSQL to **MongoDB Atlas** to match the architecture. MongoDB's document model directly supports embedded `payments[]` arrays for installment tracking, `packageSnapshot` for price history, and a `counters` collection for atomic Order ID generation — all of which would require more complex joins in a relational database.

---

## 16. Development Phases

| Phase | Milestone                        | Key Deliverables                                                                                        |
| ----- | -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1     | Planning and Design              | Wireframes, UI design system, database schema, API contracts                                             |
| 2     | Public Website                   | Home, Portfolio, Packages, About, Contact pages — fully responsive                                       |
| 3     | Booking and Payment System       | Booking form with payment step, payment method display, pending list, admin verification and approval flow, auto-emails with Order IDs and receipts |
| 4     | Admin Panel                      | Full CMS for all pages, settings, reviews, payment method configuration                                  |
| 5     | Event Management                 | Monthly calendar and list view, status tracking, payment balance tracking, date-conflict alerts           |
| 6     | Photo Selection Rooms            | Room creation, bulk photo upload, watermarking, private links, client selection UI with live counter      |
| 7     | Payments Report                  | Payment summary, filtered list, search, CSV/PDF export                                                   |
| 8     | Testing and Launch               | Cross-device QA, performance audit, security review, staging → production                                |

---

## 17. Out-of-Scope Items (v1.0)

The following items are explicitly excluded from the first release. They may be revisited in future versions.

| Item                                   | Reason                                                                               |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| **Online payment gateway (automated)** | v1 uses manual payment verification (bKash, Rocket, Nagad, bank). Automated gateway integration (SSLCommerz, etc.) is a v2 feature. |
| **Multiple admin roles / permissions** | v1 supports a single admin account. Role-based access is a v2 feature.                |
| **Availability calendar (public)**     | Clients will not see real-time date availability on the website in v1.                 |
| **SMS notifications**                  | Email-only in v1. SMS integration deferred.                                            |
| **Bangla language toggle**             | The site launches in English only. Bilingual support is v2.                            |
| **Delivery tracking portal**           | Clients will not have a login or dashboard to track editing progress. Updates communicated manually. |
| **SEO management UI**                  | Basic meta tags will be in place, but an SEO management dashboard is deferred.         |
| **Automatic cloud backup UI**          | Backups handled at the infrastructure level, not via an in-app feature.                |
| **Event-day reminder emails**          | Automated reminders before the event date deferred to v2.                              |
| **Client login / client portal**       | Clients interact via public pages and photo-selection links only — no authentication.  |
| **Blog / content marketing**           | Not in v1 scope.                                                                       |
| **E-commerce / print ordering**        | No online store for prints, albums or add-ons.                                         |
| **Invoice and agreement generation**   | Auto-generated invoices and agreements deferred. Payment receipts are included in v1.   |

---

## 18. Acceptance Criteria Summary

This section summarises the key acceptance tests that must pass before launch.

| #  | Test                                                        | Pass Condition                                                                                     |
| -- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1  | Home page loads and displays video slider                   | YouTube videos play. All sections render on mobile and desktop.                                     |
| 2  | Portfolio filters by type and package                       | Selecting Photography/Cinematography and a package filter shows only matching items.                 |
| 3  | "Book This Package" pre-fills the booking form              | Clicking the button on a package card navigates to the booking page with the package selected.       |
| 4  | Booking form validates required fields                      | Submitting with missing required fields shows validation errors.                                    |
| 5  | Payment step shows correct account details                  | Selecting a payment method shows the company's account number and instructions as configured by admin.|
| 6  | Booking is submitted with payment details                   | Booking appears in admin panel as Pending with all payment data.                                    |
| 7  | Admin approves a booking                                    | Order ID generated, confirmation email sent, receipt attached, event added to calendar.              |
| 8  | Admin rejects a booking                                     | Rejection email sent. Booking moved to Rejected tab.                                                |
| 9  | Payment status tracking works                               | Admin can update status: Unpaid → Advance Paid → Fully Paid. Balance recalculates correctly.        |
| 10 | Photo selection room created with watermark                 | Watermark text is overlaid on every uploaded photo. Private link is generated.                       |
| 11 | Client selects photos with live counter                     | Counter updates in real time. Client cannot exceed the limit.                                       |
| 12 | Right-click disabled on photo selection page                | Right-click context menu is blocked. Images cannot be downloaded.                                   |
| 13 | Room locking works                                          | After admin locks the room, the client cannot change the selection.                                 |
| 14 | Monthly events show payment balance                         | Each event in the calendar/list shows advance paid, remaining balance and payment status.            |
| 15 | Admin can configure payment methods                         | Admin can enable/disable methods, edit account details and add new methods.                          |
| 16 | All pages editable from admin panel                         | Every text, photo, video and button on every public page can be changed from the admin panel.        |
| 17 | Website is fully responsive                                 | All pages render correctly on mobile (375px), tablet (768px) and desktop (1440px).                  |
| 18 | Payments report with export                                 | Report shows correct totals, filters work, CSV/PDF export downloads successfully.                   |

---

## 19. Assumptions and Open Questions

### Assumptions

| # | Assumption                                                                                                      |
| - | --------------------------------------------------------------------------------------------------------------- |
| 1 | Payments are made **externally** by the client (via bKash app, bank app, etc.). The website does not process payments directly. The client enters the transaction details after paying. |
| 2 | Payment verification is done **manually** by the admin (checking bKash/bank records). There is no automated payment gateway in v1. |
| 3 | The **advance amount** is set per package by the admin. It is the same for all clients booking that package.      |
| 4 | The **Order ID** sequence (00001 WFG, 00002 WFG, ...) is global — not reset per month or per year.               |
| 5 | The **payment receipt** is generated by the system (not uploaded manually). It is included in the confirmation email. |
| 6 | Only **one admin account** exists in v1. Multi-admin with role-based permissions is a v2 feature.                 |
| 7 | The **Photo Selection Room link** is sent manually by the admin (via WhatsApp or email). Automated emailing of the link is optional for v1.1. |
| 8 | The **watermark** is a text overlay, not a logo or image watermark. Text-based watermarking keeps the implementation simpler. |

### Open Questions

| # | Question                                                                                                        |
| - | --------------------------------------------------------------------------------------------------------------- |
| 1 | Should the advance amount be a **fixed amount** or a **percentage** of the package price? (Currently assumed fixed.) |
| 2 | Can a client **edit their payment details** after submission if they made a mistake, or must they contact the admin? |
| 3 | Should the admin be able to **partially approve** a booking (approve without full advance payment)?               |
| 4 | What happens if the client pays the **remaining balance** later? Should the system send a "Fully Paid" confirmation email? |
| 5 | Should the **payment receipt** be a downloadable PDF or an inline section in the email?                          |
| 6 | Is there a **maximum number of photos** that can be uploaded to a single Photo Selection Room? (Affects storage and performance.) |
| 7 | Should the **date conflict warning** block the admin from approving, or just show a warning and let them proceed? |
| 8 | Should the system support **multiple events per booking** (for example, a wedding + reception on different dates from one booking)? |
| 9 | What is the preferred **currency**? (Assumed BDT — Bangladeshi Taka.)                                            |
| 10| Should the **Contact form** submissions be stored in the admin panel, or only sent as an email to the admin?     |
