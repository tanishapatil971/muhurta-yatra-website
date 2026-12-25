const { supabaseAdmin } = require('../config/supabase');

const authMiddleware = async (req, res, next) => {
  try {
    if (!supabaseAdmin) {
      return res.status(503).json({ message: 'Service temporarily unavailable.' });
    }

    const authHeader = req.header('Authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ message: 'Session expired or invalid.' });
    }

    req.user = data.user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Authentication failed.' });
  }
};

const adminMiddleware = (req, res, next) => {
  // Check admin role ONLY in app_metadata (never user_metadata)
  if (req.user && req.user.app_metadata && req.user.app_metadata.role === 'admin') {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized as an admin.' });
};

module.exports = { authMiddleware, adminMiddleware };
