const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/company - Get the user's company profile
router.get('/', auth, (req, res) => {
  try {
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user.id);
    if (!company) {
      return res.status(404).json({ error: 'Company not registered yet' });
    }
    res.json(company);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/company - Create or update the user's company profile
router.post('/', auth, (req, res) => {
  const {
    name,
    address,
    city,
    state,
    zip,
    country,
    phone,
    email,
    gst_number,
    pan_number,
    logo_base64,
    currency
  } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Company name is required' });
  }

  try {
    const existing = db.prepare('SELECT id FROM companies WHERE user_id = ?').get(req.user.id);

    if (existing) {
      const stmt = db.prepare(`
        UPDATE companies
        SET name = ?, address = ?, city = ?, state = ?, zip = ?, country = ?, phone = ?, email = ?, gst_number = ?, pan_number = ?, logo_base64 = ?, currency = ?, updated_at = datetime('now')
        WHERE user_id = ?
      `);
      stmt.run(name, address, city, state, zip, country || 'India', phone, email, gst_number, pan_number, logo_base64, currency || 'INR', req.user.id);
      res.json({ message: 'Company updated successfully' });
    } else {
      const stmt = db.prepare(`
        INSERT INTO companies (user_id, name, address, city, state, zip, country, phone, email, gst_number, pan_number, logo_base64, currency)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      stmt.run(req.user.id, name, address, city, state, zip, country || 'India', phone, email, gst_number, pan_number, logo_base64, currency || 'INR');
      res.status(201).json({ message: 'Company registered successfully' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
