const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// POST /api/auth/login (Admin only)
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  console.log(`[AUTH-TRACE] 🔑 Login Attempt for: ${email}`);

  try {
    const user = await User.findOne({ email });
    if (!user) {
      console.warn(`[AUTH-TRACE] ⚠️ Login Failed: User not found (${email})`);
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      console.warn(`[AUTH-TRACE] ⚠️ Login Failed: Incorrect password for ${email}`);
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    if (user.role !== 'admin') {
      console.warn(`[AUTH-TRACE] 🚫 Login Rejected: Non-admin user (${email})`);
      return res.status(403).json({ message: 'Access denied. Admin privileges required.' });
    }

    console.log(`[AUTH-TRACE] 🎫 Generating JWT for: ${email}`);
    const payload = {
      id: user._id,
      role: user.role
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '7d' },
      (err, token) => {
        if (err) {
          console.error(`[AUTH-TRACE] ❌ JWT Signing Error for ${email}:`, err);
          throw err;
        }
        
        console.log(`[AUTH-TRACE] ✅ Login Success: ${email}`);
        res.json({ 
          token, 
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
          }
        });
      }
    );
  } catch (error) {
    console.error(`[CRITICAL-ERROR] ❌ Login Crash for ${email}:`, error.stack);
    res.status(500).json({ message: 'Server error during login.', error: error.message });
  }
});

module.exports = router;
