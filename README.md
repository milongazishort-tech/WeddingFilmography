# 🎬 Wedding Filmography - Full-Stack Platform

A high-performance, luxury wedding cinema and photography web application tailored for Bangladeshi premium wedding studios.

---

## ✨ Features

- **16 Tailored Packages**: 12 core photography & cinematography packages + 4 ultra-luxury royal tier collections.
- **Client Selection Room**: Secure, token-authenticated photo selection gallery with real-time selection limits, auto-save, and lock features.
- **Automated Watermarking**: Asynchronous image processing worker utilizing Sharp and BullMQ with Upstash Redis.
- **Comprehensive Admin Portal**:
  - Bookings & Events Calendar
  - Financial Reporting (PDF & CSV exports)
  - Photo Gallery & Room Management
  - CMS & Homepage Live Editor
  - Contact Inquiries Inbox & Studio Settings
- **Enterprise Security**: Strict rate limiting, HTTP-only cookies, JWT auth, and Helmet security headers.

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons, TypeScript
- **Backend**: Express.js, TypeScript, Mongoose (MongoDB Atlas), BullMQ, Sharp, PDFKit
- **Cloud & Storage**: Upstash Redis, Cloudflare R2 (S3-compatible)

---

## 🚀 Getting Started

### 1. Environment Setup

Configure your `backend/.env` file:
```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
REDIS_URL=rediss://default:your_token@your_host:6379
JWT_ACCESS_SECRET=your_jwt_secret
```

### 2. Run Backend
```bash
cd backend
npm install
npm run seed  # Seeds initial 16 packages and admin user
npm run dev
```

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```

---

© Wedding Filmography. All rights reserved.
