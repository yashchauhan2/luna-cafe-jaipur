// Shared server settings (read from backend/.env)
// GST_RATE: 0 = no GST (default), 0.05 = 5%. Set only after the owner confirms GST registration.
const GST_RATE = Math.max(0, Math.min(1, Number(process.env.GST_RATE) || 0));

module.exports = { GST_RATE };
