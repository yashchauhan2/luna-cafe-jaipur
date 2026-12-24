<div align="center">

# Luna Cafe · Jaipur

**Digital Table & Takeaway QR Ordering + Live Kitchen POS**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://mongodb.com)

[Live Customer App](https://luna-cafe-three.vercel.app) · [Takeaway QR Menu](https://luna-cafe-three.vercel.app/menu/?table=Takeaway) · [Staff Kitchen POS](https://luna-cafe-three.vercel.app/admin)

</div>

---

## Overview

**Luna Cafe · Jaipur** is a real-time QR dining and takeaway platform built specifically for Luna Cafe in Jaipur. Customers scan a table QR (Tables 1–10) or the Common Outside Takeaway QR, browse the 106-item menu across 11 categories, pay directly via Luna Cafe's official Google Pay UPI QR, and track their order live from kitchen prep to pickup.

---

## Key Features

- **Table Map & Common Outside Takeaway QR:** Guests at Tables 1–10 order from their seat; walk-in or outside customers scan the Common Takeaway QR (`/menu?table=Takeaway`) without occupying any table.
- **Direct Official UPI QR Checkout:** Accepts online UPI payments via Luna Cafe's Google Pay QR (`9511365436@okbizaxis`) before submitting orders to the kitchen, with mandatory customer name and optional mobile number.
- **Owner Support Built In:** Customers can Call or WhatsApp the cafe owner directly from the top navigation bar, cart modal, or order tracker.
- **Live Kitchen & Staff POS (`/admin`):** Passcode-protected terminal with real-time WebSocket updates, kitchen sound chime, Preparing → Ready → Completed → Cancel workflow, KOT thermal slip printing, menu & stock toggles, sales charts, and one-click printable QR stickers for Tables 1–10 + Common Takeaway.

---

## Architecture

```mermaid
graph LR
    C[Customer App · Vercel] -->|REST + WebSocket| API[Express API · Render]
    A[Kitchen POS /admin · Vercel] -->|Bearer Auth + REST + WS| API
    API <-->|Mongoose| DB[(MongoDB Atlas)]
```

---

## Tech Stack

- **Frontend:** Next.js 16 (Static Export on Vercel), React 19, Tailwind CSS v4, Framer Motion, Recharts, Socket.io Client
- **Backend:** Node.js, Express 5, Socket.io, Mongoose 9, Multer
- **Database:** MongoDB Atlas (auto-seeds the 106-item Luna Cafe menu on empty database startup)

---

## Local Setup

### 1. Install Dependencies
```bash
git clone https://github.com/yashchauhan2/luna-cafe-jaipur.git
cd luna-cafe-jaipur
npm install
cd ui-system && npm install && cd ..
```

### 2. Configure Environment
Copy `.env.example` to `.env` and set your `MONGO_URI` and `ADMIN_PASSWORD`:
```env
PORT=3005
MONGO_URI=mongodb://127.0.0.1:27017/smartcanteen
ADMIN_PASSWORD=your_private_passcode
GST_RATE=0
OWNER_SUPPORT_PHONE=7891203120
CAFE_UPI_ID=9511365436@okbizaxis
```

### 3. Run Locally
```bash
# Seed menu (optional; backend also auto-seeds if database is empty)
npm run seed

# Start backend API & WebSocket server (Port 3005)
npm run dev

# Start Next.js frontend (Port 3000)
npm run ui:dev
```

### 4. Run Verification Suite
```bash
npm test
npm --prefix ui-system run build
```

---

## Project Structure

```text
luna-cafe-jaipur/
├── backend/
│   ├── config.js               # Env-backed GST, UPI ID & owner support config
│   ├── controllers/            # Auth, menu, order, status & table controllers
│   ├── data/lunaMenu.js        # 106-item Luna Cafe Jaipur menu catalog
│   ├── models/                 # Mongoose schemas (MenuItem, Order, SystemStatus)
│   ├── routes/                 # Express API routes
│   └── server.js               # Express + Socket.io server & auto-seeder
├── scripts/
│   ├── seed.js                 # Non-destructive menu seeder
│   └── test-system.js          # End-to-end API verification suite
├── ui-system/
│   ├── public/luna-upi-qr.jpg  # Official Luna Cafe Google Pay QR
│   └── src/                    # Next.js App Router pages & components
└── render.yaml                 # Render web service blueprint
```
