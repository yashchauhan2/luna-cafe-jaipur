const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');

// POST /api/auth/login  - Staff passcode check, returns a session token
router.post('/login', auth.login);

// POST /api/auth/logout - End the session
router.post('/logout', auth.logout);

module.exports = router;
