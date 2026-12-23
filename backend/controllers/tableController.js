const Order = require('../models/Order');

/**
 * GET /api/tables
 * 
 * Returns status of all tables based on active orders.
 * A table stays occupied until all of its orders are completed.
 */
async function getTableStatuses(req, res) {
  // Define total number of tables (matching frontend)
  const totalTables = 10;
  
  // Find tables with active orders
  const activeOrders = await Order.find({
    order_status: { $nin: ['Completed', 'Cancelled'] },
    $or: [{ payment_method: 'Cash' }, { payment_status: 'Paid' }]
  }).distinct('table_number');

  const tables = [];
  for (let i = 1; i <= totalTables; i++) {
    const tableId = i.toString();
    tables.push({
      id: tableId,
      status: activeOrders.includes(tableId) ? 'occupied' : 'available'
    });
  }

  res.json(tables);
}

module.exports = { getTableStatuses };
