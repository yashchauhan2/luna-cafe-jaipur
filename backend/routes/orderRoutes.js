const express = require('express');
const router = express.Router();
const asyncHandler = require('../middlewares/asyncHandler');
const { validateObjectId } = require('../middlewares/validate');
const { requireAdmin } = require('../controllers/authController');
const orderController = require('../controllers/orderController');

// GET  /api/orders                    - All orders (ADMIN ONLY, optional ?status=)
router.get('/', requireAdmin, asyncHandler(orderController.getAllOrders));

// POST /api/orders                    - Customer places an order (public)
router.post('/', asyncHandler(orderController.createOrder));

// GET  /api/orders/table/:tableNumber - Orders for a table (public, no phone numbers)
router.get('/table/:tableNumber', asyncHandler(orderController.getOrdersByTable));

// POST /api/orders/batch              - Customer's own order history (public, no phone numbers)
router.post('/batch', asyncHandler(orderController.getOrdersBatch));

// POST/PATCH /api/orders/:id/status   - Staff update (ADMIN ONLY)
router.post('/:id/status', requireAdmin, validateObjectId, asyncHandler(orderController.updateOrderStatus));
router.patch('/:id/status', requireAdmin, validateObjectId, asyncHandler(orderController.updateOrderStatus));

module.exports = router;
