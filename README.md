<div align="center">

# ▲ Smart Canteen

**The high-performance smart canteen protocol.**

[![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://mongodb.com)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](#license)

[Website](#) · [Documentation](#) · [Architecture](#architecture) · [API Reference](#api-reference)

<br/>
<img src="./screenshots/hero-preview.png" width="100%" alt="Smart Canteen Interface Preview" style="border-radius: 8px; border: 1px solid #333;" />
</div>

<br/>

## About

**Smart Canteen** is a cloud-native, real-time institutional dining platform. Built to eliminate queue latency and order mismanagement, it provides a seamless bridge between hungry diners and high-output kitchens by converting manual paper tickets into an intelligent digital ecosystem.

Engineered with a focus on maximum concurrency, atomicity, and an elite developer experience.

---

## Features

### ✦ Real-Time Orchestration
- **Instant Sync:** Menu availability, order progression, and live tracking propagate with sub-100ms latency across thousands of clients via WebSocket connections.
- **Bi-Directional Bus:** Dedicated event gateway utilizing `Socket.io` ensures clients only receive required diffs instead of polling.

### ✦ Ecosystem Native
- **Cross-Platform:** Natively deployed as a Web App, Progressive Web App (PWA), Android application via Capacitor, and a Desktop Kiosk application via Electron.
- **Unified Engine:** A single Next.js UI monolith scales elegantly across all device forms.

### ✦ Enterprise-Grade Interfaces
- **Premium Design System:** High-contrast dark interfaces paired with 60fps hardware-accelerated Framer Motion animations.
- **Atomic Operations:** Strict Mongoose schemas and transactional writes guarantee that stock limits cannot be bypassed.

---

## Architecture

Smart Canteen operates on a decoupled event-driven architecture, optimizing for speed and payload size.

```mermaid
graph LR
    subgraph Clients
        C[Next.js Client]
        A[Admin Panel]
    end
    
    subgraph Core
        API[Express Engine]
        WS((Real-Time Gateway))
    end
    
    subgraph Infrastructure
        DB[(MongoDB)]
        Pay[Razorpay]
    end

    C -->|REST| API
    A -->|REST| API
    API <-->|State Mutate| DB
    API -->|HMAC| Pay
    
    API -.->|Inject Events| WS
    WS ==|Broadcast Diffs|==> C
    WS ==|Broadcast Diffs|==> A
```

---

## Tech Stack

We utilize a modern JavaScript-centric tech stack capable of cross-platform deployment and high concurrency.

**Frontend**
- **Framework:** Next.js 16 (App Router)
- **State & Interactivity:** React 19, Recharts
- **Styling:** Tailwind CSS v4, Framer Motion
- **Native Bridges:** Capacitor, Electron

**Backend**
- **Engine:** Node.js, Express.js v5
- **Real-Time:** Socket.io
- **Data Layer:** MongoDB via Mongoose 9.5
- **Payments:** Razorpay API

---

## Installation

### Prerequisites
Node.js 18.0.0+ and a MongoDB instance are required.

### 1. Setup Environment
Clone the repository and install dependencies across the monorepo:

```bash
git clone https://github.com/shaan/Smart Canteen.git
cd Smart Canteen

# Install core and backend dependencies
npm install

# Install frontend dependencies
cd ui-system && npm install && cd ..
```

Duplicate the `.env.example` file to create your environment configuration:
```bash
cp .env.example .env
```

### 2. Configure Environment Variables
Inside `.env`, define your database and payment keys:

```env
PORT=3005
MONGO_URI=mongodb://127.0.0.1:27017/smartcanteen
BASE_URL=http://localhost:3005

# Use 'mock' to bypass Razorpay during local development
RAZORPAY_KEY_ID=mock
RAZORPAY_KEY_SECRET=mock
```

### 3. Initialize & Boot
Seed the development database and launch the dual-server environment:

```bash
# Seed initial mock data
npm run seed

# Start the backend API & Real-Time Gateway (Port 3005)
npm run dev

# Start the Next.js Client (Port 3000)
npm run ui:dev
```

### Local Cafe Demo and Table QR Codes

- Open the customer start page at `http://localhost:3000`. Choose an available table, or scan a table's QR code with a phone camera.
- Open `http://localhost:3000/admin` for the demo POS. The demo passcode is `luna123`; use **Table QRs** to print codes for the 10 tables.
- QR codes use the address shown in the **Website URL** field. `localhost` only works on this computer; for a phone demo, run both servers on the same Wi-Fi and use the computer's LAN IP (or use your deployed HTTPS site URL). Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_API_URL` in `ui-system/.env.local` when needed.
- A table is unavailable while it has a cash order or a paid online order that has not been marked Completed in the POS. Unpaid online checkouts do not reserve a table.

---

## API Reference

A highly scalable RESTful API built on Express.js v5.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/menu` | Retrieve the active menu and stock status. |
| `POST` | `/api/orders` | Place a new order with atomic stock deduction. |
| `GET` | `/api/orders` | Retrieve order history with optional `?status` queries. |
| `PUT` | `/api/orders/:id/status` | Mutate order state. Triggers real-time broadcasts. |
| `POST` | `/api/payment/create` | Initialize a Razorpay payment intent. |
| `POST` | `/api/payment/verify` | Cryptographically verify a webhook signature. |
| `GET` | `/api/tables` | Fetch interactive table occupancy metrics. |

---

## Project Structure

A clean separation of concerns dictates the directory layout.

```text
smart-canteen/
├── backend/                  # Node.js + Express API
│   ├── controllers/          # Business logic handlers
│   ├── models/               # Mongoose schemas (MenuItem, Order)
│   └── server.js             # Main entry & Socket.io initialization
├── ui-system/                # Next.js Frontend Monolith
│   ├── src/app/              # Next.js App Router
│   └── src/components/       # Reusable React components & Framer animations
├── desktop/                  # Electron Application Wrappers
│   └── main.js               # Kiosk/Admin window manager
└── package.json              # Monorepo task orchestration
```

---

## Security Practices

Smart Canteen implements strict controls to prevent abuse and data leakage:

- **Payload Limitations:** Express middlewares restrict incoming JSON request bodies to `1mb` to prevent memory exhaustion attacks.
- **Cryptographic Verification:** Webhook payloads from Razorpay are exclusively validated via SHA256 HMAC signature verification to prevent spoofed payments.
- **Atomic State Transitions:** Modifying order status or inventory utilizes database-level transactions to eliminate race conditions during high-volume periods.

---

## Performance Optimizations

- **Server Components:** Leveraging the Next.js App Router aggressively reduces client-side JavaScript bundles, optimizing Time to Interactive (TTI).
- **Concurrent Rendering:** React 19 ensures the UI thread remains unblocked even during massive WebSocket broadcasts.
- **Zero-Runtime CSS:** Tailwind v4 guarantees sub-millisecond compilation and eliminates runtime CSS overhead.

---

## Deployment

**Backend (Render / Railway / Heroku)**
1. Connect the repository.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Inject `MONGO_URI` and `RAZORPAY` keys in the environment panel.

**Frontend (Vercel)**
1. Set Root Directory to `ui-system`.
2. Select Framework Preset: `Next.js`.
3. Add environment variable: `NEXT_PUBLIC_API_URL=https://your-backend-url.com`

---

## Roadmap

- [ ] **Predictive AI:** Suggest optimal side dishes based on historical cart associations.
- [ ] **QR Ordering:** Scan-to-table functionality that automatically injects location context.
- [ ] **Advanced Telemetry:** Admin dashboard exports and predictive inventory modeling.
- [ ] **Native Push:** Web-Push API integration for out-of-app order readiness notifications.

---

## Contributing

We welcome contributions to Smart Canteen. Please read our [contributing guidelines](#) before submitting a Pull Request.

1. Fork the repository.
2. Create your feature branch: `git checkout -b feature/NewFeature`
3. Commit your changes: `git commit -m 'Add NewFeature'`
4. Push to the branch: `git push origin feature/NewFeature`
5. Open a Pull Request.

---

## License

Smart Canteen is MIT licensed. See [`LICENSE`](LICENSE) for details.

<br/>
<div align="center">
  <p>Engineered by <a href="https://github.com/shaan">Shaan</a>.</p>
</div>
