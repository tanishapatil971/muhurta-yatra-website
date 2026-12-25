const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const { supabaseAdmin } = require('../config/supabase');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

const RATE_LIMIT_WINDOW_MINUTES = 15;
const RATE_LIMIT_MAX_REQUESTS = 5;
const VALID_STATUSES = ['pending', 'contacted', 'closed'];

function getIpHash(req) {
  const forwarded = req.headers['x-forwarded-for'];
  const rawIp = Array.isArray(forwarded)
    ? forwarded[0]
    : (forwarded || req.ip || 'unknown').split(',')[0].trim();
  return crypto.createHash('sha256').update(rawIp).digest('hex');
}

function mapEnquiry(row) {
  return {
    _id: row.id,
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    message: row.message || '',
    status: row.status,
    createdAt: row.created_at,
  };
}

// POST /api/enquiries - save new enquiry with Supabase-backed rate limiting
router.post('/', async (req, res) => {
  try {
    const { name, phone, email, message } = req.body || {};

    if (!name || !String(name).trim() || !phone || !String(phone).trim()) {
      return res.status(400).json({ message: 'Name and phone number are required.' });
    }

    const ipHash = getIpHash(req);
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000).toISOString();

    const { count, error: rateError } = await supabaseAdmin
      .from('enquiry_rate_limits')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', windowStart);

    if (rateError) {
      return res.status(500).json({ message: 'Unable to submit enquiry right now.' });
    }

    if ((count || 0) >= RATE_LIMIT_MAX_REQUESTS) {
      return res.status(429).json({
        message: 'Too many enquiries submitted. Please wait a few minutes or contact us on WhatsApp.',
      });
    }

    await supabaseAdmin.from('enquiry_rate_limits').insert({ ip_hash: ipHash });

    const { data, error } = await supabaseAdmin
      .from('enquiries')
      .insert({
        name: String(name).trim().slice(0, 120),
        phone: String(phone).trim().slice(0, 30),
        email: typeof email === 'string' ? email.trim().slice(0, 160) : '',
        message: typeof message === 'string' ? message.trim().slice(0, 2000) : '',
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ message: 'Unable to submit enquiry right now.' });
    }

    res.status(201).json(mapEnquiry(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to submit enquiry right now.' });
  }
});

// GET /api/enquiries - admin only
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('enquiries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ message: 'Unable to load enquiries.' });
    }

    res.status(200).json((data || []).map(mapEnquiry));
  } catch (err) {
    res.status(500).json({ message: 'Unable to load enquiries.' });
  }
});

// PATCH /api/enquiries/:id - admin only
router.patch('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }

    const { data, error } = await supabaseAdmin
      .from('enquiries')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ message: 'Unable to update enquiry.' });
    }
    if (!data) {
      return res.status(404).json({ message: 'Enquiry not found.' });
    }

    res.status(200).json(mapEnquiry(data));
  } catch (err) {
    res.status(500).json({ message: 'Unable to update enquiry.' });
  }
});

module.exports = router;
