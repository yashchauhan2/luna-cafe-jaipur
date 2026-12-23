const MenuItem = require('../models/MenuItem');

const VALID_CATEGORIES = [
  'Burgers',
  'Sandwiches',
  'Pizza',
  'Momos',
  'Wraps & Rolls',
  'Fries & Patties',
  'Garlic Bread',
  'Beverages',
  'Chinese & Maggi',
  'Main Course',
  'Biryani & Meals',
  // Legacy aliases kept for backwards compatibility
  'Meals',
  'Fast Food',
  'Healthy',
  'Snacks',
  'Drinks'
];

/**
 * Format a Mongoose MenuItem document into a clean API response object.
 */
function formatMenuItem(item) {
  return {
    id: item._id,
    name: item.name,
    price: item.price,
    category: item.category,
    image_url: item.image_url,
    in_stock: item.in_stock ? 1 : 0,
    is_flash_sale: item.is_flash_sale || false,
    flash_sale_price: item.flash_sale_price || null,
    rating: item.rating ?? 4.5,
    prepTime: item.prepTime || '12 mins',
    tags: Array.isArray(item.tags) ? item.tags : []
  };
}

// ─── Controllers ────────────────────────────────────────────
// All handlers are plain async functions. Errors propagate to the
// global errorHandler via asyncHandler (wired in routes).

/**
 * GET /api/menu — Fetch all menu items.
 */
async function getAllMenuItems(req, res) {
  const items = await MenuItem.find();
  res.json(items.map(formatMenuItem));
}

/**
 * POST /api/menu — Add a new menu item (with optional image upload).
 */
async function addMenuItem(req, res) {
  const { name, price, category } = req.body;

  // --- Input validation ---
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'Name is required and must be a non-empty string' });
  }
  if (name.trim().length > 100) {
    return res.status(400).json({ success: false, error: 'Name must be 100 characters or fewer' });
  }

  const parsedPrice = parseFloat(price);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return res.status(400).json({ success: false, error: 'Price must be a positive number' });
  }

  if (!category || !VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ success: false, error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  const image_url = req.file ? `/uploads/${req.file.filename}` : null;

  const newItem = new MenuItem({
    name: name.trim(),
    price: parsedPrice,
    category,
    image_url
  });
  await newItem.save();

  const formattedItem = formatMenuItem(newItem);
  if (req.io) req.io.emit('menu_item_added', formattedItem);

  res.status(201).json({ success: true, item: formattedItem });
}

/**
 * PUT /api/menu/:id — Edit a menu item's name, price, or category.
 */
async function editMenuItem(req, res) {
  const { id } = req.params;
  const { name, price, category } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'Name is required' });
  }
  if (name.trim().length > 100) {
    return res.status(400).json({ success: false, error: 'Name must be 100 characters or fewer' });
  }

  const parsedPrice = price !== undefined ? parseFloat(price) : undefined;
  if (parsedPrice !== undefined && (!Number.isFinite(parsedPrice) || parsedPrice <= 0)) {
    return res.status(400).json({ success: false, error: 'Price must be a positive number' });
  }

  if (!category || !VALID_CATEGORIES.includes(category)) {
    return res.status(400).json({ success: false, error: `Category must be one of: ${VALID_CATEGORIES.join(', ')}` });
  }

  const updated = await MenuItem.findByIdAndUpdate(
    id,
    { name: name.trim(), price: parsedPrice, category },
    { returnDocument: 'after', runValidators: true }
  );
  if (!updated) return res.status(404).json({ success: false, error: 'Menu item not found' });

  res.json({ success: true, item: formatMenuItem(updated) });
}

/**
 * DELETE /api/menu/:id — Remove a menu item.
 */
async function deleteMenuItem(req, res) {
  const { id } = req.params;
  const deleted = await MenuItem.findByIdAndDelete(id);
  if (!deleted) return res.status(404).json({ success: false, error: 'Menu item not found' });

  if (req.io) req.io.emit('menu_item_removed', id);
  res.json({ success: true });
}

/**
 * POST /api/menu/:id/stock — Toggle stock status for a menu item.
 */
async function toggleStock(req, res) {
  const { id } = req.params;
  const { in_stock } = req.body;

  if (in_stock === undefined || in_stock === null) {
    return res.status(400).json({ success: false, error: 'in_stock field is required (0 or 1)' });
  }

  const updated = await MenuItem.findByIdAndUpdate(id, { in_stock: !!in_stock }, { returnDocument: 'after' });
  if (!updated) return res.status(404).json({ success: false, error: 'Menu item not found' });

  if (req.io) req.io.emit('menu_updated', { id, in_stock: updated.in_stock ? 1 : 0 });
  res.json({ success: true });
}

/**
 * POST /api/menu/:id/flash-sale — Toggle flash sale for a menu item.
 */
async function toggleFlashSale(req, res) {
  const { id } = req.params;
  const { is_flash_sale, flash_sale_price } = req.body;

  if (is_flash_sale === undefined) {
    return res.status(400).json({ success: false, error: 'is_flash_sale field is required' });
  }

  if (is_flash_sale && flash_sale_price !== undefined && flash_sale_price !== null) {
    const parsed = parseFloat(flash_sale_price);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return res.status(400).json({ success: false, error: 'flash_sale_price must be a positive number' });
    }
  }

  const updated = await MenuItem.findByIdAndUpdate(
    id,
    { is_flash_sale: !!is_flash_sale, flash_sale_price: is_flash_sale ? flash_sale_price : null },
    { returnDocument: 'after' }
  );
  if (!updated) return res.status(404).json({ success: false, error: 'Menu item not found' });

  if (req.io) req.io.emit('flash_sale_updated', { id, is_flash_sale: updated.is_flash_sale, flash_sale_price: updated.flash_sale_price });
  res.json({ success: true });
}

module.exports = {
  getAllMenuItems,
  addMenuItem,
  editMenuItem,
  deleteMenuItem,
  toggleStock,
  toggleFlashSale
};
