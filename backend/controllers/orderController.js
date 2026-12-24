/**
 * ORDER CONTROLLER
 * Creates, retrieves and updates orders.
 * SECURITY: every price and the GST amount are calculated on the server from the database.
 */

const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const { isValidObjectId } = require('../middlewares/validate');
const { GST_RATE } = require('../config');

const { ORDER_STATUSES, PAYMENT_STATUSES, PAYMENT_METHODS } = Order;
const MAX_ITEMS_PER_ORDER = 50;
const MAX_QTY_PER_ITEM = 50;

const round2 = (n) => Math.round(n * 100) / 100;

/**
 * Format an Order for API responses.
 * The customer's phone number is only included when explicitly requested (admin list).
 */
function formatOrder(o, { includePhone = false } = {}) {
  const out = {
    id: o._id,
    table_number: o.table_number,
    customer_name: o.customer_name || 'Guest',
    subtotal: o.subtotal ?? o.total_price,
    gst_amount: o.gst_amount ?? 0,
    total_price: o.total_price,
    payment_method: o.payment_method,
    payment_status: o.payment_status,
    upi_utr: o.upi_utr || '',
    order_status: o.order_status,
    created_at: o.created_at,
    updated_at: o.updated_at,
    items: o.items.map(i => ({
      menu_item_id: i.menu_item_id,
      name: i.name,
      quantity: i.quantity,
      price: i.price
    }))
  };
  if (includePhone) out.customer_phone = o.customer_phone || '';
  return out;
}

/**
 * POST /api/orders - Submit a new customer order.
 * Body: { table_number, items: [{ menu_item_id, quantity }], payment_method, customer_name?, customer_phone? }
 * Any "price" sent by the client is ignored.
 */
async function createOrder(req, res) {
  const { table_number, items, payment_method, customer_name, customer_phone, upi_utr } = req.body || {};

  // --- 1. Basic field validation ---
  if (!table_number || typeof table_number !== 'string' || table_number.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'table_number is required and must be a non-empty string' });
  }
  const rawTable = table_number.trim();
  const isTakeaway = /^(takeaway|outside)$/i.test(rawTable);
  if (!isTakeaway && !/^(?:[1-9]|10)$/.test(rawTable)) {
    return res.status(400).json({ success: false, error: 'table_number must be between 1 and 10, or Takeaway' });
  }
  const tableNumber = isTakeaway ? 'Takeaway' : rawTable;

  const cleanName = typeof customer_name === 'string' ? customer_name.trim().slice(0, 60) : '';
  if (!cleanName || cleanName.toLowerCase() === 'guest') {
    return res.status(400).json({ success: false, error: 'Customer name is required to place an order' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ success: false, error: 'items must be a non-empty array' });
  }
  if (items.length > MAX_ITEMS_PER_ORDER) {
    return res.status(400).json({ success: false, error: `An order can contain at most ${MAX_ITEMS_PER_ORDER} items` });
  }

  if (payment_method !== 'Online') {
    return res.status(400).json({ success: false, error: 'Only Online UPI QR payment is accepted' });
  }

  const cleanUtr = typeof upi_utr === 'string' ? upi_utr.trim().slice(0, 40) : '';
  if (!/^[a-zA-Z0-9_-]{4,40}$/.test(cleanUtr)) {
    return res.status(400).json({ success: false, error: 'Enter your UPI Transaction ID / Reference (at least 4 characters) after completing payment' });
  }

  // --- 2. Per-item structure validation (price is deliberately NOT read from the client) ---
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || typeof item !== 'object') {
      return res.status(400).json({ success: false, error: `items[${i}] must be an object` });
    }
    if (!isValidObjectId(item.menu_item_id)) {
      return res.status(400).json({ success: false, error: `items[${i}].menu_item_id is missing or invalid` });
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > MAX_QTY_PER_ITEM) {
      return res.status(400).json({ success: false, error: `items[${i}].quantity must be a whole number from 1 to ${MAX_QTY_PER_ITEM}` });
    }
  }

  // --- 3. Look up every item in the database ---
  const populatedItems = [];
  for (const item of items) {
    const menuDoc = await MenuItem.findById(item.menu_item_id);

    if (!menuDoc) {
      return res.status(404).json({ success: false, error: `Menu item not found: ${item.menu_item_id}` });
    }
    if (!menuDoc.in_stock) {
      return res.status(409).json({ success: false, error: `"${menuDoc.name}" is currently out of stock` });
    }

    const unitPrice = (menuDoc.is_flash_sale && Number.isFinite(menuDoc.flash_sale_price))
      ? menuDoc.flash_sale_price
      : menuDoc.price;
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return res.status(500).json({ success: false, error: `Price unavailable for "${menuDoc.name}"` });
    }

    populatedItems.push({
      menu_item_id: menuDoc._id,
      name: menuDoc.name,
      price: unitPrice,
      quantity: item.quantity
    });
  }

  // --- 4. Totals (server-side only; this is what Razorpay charges) ---
  const subtotal = round2(populatedItems.reduce((sum, i) => sum + i.price * i.quantity, 0));
  const gst_amount = round2(subtotal * GST_RATE);
  const total_price = round2(subtotal + gst_amount);

  const newOrder = new Order({
    table_number: tableNumber,
    customer_name: cleanName,
    customer_phone: (customer_phone && typeof customer_phone === 'string') ? customer_phone.trim().slice(0, 20) : '',
    subtotal,
    gst_amount,
    total_price,
    payment_method: 'Online',
    payment_status: 'Paid',
    upi_utr: cleanUtr,
    order_status: 'Pending',
    items: populatedItems
  });

  await newOrder.save();

  // Kitchen/admin alert. Phone numbers are never broadcast to other devices.
  if (req.io) req.io.emit('new_order', formatOrder(newOrder));

  res.status(201).json({ success: true, order_id: newOrder._id, order: formatOrder(newOrder) });
}

/**
 * GET /api/orders (admin only) - All orders, newest first. Includes phone numbers for staff.
 */
async function getAllOrders(req, res) {
  const filter = {};
  if (req.query.status) {
    if (!ORDER_STATUSES.includes(req.query.status)) {
      return res.status(400).json({ success: false, error: `Invalid status filter. Must be one of: ${ORDER_STATUSES.join(', ')}` });
    }
    filter.order_status = req.query.status;
  }

  const orders = await Order.find(filter).sort({ created_at: -1 });
  res.json(orders.map(o => formatOrder(o, { includePhone: true })));
}

/**
 * GET /api/orders/table/:tableNumber - Orders for a table (no phone numbers).
 */
async function getOrdersByTable(req, res) {
  const { tableNumber } = req.params;
  if (!tableNumber || tableNumber.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'Table number is required' });
  }

  const orders = await Order.find({ table_number: tableNumber.trim() }).sort({ created_at: -1 });
  res.json(orders.map(o => formatOrder(o)));
}

/**
 * POST/PATCH /api/orders/:id/status (admin only) - Update order status and/or payment status.
 */
async function updateOrderStatus(req, res) {
  const { id } = req.params;
  const { order_status, payment_status } = req.body || {};

  if (order_status === undefined && payment_status === undefined) {
    return res.status(400).json({ success: false, error: 'Provide at least one field: order_status, payment_status' });
  }

  const updates = {};

  if (order_status !== undefined) {
    if (!ORDER_STATUSES.includes(order_status)) {
      return res.status(400).json({ success: false, error: `order_status must be one of: ${ORDER_STATUSES.join(', ')}` });
    }
    updates.order_status = order_status;
  }

  if (payment_status !== undefined) {
    if (!PAYMENT_STATUSES.includes(payment_status)) {
      return res.status(400).json({ success: false, error: `payment_status must be one of: ${PAYMENT_STATUSES.join(', ')}` });
    }
    updates.payment_status = payment_status;
  }

  const updated = await Order.findByIdAndUpdate(id, updates, { returnDocument: 'after', runValidators: true });
  if (!updated) return res.status(404).json({ success: false, error: 'Order not found' });

  if (req.io) req.io.emit('order_updated', { id, ...updates, order: formatOrder(updated) });

  res.json({ success: true, order: formatOrder(updated) });
}

/**
 * POST /api/orders/batch - Fetch specific orders by ID (used by customers' own order history).
 */
async function getOrdersBatch(req, res) {
  const { ids } = req.body || {};
  if (!Array.isArray(ids)) {
    return res.status(400).json({ success: false, error: 'ids must be an array' });
  }

  const validIds = ids.filter(id => isValidObjectId(id)).slice(0, 100);

  const orders = await Order.find({ _id: { $in: validIds } }).sort({ created_at: -1 });
  res.json(orders.map(o => formatOrder(o)));
}

module.exports = {
  createOrder,
  getAllOrders,
  getOrdersByTable,
  updateOrderStatus,
  getOrdersBatch
};
