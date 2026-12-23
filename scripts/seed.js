require('dotenv').config();
const mongoose = require('mongoose');
const MenuItem = require('../backend/models/MenuItem');
const Order = require('../backend/models/Order');
const lunaMenuItems = require('../backend/data/lunaMenu');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartcanteen';

/**
 * LUNA CAFE, JAIPUR — PRODUCTION MENU SEEDER
 * Extracted from physical menu cards for Luna Cafe, Jaipur.
 */

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Drop existing menu collection for clean refresh
    try {
      if (process.env.ALLOW_RESEED !== 'true' && (await MenuItem.countDocuments()) > 0) {
        console.log('Menu already has items. Seeding skipped so owner edits are kept. Set ALLOW_RESEED=true to overwrite.');
        process.exit(0);
      }
      await MenuItem.collection.drop().catch(() => {});
      console.log('Previous menu collection cleared.');
    } catch (e) {
      // Collection might not exist yet
    }

    await MenuItem.insertMany(lunaMenuItems);
    console.log(`✓ SUCCESS: Luna Cafe Jaipur menu seeded with ${lunaMenuItems.length} items!`);
    await mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error seeding Luna Cafe menu:', err.message);
    process.exit(1);
  });
