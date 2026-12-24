// Shared server settings (read from backend/.env or environment)
// GST_RATE: 0 = no GST (default), 0.05 = 5%. Set only after the owner confirms GST registration.
const GST_RATE = Math.max(0, Math.min(1, Number(process.env.GST_RATE) || 0));
const OWNER_SUPPORT_PHONE = (process.env.OWNER_SUPPORT_PHONE || '7891203120').trim();
const CAFE_UPI_ID = (process.env.CAFE_UPI_ID || '9511365436@okbizaxis').trim();
const CAFE_NAME = (process.env.CAFE_NAME || 'Luna Cafe').trim();
const CAFE_CITY = (process.env.CAFE_CITY || 'Jaipur').trim();

module.exports = { GST_RATE, OWNER_SUPPORT_PHONE, CAFE_UPI_ID, CAFE_NAME, CAFE_CITY };
