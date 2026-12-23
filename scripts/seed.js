require('dotenv').config();
const mongoose = require('mongoose');
const MenuItem = require('../backend/models/MenuItem');
const Order = require('../backend/models/Order');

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

    const lunaMenuItems = [
      // ─── 1. BURGERS ──────────────────────────────────────────────
      { name: "Veg Burger", price: 50, category: "Burgers", rating: 4.5, prepTime: "10 mins", tags: ["Classic", "Value"], image_url: "/uploads/veg_burger.png" },
      { name: "Paneer Burger", price: 60, category: "Burgers", rating: 4.6, prepTime: "10 mins", tags: ["Protein", "Popular"], image_url: "/uploads/cheese_paneer_burger.png" },
      { name: "Cheese Burger", price: 70, category: "Burgers", rating: 4.7, prepTime: "10 mins", tags: ["Cheesy", "Bestseller"], image_url: "/uploads/cheese_burger.png" },
      { name: "Double Tikki Burger", price: 70, category: "Burgers", rating: 4.6, prepTime: "12 mins", tags: ["Crispy", "Filling"], image_url: "/uploads/cheesy_veg_burger.png" },
      { name: "Double Cheese Burger", price: 80, category: "Burgers", rating: 4.8, prepTime: "12 mins", tags: ["Extra Cheesy", "Must Try"], image_url: "/uploads/cheese_burger.png" },
      { name: "Cheese Paneer Burger", price: 90, category: "Burgers", rating: 4.9, prepTime: "12 mins", tags: ["Chef's Special", "Loaded"], image_url: "/uploads/cheese_paneer_burger.png" },

      // ─── 2. SANDWICHES ───────────────────────────────────────────
      { name: "Vegetable Sandwich", price: 60, category: "Sandwiches", rating: 4.4, prepTime: "8 mins", tags: ["Healthy", "Fresh"], image_url: "/uploads/veg_sandwich.png" },
      { name: "Corn Sandwich", price: 70, category: "Sandwiches", rating: 4.5, prepTime: "8 mins", tags: ["Sweet Corn", "Crispy"], image_url: "/uploads/bombay_sandwich.png" },
      { name: "Paneer Sandwich", price: 80, category: "Sandwiches", rating: 4.7, prepTime: "10 mins", tags: ["Fresh Paneer", "Popular"], image_url: "/uploads/bombay_sandwich.png" },
      { name: "Cheese Sandwich", price: 90, category: "Sandwiches", rating: 4.7, prepTime: "10 mins", tags: ["Cheesy Melt", "Bestseller"], image_url: "/uploads/bombay_sandwich.png" },
      { name: "Cheese Paneer Sandwich", price: 99, category: "Sandwiches", rating: 4.8, prepTime: "10 mins", tags: ["Loaded", "Popular"], image_url: "/uploads/bombay_sandwich.png" },
      { name: "Special Loaded Sandwich", price: 119, category: "Sandwiches", rating: 4.8, prepTime: "12 mins", tags: ["Double Layered", "Supreme"], image_url: "/uploads/luna_special_sandwich.png" },
      { name: "Special Luna Sandwich", price: 150, category: "Sandwiches", rating: 4.9, prepTime: "15 mins", tags: ["Signature", "House Special", "Must Try"], image_url: "/uploads/luna_special_sandwich.png" },

      // ─── 3. PIZZA ────────────────────────────────────────────────
      { name: "Classic Margarita Pizza", price: 120, category: "Pizza", rating: 4.5, prepTime: "15 mins", tags: ["Classic", "100% Mozzarella"], image_url: "/uploads/classic_margarita.png" },
      { name: "Onion Pizza", price: 130, category: "Pizza", rating: 4.4, prepTime: "15 mins", tags: ["Crisp Onion", "Single Topping"], image_url: "/uploads/veg_pizza.png" },
      { name: "Capsicum Pizza", price: 140, category: "Pizza", rating: 4.4, prepTime: "15 mins", tags: ["Fresh Capsicum", "Crunchy"], image_url: "/uploads/veg_pizza.png" },
      { name: "OTC Pizza (Onion Tomato Capsicum)", price: 150, category: "Pizza", rating: 4.7, prepTime: "15 mins", tags: ["Trio Veggies", "Popular"], image_url: "/uploads/veg_pizza.png" },
      { name: "Fire Eater Pizza", price: 150, category: "Pizza", rating: 4.6, prepTime: "15 mins", tags: ["Spicy Chillies", "Hot"], image_url: "/uploads/veg_pizza.png" },
      { name: "Golden Delight Pizza", price: 190, category: "Pizza", rating: 4.7, prepTime: "18 mins", tags: ["Golden Corn", "Cheesy"], image_url: "/uploads/veg_pizza.png" },
      { name: "Peppy Paneer Pizza", price: 199, category: "Pizza", rating: 4.8, prepTime: "18 mins", tags: ["Paneer Chunks", "Crisp Veggies"], image_url: "/uploads/paneer_pizza.png" },
      { name: "Indian Tandoori Pizza", price: 219, category: "Pizza", rating: 4.8, prepTime: "18 mins", tags: ["Tandoori Sauce", "Smoky"], image_url: "/uploads/paneer_pizza.png" },
      { name: "Paneer Pizza", price: 230, category: "Pizza", rating: 4.8, prepTime: "18 mins", tags: ["Loaded Paneer", "Bestseller"], image_url: "/uploads/paneer_pizza.png" },
      { name: "Sweet Corn + Paneer Pizza", price: 230, category: "Pizza", rating: 4.7, prepTime: "18 mins", tags: ["Corn & Paneer", "Favorite"], image_url: "/uploads/paneer_pizza.png" },
      { name: "Peri Peri Paneer Pizza", price: 250, category: "Pizza", rating: 4.8, prepTime: "20 mins", tags: ["Peri Peri Spice", "Bold Flavor"], image_url: "/uploads/paneer_pizza.png" },
      { name: "Garlic Pizza", price: 270, category: "Pizza", rating: 4.7, prepTime: "20 mins", tags: ["Roast Garlic", "Aromatic"], image_url: "/uploads/veg_pizza.png" },
      { name: "Paneer Tikka Pizza", price: 270, category: "Pizza", rating: 4.9, prepTime: "20 mins", tags: ["Marinated Tikka", "Chef Choice"], image_url: "/uploads/paneer_pizza.png" },
      { name: "Luna Special Pizza", price: 299, category: "Pizza", rating: 5.0, prepTime: "22 mins", tags: ["Signature", "Everything Loaded", "House Best"], image_url: "/uploads/luna_special_pizza.png" },

      // ─── 4. MOMOS ────────────────────────────────────────────────
      { name: "Steam Momos", price: 60, category: "Momos", rating: 4.6, prepTime: "10 mins", tags: ["Steamed", "Spicy Chutney"], image_url: "/uploads/steam_momos.png" },
      { name: "Fried Momos", price: 70, category: "Momos", rating: 4.6, prepTime: "12 mins", tags: ["Crispy", "Golden"], image_url: "/uploads/steam_momos.png" },
      { name: "Gravy Momos", price: 100, category: "Momos", rating: 4.7, prepTime: "12 mins", tags: ["Rich Gravy", "Popular"], image_url: "/uploads/paneer_momos.png" },
      { name: "Paneer Momos", price: 110, category: "Momos", rating: 4.8, prepTime: "12 mins", tags: ["Paneer Filling", "Protein"], image_url: "/uploads/paneer_momos.png" },
      { name: "Tandoori Momos", price: 110, category: "Momos", rating: 4.8, prepTime: "15 mins", tags: ["Tandoori Marinated", "Smoky"], image_url: "/uploads/paneer_momos.png" },
      { name: "Afghani Momos", price: 110, category: "Momos", rating: 4.8, prepTime: "15 mins", tags: ["Creamy Malai", "Rich"], image_url: "/uploads/paneer_momos.png" },
      { name: "Kurkure Momos", price: 110, category: "Momos", rating: 4.9, prepTime: "15 mins", tags: ["Super Crunchy", "Bestseller"], image_url: "/uploads/kurkure_momos.png" },

      // ─── 5. WRAPS & ROLLS ────────────────────────────────────────
      { name: "Veg Wrap", price: 70, category: "Wraps & Rolls", rating: 4.4, prepTime: "8 mins", tags: ["Crispy Veggies", "Tangy Sauce"], image_url: "/uploads/veg_wrap.png" },
      { name: "Paneer Wrap", price: 80, category: "Wraps & Rolls", rating: 4.6, prepTime: "10 mins", tags: ["Paneer Cubes", "Popular"], image_url: "/uploads/paneer_wrap.png" },
      { name: "Cheese Wrap", price: 90, category: "Wraps & Rolls", rating: 4.6, prepTime: "10 mins", tags: ["Cheesy Sauce", "Quick Bite"], image_url: "/uploads/veg_wrap.png" },
      { name: "Cheese Sweet Corn Wrap", price: 100, category: "Wraps & Rolls", rating: 4.7, prepTime: "10 mins", tags: ["Corn & Cheese"], image_url: "/uploads/veg_wrap.png" },
      { name: "Cheese Paneer Wrap", price: 110, category: "Wraps & Rolls", rating: 4.8, prepTime: "12 mins", tags: ["Double Goodness", "Filling"], image_url: "/uploads/paneer_wrap.png" },
      { name: "Cheese Paneer Sweet Corn Wrap", price: 120, category: "Wraps & Rolls", rating: 4.9, prepTime: "12 mins", tags: ["Ultimate Wrap", "Loaded"], image_url: "/uploads/paneer_wrap.png" },
      { name: "Veg Roll", price: 60, category: "Wraps & Rolls", rating: 4.3, prepTime: "8 mins", tags: ["Kolkata Style", "Street Food"], image_url: "/uploads/veg_roll.png" },
      { name: "Cheese Roll", price: 70, category: "Wraps & Rolls", rating: 4.5, prepTime: "8 mins", tags: ["Cheesy Center"], image_url: "/uploads/veg_roll.png" },
      { name: "Paneer Roll", price: 80, category: "Wraps & Rolls", rating: 4.6, prepTime: "10 mins", tags: ["Tossed Paneer"], image_url: "/uploads/paneer_roll.png" },
      { name: "Cheese Paneer Roll", price: 90, category: "Wraps & Rolls", rating: 4.7, prepTime: "10 mins", tags: ["Bestseller Roll"], image_url: "/uploads/schezwan_roll.png" },
      { name: "Veg Spring Roll", price: 70, category: "Wraps & Rolls", rating: 4.5, prepTime: "10 mins", tags: ["Crisp Asian", "Chilli Dip"], image_url: "/uploads/cheese_spring_roll.png" },
      { name: "Paneer Spring Roll", price: 99, category: "Wraps & Rolls", rating: 4.7, prepTime: "12 mins", tags: ["Paneer Stuffing", "Crispy"], image_url: "/uploads/cheese_spring_roll.png" },

      // ─── 6. FRIES & PATTIES ──────────────────────────────────────
      { name: "Salted Fries", price: 70, category: "Fries & Patties", rating: 4.4, prepTime: "6 mins", tags: ["Golden Fried", "Sea Salt"], image_url: "/uploads/salted_fries.png" },
      { name: "Peri Peri Fries", price: 90, category: "Fries & Patties", rating: 4.8, prepTime: "6 mins", tags: ["Fiery Dust", "Bestseller"], image_url: "/uploads/peri_peri_fries.png" },
      { name: "Cheese Fries", price: 99, category: "Fries & Patties", rating: 4.7, prepTime: "8 mins", tags: ["Liquid Cheese", "Must Try"], image_url: "/uploads/peri_peri_fries.png" },
      { name: "Aloo Patties", price: 20, category: "Fries & Patties", rating: 4.4, prepTime: "5 mins", tags: ["Puff Pastry", "Budget Best"], image_url: "/uploads/aloo_patties.png" },
      { name: "Masala Patties", price: 25, category: "Fries & Patties", rating: 4.5, prepTime: "5 mins", tags: ["Spiced Potato", "Jaipur Special"], image_url: "/uploads/aloo_patties.png" },
      { name: "Cheese Patties", price: 30, category: "Fries & Patties", rating: 4.6, prepTime: "5 mins", tags: ["Warm Cheese Puff"], image_url: "/uploads/aloo_patties.png" },
      { name: "Paneer Patties", price: 30, category: "Fries & Patties", rating: 4.6, prepTime: "5 mins", tags: ["Paneer Filling"], image_url: "/uploads/aloo_patties.png" },
      { name: "Luna Special Patties", price: 49, category: "Fries & Patties", rating: 4.9, prepTime: "7 mins", tags: ["Loaded Paneer & Cheese", "Signature"], image_url: "/uploads/aloo_patties.png" },

      // ─── 7. GARLIC BREAD & BREAD PIZZA ──────────────────────────
      { name: "Cheese Garlic Bread", price: 90, category: "Garlic Bread", rating: 4.7, prepTime: "10 mins", tags: ["Toasted Herb Garlic", "Melted Cheese"], image_url: "/uploads/cheese_garlic_bread.png" },
      { name: "Chilli Cheese Garlic Bread", price: 120, category: "Garlic Bread", rating: 4.7, prepTime: "10 mins", tags: ["Green Chillies", "Spicy Cheesy"], image_url: "/uploads/cheese_garlic_bread.png" },
      { name: "Stuffed Garlic Paneer + Sweet Corn", price: 149, category: "Garlic Bread", rating: 4.9, prepTime: "12 mins", tags: ["Stuffed Loaf", "Cheesy Core"], image_url: "/uploads/cheese_garlic_bread.png" },
      { name: "Bread Pizza (2 Pcs)", price: 99, category: "Garlic Bread", rating: 4.6, prepTime: "10 mins", tags: ["Cafeteria Nostalgia", "Veg Toppings"], image_url: "/uploads/cheese_garlic_bread.png" },
      { name: "Cheese Paneer Bread Pizza (2 Pcs)", price: 149, category: "Garlic Bread", rating: 4.8, prepTime: "12 mins", tags: ["Double Cheese & Paneer"], image_url: "/uploads/cheese_garlic_bread.png" },

      // ─── 8. SHAKES & BEVERAGES ──────────────────────────────────
      { name: "Cold Coffee", price: 70, category: "Beverages", rating: 4.8, prepTime: "5 mins", tags: ["Chilled Brew", "Bestseller"], image_url: "/uploads/cold_coffee_shake.png" },
      { name: "Chocolate Shake", price: 80, category: "Beverages", rating: 4.7, prepTime: "5 mins", tags: ["Dutch Cocoa", "Rich"], image_url: "/uploads/chocolate_shake.png" },
      { name: "Vanilla Shake", price: 60, category: "Beverages", rating: 4.5, prepTime: "5 mins", tags: ["Classic Vanilla", "Smooth"], image_url: "/uploads/cold_coffee_shake.png" },
      { name: "Butter Scotch Shake", price: 80, category: "Beverages", rating: 4.6, prepTime: "5 mins", tags: ["Crunchy Praline", "Caramel"], image_url: "/uploads/cold_coffee_shake.png" },
      { name: "Kitkat Shake", price: 80, category: "Beverages", rating: 4.8, prepTime: "5 mins", tags: ["Crushed Kitkat", "Chocolate Swirl"], image_url: "/uploads/chocolate_shake.png" },
      { name: "Oreo Shake", price: 80, category: "Beverages", rating: 4.9, prepTime: "5 mins", tags: ["Oreo Cookies & Cream"], image_url: "/uploads/chocolate_shake.png" },
      { name: "Pineapple Shake", price: 90, category: "Beverages", rating: 4.5, prepTime: "5 mins", tags: ["Tropical Pineapple", "Fruity"], image_url: "/uploads/cold_coffee_shake.png" },
      { name: "Regular Tea", price: 15, category: "Beverages", rating: 4.7, prepTime: "4 mins", tags: ["Ginger Cardamom", "Daily Essential"], image_url: "/uploads/masala_chai.png" },
      { name: "Kulhad Tea", price: 25, category: "Beverages", rating: 4.9, prepTime: "5 mins", tags: ["Earthen Clay Cup", "Smoky Kulhad"], image_url: "/uploads/masala_tea.png" },
      { name: "Special Tea", price: 30, category: "Beverages", rating: 4.8, prepTime: "5 mins", tags: ["Elaichi Saffron Infusion"], image_url: "/uploads/masala_tea.png" },
      { name: "Hot Coffee", price: 30, category: "Beverages", rating: 4.6, prepTime: "5 mins", tags: ["Steamed Milk Froth"], image_url: "/uploads/hot_coffee.png" },
      { name: "Chhach (Buttermilk)", price: 20, category: "Beverages", rating: 4.7, prepTime: "2 mins", tags: ["Roasted Cumin", "Digestive"], image_url: "/uploads/cold_coffee_shake.png" },

      // ─── 9. CHINESE, MAGGI & STARTERS ───────────────────────────
      { name: "Veg Maggi", price: 50, category: "Chinese & Maggi", rating: 4.6, prepTime: "7 mins", tags: ["Noodles & Veggies", "Comfort Food"], image_url: "/uploads/veg_maggi.png" },
      { name: "Masala Maggi", price: 60, category: "Chinese & Maggi", rating: 4.7, prepTime: "7 mins", tags: ["Extra Spiced Masala"], image_url: "/uploads/veg_maggi.png" },
      { name: "Cheese Maggi", price: 70, category: "Chinese & Maggi", rating: 4.8, prepTime: "8 mins", tags: ["Gratin Cheese", "Creamy"], image_url: "/uploads/cheese_paneer_maggi.png" },
      { name: "Cheese Paneer Maggi", price: 80, category: "Chinese & Maggi", rating: 4.9, prepTime: "10 mins", tags: ["Loaded Paneer & Cheese", "Top Favorite"], image_url: "/uploads/cheese_paneer_maggi.png" },
      { name: "Chilli Potato", price: 99, category: "Chinese & Maggi", rating: 4.7, prepTime: "12 mins", tags: ["Crisp Fries in Indo-Chinese Gravy/Dry"], image_url: "/uploads/chilli_potato.png" },
      { name: "Honey Chilli Potato", price: 120, category: "Chinese & Maggi", rating: 4.9, prepTime: "12 mins", tags: ["Sweet Honey & Sesame", "Bestseller"], image_url: "/uploads/honey_chilli_potato.png" },
      { name: "Veg Chowmein", price: 50, category: "Chinese & Maggi", rating: 4.5, prepTime: "10 mins", tags: ["Wok Tossed Noodles", "Street Favorite"], image_url: "/uploads/veg_chowmein.png" },
      { name: "Schezwan Chowmein", price: 60, category: "Chinese & Maggi", rating: 4.7, prepTime: "10 mins", tags: ["Fiery Schezwan Sauce"], image_url: "/uploads/schezwan_chowmein.png" },
      { name: "Chilli Garlic Chowmein", price: 70, category: "Chinese & Maggi", rating: 4.7, prepTime: "10 mins", tags: ["Aromatic Garlic & Chillies"], image_url: "/uploads/veg_hakka_noodles.png" },
      { name: "Paneer Masala Chowmein", price: 80, category: "Chinese & Maggi", rating: 4.8, prepTime: "12 mins", tags: ["Golden Fried Paneer Cubes"], image_url: "/uploads/veg_chowmein.png" },

      // ─── 10. MAIN COURSE (SABJI, ROTI & PARATHA) ────────────────
      { name: "Matar Paneer", price: 220, category: "Main Course", rating: 4.7, prepTime: "15 mins", tags: ["Green Peas & Cottage Cheese", "Rich Curry"], image_url: "/uploads/paneer_rice_bowl.png" },
      { name: "Shahi Paneer", price: 260, category: "Main Course", rating: 4.9, prepTime: "15 mins", tags: ["Cashew Tomato Gravy", "Royal Classic"], image_url: "/uploads/paneer_rice_bowl.png" },
      { name: "Kadhai Paneer", price: 250, category: "Main Course", rating: 4.8, prepTime: "15 mins", tags: ["Bell Peppers & Fresh Ground Spices"], image_url: "/uploads/paneer_rice_bowl.png" },
      { name: "Mix Veg", price: 200, category: "Main Course", rating: 4.5, prepTime: "15 mins", tags: ["Seasonal Garden Veggies"], image_url: "/uploads/veg_thali.png" },
      { name: "Sev Bhaji", price: 150, category: "Main Course", rating: 4.6, prepTime: "12 mins", tags: ["Spiced Gram Flour Sev", "Rajasthani Touch"], image_url: "/uploads/veg_thali.png" },
      { name: "Sev Tamatar", price: 150, category: "Main Course", rating: 4.7, prepTime: "12 mins", tags: ["Tangy Tomato Gravy & Crispy Sev"], image_url: "/uploads/veg_thali.png" },
      { name: "Dal Tadka", price: 150, category: "Main Course", rating: 4.8, prepTime: "12 mins", tags: ["Yellow Lentils", "Desi Ghee Jeera Tadka"], image_url: "/uploads/dal_khichdi.png" },
      { name: "Dal Fry", price: 140, category: "Main Course", rating: 4.6, prepTime: "12 mins", tags: ["Homestyle Tempered Dal"], image_url: "/uploads/dal_khichdi.png" },
      { name: "Dal Makhani", price: 160, category: "Main Course", rating: 4.9, prepTime: "18 mins", tags: ["Slow Simmered Black Lentils", "Butter Cream"], image_url: "/uploads/dal_khichdi.png" },
      { name: "Sada Dal", price: 120, category: "Main Course", rating: 4.4, prepTime: "10 mins", tags: ["Simple Comfort Dal"], image_url: "/uploads/dal_khichdi.png" },
      { name: "Sada Roti", price: 12, category: "Main Course", rating: 4.5, prepTime: "3 mins", tags: ["Whole Wheat Tawa Roti"], image_url: "/uploads/veg_thali.png" },
      { name: "Butter Roti", price: 15, category: "Main Course", rating: 4.7, prepTime: "3 mins", tags: ["Amul Butter Basted Roti"], image_url: "/uploads/veg_thali.png" },
      { name: "Plain Paratha", price: 40, category: "Main Course", rating: 4.4, prepTime: "8 mins", tags: ["Flaky Layered Tawa Paratha"], image_url: "/uploads/veg_thali.png" },
      { name: "Aloo Paratha", price: 50, category: "Main Course", rating: 4.8, prepTime: "10 mins", tags: ["Spiced Potato Stuffed", "Breakfast Favorite"], image_url: "/uploads/veg_thali.png" },
      { name: "Gobhi Paratha", price: 50, category: "Main Course", rating: 4.6, prepTime: "10 mins", tags: ["Grated Cauliflower Stuffed"], image_url: "/uploads/veg_thali.png" },
      { name: "Pyaz Paratha", price: 50, category: "Main Course", rating: 4.6, prepTime: "10 mins", tags: ["Crunchy Onion & Green Chillies"], image_url: "/uploads/veg_thali.png" },
      { name: "Paneer Paratha", price: 70, category: "Main Course", rating: 4.9, prepTime: "12 mins", tags: ["Fresh Grated Paneer", "Heavy Breakfast"], image_url: "/uploads/veg_thali.png" },
      { name: "Boondi Rayeta", price: 70, category: "Main Course", rating: 4.6, prepTime: "5 mins", tags: ["Whipped Curd & Spiced Boondi"], image_url: "/uploads/cold_coffee_shake.png" },
      { name: "Veg Rayeta", price: 99, category: "Main Course", rating: 4.7, prepTime: "5 mins", tags: ["Diced Cucumber, Onion & Tomato Curd"], image_url: "/uploads/cold_coffee_shake.png" },

      // ─── 11. BIRYANI & THALIS (MEALS) ───────────────────────────
      { name: "Veg Biryani", price: 80, category: "Biryani & Meals", rating: 4.6, prepTime: "15 mins", tags: ["Aromatic Basmati Rice", "Vegetables"], image_url: "/uploads/veg_biryani.png" },
      { name: "Paneer Biryani", price: 90, category: "Biryani & Meals", rating: 4.8, prepTime: "15 mins", tags: ["Fragrant Dum Biryani with Paneer"], image_url: "/uploads/paneer_biryani.png" },
      { name: "Paneer Tikka Biryani", price: 110, category: "Biryani & Meals", rating: 4.9, prepTime: "18 mins", tags: ["Smoky Tikka Spices", "Chef Choice"], image_url: "/uploads/paneer_biryani.png" },
      { name: "Veg + Paneer + Soya Biryani", price: 149, category: "Biryani & Meals", rating: 4.9, prepTime: "18 mins", tags: ["High Protein", "Supreme Biryani"], image_url: "/uploads/veg_biryani.png" },
      { name: "Sada Thali", price: 90, category: "Biryani & Meals", rating: 4.7, prepTime: "12 mins", tags: ["2 Sabji + Steamed Rice + 4 Rotis", "Complete Meal"], image_url: "/uploads/veg_thali.png" },
      { name: "Special Luna Thali", price: 199, category: "Biryani & Meals", rating: 5.0, prepTime: "15 mins", tags: ["Dal + Matar Paneer + Rayeta + Rice + 4 Butter Rotis", "Grand Feast"], image_url: "/uploads/veg_thali.png" }
    ];

    await MenuItem.insertMany(lunaMenuItems);
    console.log(`✓ SUCCESS: Luna Cafe Jaipur menu seeded with ${lunaMenuItems.length} items!`);
    await mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error seeding Luna Cafe menu:', err.message);
    process.exit(1);
  });
