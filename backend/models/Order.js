const mongoose = require('mongoose');

// --- Order Item (embedded sub-document) ---
const orderItemSchema = new mongoose.Schema({
  menu_item_id: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 }
});

// --- Order ---
const ORDER_STATUSES = ['Pending', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
const PAYMENT_METHODS = ['Online', 'Cash'];
const PAYMENT_STATUSES = ['Pending', 'Paid'];

const orderSchema = new mongoose.Schema({
  table_number: {
    type: String,
    required: [true, 'Table number is required'],
    index: true     // indexed for fast per-table lookups
  },
  customer_name: {
    type: String,
    default: 'Guest',
    trim: true
  },
  customer_phone: {
    type: String,
    default: '',
    trim: true
  },
  items: {
    type: [orderItemSchema],
    validate: [arr => arr.length > 0, 'Order must contain at least one item']
  },
  subtotal: { type: Number, default: 0, min: 0 },
  gst_amount: { type: Number, default: 0, min: 0 },
  total_price: {
    type: Number,
    required: true,
    min: 0
  },
  payment_method: {
    type: String,
    required: true,
    enum: { values: PAYMENT_METHODS, message: 'Payment method must be Online or Cash' }
  },
  payment_status: {
    type: String,
    default: 'Pending',
    enum: { values: PAYMENT_STATUSES, message: 'Payment status must be Pending or Paid' }
  },
  order_status: {
    type: String,
    default: 'Pending',
    enum: { values: ORDER_STATUSES, message: 'Order status must be Pending, Preparing, Ready, Completed or Cancelled' }
  },
  // UPI / Online payment tracking
  upi_utr: { type: String, default: '', trim: true },
  razorpay_order_id: { type: String, default: null },
  razorpay_payment_id: { type: String, default: null }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Export the model and the enums for reuse in controllers
const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
