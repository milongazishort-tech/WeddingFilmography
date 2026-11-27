# PRD Analysis & Business Requirements Review

## Wedding Filmography — Web Platform

| Field | Detail |
| :--- | :--- |
| **Document** | PRD Analysis & Gap Review |
| **Reviewed Artifact** | [PRD.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/PRD.md) (v2.0, Draft) |
| **Source Proposal** | [idea.md](file:///c:/Users/Milon%20Gazi%20System/Documents/Wedding-filmography/idea.md) |
| **Analyst Role** | Senior Product Analyst & Business Analyst |
| **Date** | 27 November 2026 |

---

## 1. Product Overview

**Wedding Filmography** is a full-stack web application designed for a wedding photography and cinematography business. It replaces fragmented, manual workflows (Facebook pages, ad-hoc WhatsApp chats, manual spreadsheets) with a single platform combining:

1. **A Public Showcase & Lead-Conversion Site** — Mobile-first pages (Home, Portfolio, Packages, Booking, About, Contact) where couples can view photography galleries, watch YouTube-hosted films, compare seasonal packages, and submit bookings.
2. **A Manual-Verification Advance Payment Flow** — Built-in support for local payment rails (**bKash, Rocket, Nagad, Bank Transfer**, and admin-added custom methods) where clients pay externally, submit transaction proof (Transaction ID, sender number, amount, optional screenshot), and receive an automated **Order ID** (`00001 WFG`, `00002 WFG`, ...) and **payment receipt** upon admin verification.
3. **A Code-Free Admin Control Centre** — Full CMS control over every public page, portfolio item, package, testimonial, payment method, booking, monthly event calendar, and payments report.
4. **The Flagship Differentiator: Client Photo Selection Rooms** — Private, optionally password-protected and time-limited rooms where clients browse automatically watermarked event photos, leave editing comments, and pick their favourites against a live package limit (`X of N selected`).

### Overall PRD Maturity Assessment

The `PRD.md` (v2.0) is **well-structured and comprehensive** at the feature and story level. User flows, admin flows, acceptance criteria, and out-of-scope boundaries are clearly articulated. However, from a **business analysis and engineering-readiness** standpoint, several **data model omissions, business-rule ambiguities, edge cases, and non-functional specifications** need to be resolved before development starts.

---

## 2. Product Goals & Success Metrics Analysis

### 2.1 Review of Stated Goals (PRD §2)

| Goal | Alignment | Analyst Assessment |
| :--- | :--- | :--- |
| 1. Showcase photography & cinematography responsively | Strong | Clear; supported by Home, Portfolio, and YouTube embeds. |
| 2. Browse packages, book, and pay advance in one flow | Strong | Well-mapped in §6.4 and §7, though seasonal pricing logic needs rules. |
| 3. Full admin control over pages, media, and prices | Strong | Covered in §10, though exact editable fields per page should be locked down. |
| 4. Automate confirmations, Order IDs, receipts, emails | Strong | Clear trigger points, though email failure/retry handling is missing. |
| 5. Secure Photo Selection Room with watermarked previews | Strong | Core differentiator; security/download-protection expectations need technical realism. |
| 6. Track events month by month with status & balances | Strong | Covered in §10.6; date-conflict behavior and multi-day events need clarification. |

### 2.2 Review of Success Metrics (PRD §1.3)

| Metric | Target | Gap / Recommendation |
| :--- | :--- | :--- |
| Online bookings per month | ≥ 15 | Clarify whether this counts **submitted** or **approved** bookings. |
| Booking-to-confirmation time | < 24 hours | Requires storing `created_at` and `approved_at` timestamps to measure accurately. |
| Payment verification turnaround | < 12 hours | Requires a `payment_verified_at` timestamp (currently missing in §13.1). |
| Client photo-selection adoption | 90% of delivered events | Well-defined; measurable via rooms created vs. delivered events. |
| Mobile Lighthouse performance | ≥ 90 | Measurable; YouTube embeds and heavy galleries will require lazy-loading. |
| Portfolio page bounce rate | < 40% | **Gap:** Analytics tooling (e.g., Google Analytics / Plausible) is not included in the v1 Tech Stack or Settings, so bounce rate cannot be measured without adding an analytics script/tag. |

---

## 3. User Types & Stakeholder Analysis

### 3.1 Review of Defined Roles (PRD §3)

1. **Visitor (Public, Unauthenticated)** — Browses Home, Portfolio, Packages, About, Contact. Well-defined.
2. **Prospective Client (Public, Unauthenticated)** — Fills booking form and submits advance payment proof. Well-defined.
3. **Booked Client (Public / Link-Authenticated)** — Receives confirmation email with Order ID and later accesses a private Photo Selection Room link. Well-defined.
4. **Business Owner / Admin (Authenticated)** — Single super-admin role with full access to CMS, bookings, payments, events, rooms, reports, and settings.
5. **Team Member (Deferred to v2)** — Properly scoped out for v1.

### 3.2 Overlooked User Scenarios & Edge Cases

- **Shared Room Access (Couple / Family Members):** In weddings, the bride, groom, and family members often share the Photo Selection Room link to pick photos together. If two people open the same link simultaneously on different devices, how should selections sync or conflict? (Last-write-wins vs. real-time sync vs. locking while editing.)
- **Repeat / Returning Clients:** A client who booked an Engagement shoot and later books a Wedding has no client account, so they re-enter their details. That is fine for v1, but the admin should be able to search bookings by phone/email to see history.
- **Unverified / Spam Submissions:** Because booking and contact forms are public without login, they are exposed to spam bots. Rate limiting or lightweight spam protection (honeypot/CAPTCHA) is not mentioned.

---

## 4. Functional Requirements Analysis

### 4.1 Public Website (PRD §6)

- **Home Page:** Clean and conversion-focused. **Note:** Full-screen YouTube video sliders can hurt mobile load times and autoplay rules on iOS/Android; fallback thumbnails/poster images should be specified.
- **Portfolio Page:** Package-based filtering (`Silver`, `Gold`, `Platinum`) is a smart conversion feature. **Note:** What if the admin creates a new package tier (e.g., `Diamond`)? Filters should be dynamically driven by active packages/tiers rather than hardcoded.
- **Packages Page:** Shows base price and season-wise pricing. **Gap:** How does the Booking page know which price (wedding season vs. off-season) applies when a client picks an `event_date`? There is no rule defining season date ranges.
- **About & Contact Pages:** Straightforward. Contact form submissions need a clear destination (stored in Admin Panel, emailed to admin, or both).

### 4.2 Booking & Payment Flow (PRD §6.4, §7)

- **Strengths:** Merging bKash, Rocket, Nagad, Bank Transfer, and custom admin-added methods into a two-step booking flow fits the local market well. Tracking `payment_status` (`Unpaid`, `Advance Paid`, `Fully Paid`, `Payment Rejected`) and `remaining_balance` solves real operational pain.
- **Gaps & Risks:**
  - **Optional Payment Screenshot vs. Unpaid Bookings:** The screenshot is optional, and `Transaction ID`, `sender_number`, and `amount_paid` are entered manually. Can a client submit the booking *without* paying yet (i.e., `Unpaid`), or are `Transaction ID` and `amount_paid` strictly required on Step 2?
  - **Advance Amount Mismatch:** What if the required advance is 10,000 BDT, but the client sends 5,000 BDT and enters `5000`? Should the form block submission, warn the client, or allow it and let the admin decide?
  - **Duplicate Transaction IDs:** There is no rule preventing the same Transaction ID from being submitted twice (accidentally or fraudulently).
  - **Order ID Sequence Timing:** Confirming `00001 WFG` is generated *only on approval* (not on pending submission) is good—it prevents gaps from rejected/spam bookings. However, what if an approved booking is later cancelled?

### 4.3 Photo Selection Room (PRD §8)

- **Strengths:** This is clearly the core differentiator. Bulk upload, automatic server-side text watermarking, live counter (`X of N`), per-photo client comments, optional password/expiry, and room locking cover the real workflow end to end.
- **Gaps & Risks:**
  - **Admin Export Format (AS-12):** The PRD says the admin can *"view or download the list of selected photos"*. Does "download" mean a **CSV/text list of filenames** (so the editor finds the RAW files locally), or a **ZIP of the selected photos**, or both?
  - **Watermark Security Realism:** Disabling right-click deters casual saving, but anyone can still take a screenshot or inspect network requests in a browser. Using **server-side burned-in watermarks** (never exposing `original_url` to the client browser) is essential and correctly implied in §13.4 and §15, but should be stated as a hard requirement.
  - **Client Save-Progress / Draft State:** If a client is choosing 100 photos out of 1,500, they rarely finish in one sitting. Does the room auto-save selections as drafts before the final "Submit" click?

### 4.4 Admin Panel, Events & Reports (PRD §10, §11)

- **Bookings & Payments:** Clear workflow from Pending → Verify Payment → Approve/Reject → Receipt & Calendar.
- **Monthly Events:** Calendar + list view with `Pending → Confirmed → Shoot Done → Editing → Delivered` is practical. **Gap:** If a client books a 2-day or 3-day wedding (e.g., Holud + Wedding + Reception), does one booking create multiple event dates or only one `event_date`?
- **Payments Report:** Summary cards, filters, search, and CSV/PDF export are well-scoped. **Gap:** When the admin records a second/final payment later (§10.6 step 9), the data model only has one `transaction_id`, `payment_method`, and `amount_paid` per booking—there is no **Payment History / Transactions table** to log multiple installments.

---

## 5. Non-Functional Requirements (NFR) Analysis

| Category | What PRD §14 Covers | What Is Missing / Needs Specification |
| :--- | :--- | :--- |
| **Performance** | < 3s load on 3G; Lighthouse ≥ 90. | Image optimization rules (WebP conversion, lazy loading, thumbnail sizes for 1,000+ photo rooms) and max upload batch size. |
| **Responsiveness** | Mobile-first; 375px, 768px, 1440px. | Touch-friendly UX for Photo Selection Room on mobile (tap to select, pinch/swipe lightbox). |
| **Security** | HTTPS, admin auth, optional room password, right-click block. | Admin password hashing (bcrypt/argon2), session/JWT expiry, brute-force protection on login & room passwords, file-type/size validation on payment screenshots (preventing malicious uploads), private/signed URLs for `original_url` and `payment_screenshot`. |
| **Scalability** | 500 bookings/year, 50 active rooms. | Storage quota/lifecycle policy: how long are raw/watermarked photos kept in cloud storage after `Delivered`? (50 rooms × 1,000 photos can grow storage costs quickly.) |
| **Reliability** | 99.5% uptime; infra-level DB backups. | Email delivery failure handling (retry queue or admin alert if confirmation email fails to send). |
| **Accessibility** | Alt text, readable fonts, contrast. | Keyboard navigation for lightbox and Photo Selection Room; ARIA labels for booking/payment steps. |

---

## 6. Missing Requirements & Gaps Summary

### 6.1 Missing Data Models (PRD §13)

The following entities are required by features in the PRD but have **no data model** in §13:

1. **PortfolioItem** (`id`, `title`, `media_type` [Photo/Video], `image_url` or `youtube_url`, `package_id` / tier tag, `is_featured`, `sort_order`).
2. **Testimonial / Review** (`id`, `client_name`, `client_photo_url`, `quote`, `rating`, `is_visible`, `sort_order`).
3. **TeamMember & AboutContent** (`id`, `name`, `role`, `photo_url`, `sort_order`, plus story/achievements blocks).
4. **HomePageContent & SiteSettings** (slider YouTube URLs, intro text, CTA labels/links, logo, contact info, social links, SMTP config).
5. **PaymentTransaction** (separate from `Booking` if the business tracks **advance + remaining balance installments** with separate dates, methods, and Transaction IDs).
6. **ContactMessage** (if contact form submissions are stored in the admin panel).
7. **AdminUser** (`id`, `email`, `password_hash`, `updated_at`) and password-reset token support.

### 6.2 Missing Functional Details

1. **Admin "Forgot Password" / Recovery Flow:** No mechanism is defined if the single admin forgets their password.
2. **Seasonal Pricing Automation Rule:** Packages have `season_prices` (`wedding_season`, `off_season`), but no admin setting defines *which months/dates* belong to which season, or whether the client sees the seasonal price automatically based on `event_date`.
3. **Booking Cancellation / Refund Flow:** What happens if a confirmed client cancels? Does the Order ID stay retired, does the event leave the calendar, and how is a refund recorded in the Payments Report?
4. **Photo Selection Room Draft Auto-Save:** Needed so clients don't lose selections if they close the browser before clicking Submit.
5. **Currency & Formatting:** Assumed BDT (`৳`), but not explicitly stated in the functional specs.
6. **File Upload Constraints:** Max file size and allowed formats (e.g., JPG/PNG/WebP, max 5MB for payment screenshots; max photo count/size for Photo Selection Rooms).

---

## 7. Unclear or Conflicting Areas & Clarification Questions

Please review and clarify the following points so we can finalize the PRD for design and development:

### High Priority (Affects Data Model & Core Logic)

1. **Multiple Payments per Booking:**
   In §10.6, the admin updates the amount paid when the remaining balance is collected later. Should the system store a **list of separate payment transactions** (e.g., Payment 1: Advance via bKash + Payment 2: Remaining via Cash/Bank), or just a single `amount_paid` total that the admin edits?
2. **Seasonal Pricing Selection:**
   How should season-wise pricing work during booking?
   - *Option A:* Admin defines date ranges for "Wedding Season" vs. "Off-Season" in Settings, and the Booking page automatically applies the right price based on `event_date`.
   - *Option B:* Client manually picks or sees both prices, and the admin confirms the final price.
3. **Photo Selection Room — Admin Download Format:**
   When the admin downloads the client's final selection, do you want a **CSV/Excel list of photo filenames and comments** (for your editor to pull RAW files from your local hard drive), a **ZIP file of the selected images**, or **both**?
4. **Photo Selection Draft Auto-Save & Sharing:**
   Should a client's selections be **saved automatically** as they click photos (so they can close the tab and finish later before hitting Submit)?

### Medium Priority (Affects UX & Validation)

5. **Advance Payment Flexibility:**
   On the Booking page, must the client **always** enter a Transaction ID and pay the exact advance amount to submit, or can they submit a booking as `Unpaid` / with a partial advance?
6. **Multi-Day / Multi-Event Bookings:**
   Many weddings have 2–3 events (Holud, Wedding, Reception) on different dates. Does one booking cover **one event date**, or should the client/admin be able to attach **multiple dates** to a single Order ID?
7. **Date Conflict Warning Behavior:**
   If a new booking falls on an already-booked date, should the admin only see a **warning badge** (still able to approve, since you may have multiple teams), or should it block approval?
8. **Payment Receipt Format:**
   Should the payment receipt sent upon approval be a **clean HTML section inside the confirmation email**, a **downloadable PDF attachment**, or both?

### Low Priority (Operational & Edge Cases)

9. **Portfolio Package Filtering:**
   Should Portfolio items be linked to the **exact Packages** you create in the Packages module (dynamic), or to fixed tier labels (`Silver`, `Gold`, `Platinum`)?
10. **Contact Form Storage:**
    Should messages from the Contact page be **saved in the Admin Panel** (like an inbox) as well as emailed to you, or **email-only**?
11. **Storage Lifecycle for Photo Selection Rooms:**
    After an event is marked `Delivered` and the room is locked, should the system automatically delete/archive the watermarked photos after X days (e.g., 60 or 90 days) to save cloud storage costs, or keep them until the admin manually deletes the room?
