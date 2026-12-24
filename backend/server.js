/**
 * LUNA CAFE JAIPUR BACKEND SERVER
 * Entry point for the Node.js / Express backend.
 * Handles API routes, MongoDB connection, and Socket.io real-time communication.
 */

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');

// --- Route Imports ---
const menuRoutes = require('./routes/menuRoutes');
const orderRoutes = require('./routes/orderRoutes');
const statusRoutes = require('./routes/statusRoutes');
const authRoutes = require('./routes/authRoutes');
const { requireAdmin } = require('./controllers/authController');
const { GST_RATE, OWNER_SUPPORT_PHONE, CAFE_UPI_ID, CAFE_NAME } = require('./config');
const paymentRoutes = require('./routes/paymentRoutes');
const tableController = require('./controllers/tableController');
const asyncHandler = require('./middlewares/asyncHandler');

// --- Middleware Imports ---
const errorHandler = require('./middlewares/errorHandler');

// --- Configuration ---
const PORT = process.env.PORT || 3005;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartcanteen';

// --- App & Socket.io Setup ---
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // Allow all origins for development; in production, this should be restricted.
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// ─── Global Middleware ──────────────────────────────────────

app.use(cors());

// Body parsing with size limits to prevent abuse (DDoS / Memory exhaustion)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Serve uploaded images from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Socket.io Injection Middleware
 * This attaches the 'io' instance to the request object.
 * It allows our controllers to emit real-time events (like 'new_order')
 * without having to import the io instance everywhere.
 */
app.use((req, res, next) => {
  req.io = io;
  next();
});

// ─── API Routes ─────────────────────────────────────────────

// Staff-only writes: GET is public, POST/PUT/DELETE require admin login.
app.use('/api/menu', (req, res, next) => (req.method === 'GET' ? next() : requireAdmin(req, res, next)));
app.use('/api/menu', menuRoutes);         // Menu items, categories, and stock
app.use('/api/orders', orderRoutes);       // Order placement and history
app.use('/api/auth', authRoutes);          // Staff login / logout
// Kitchen status can only be changed by staff; reading it is public.
app.use('/api/status', (req, res, next) => (req.method === 'GET' ? next() : requireAdmin(req, res, next)));
app.use('/api/status', statusRoutes);       // Kitchen & Canteen status
app.use('/api/payment', paymentRoutes);     // Razorpay integration & verification

// Public settings the customer app needs (e.g. GST rate, owner support phone, UPI ID)
app.get('/api/config', (req, res) => res.json({
  gst_rate: GST_RATE,
  owner_support_phone: OWNER_SUPPORT_PHONE,
  upi_id: CAFE_UPI_ID,
  cafe_name: CAFE_NAME
}));

// Table occupancy tracking (mapped in the interactive UI)
app.get('/api/tables', asyncHandler(tableController.getTableStatuses));

// ─── Fallback & Informational Routes ────────────────────────

app.get('/admin', (req, res) => {
  res.status(404).json({ success: false, error: 'Admin frontend is served at http://localhost:3000/admin' });
});

app.get('/', (req, res) => {
  res.json({
    name: 'Luna Cafe Jaipur API',
    version: '1.0.0',
    status: 'running',
    endpoints: ['/api/menu', '/api/orders', '/api/status', '/api/payment']
  });
});

// Catch-all: any undefined route returns a clean 404 JSON response
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

// ─── Global Error Handler (must be LAST middleware) ─────────
// This catches all errors from controllers and other middlewares.
app.use(errorHandler);

// ─── Socket.io Connection Handling ──────────────────────────
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// ─── Process-Level Crash Prevention ─────────────────────────
// These prevent the server from crashing on unexpected errors.

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
});

// ─── Database Connection & Server Start ─────────────────────
mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log(`✓ Connected to MongoDB at ${MONGO_URI}`);
    try {
      const MenuItem = require('./models/MenuItem');
      if ((await MenuItem.countDocuments()) === 0) {
        const lunaMenuItems = require('./data/lunaMenu');
        await MenuItem.insertMany(lunaMenuItems);
        console.log(`✓ Auto-seeded ${lunaMenuItems.length} Luna Cafe menu items`);
      }
    } catch (seedErr) {
      console.error('✗ Auto-seed warning:', seedErr.message);
    }
    server.listen(PORT, () => {
      console.log(`✓ Server running on http://localhost:${PORT}`);
      console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  })
  .catch(err => {
    console.error('✗ MongoDB connection error:', err.message);
    process.exit(1);
  });
