const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/company - Get the user's company profile
router.get('/', auth, async (req, res) => {
  try {
    const company = await db.get('SELECT * FROM companies WHERE user_id = ?', [req.user.id]);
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
router.post('/', auth, async (req, res) => {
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

  // Sanitize inputs: empty strings become null
  const sanitize = (val) => (val !== undefined && val !== null && val !== '' ? val : null);

  const logoValue = sanitize(logo_base64);
  const params = {
    name,
    address: sanitize(address),
    city: sanitize(city),
    state: sanitize(state),
    zip: sanitize(zip),
    country: sanitize(country) || 'India',
    phone: sanitize(phone),
    email: sanitize(email),
    gst_number: sanitize(gst_number),
    pan_number: sanitize(pan_number),
    logo_base64: logoValue,
    currency: sanitize(currency) || 'INR'
  };

  try {
    // Ensure user actually exists before proceeding (guards against stale session)
    const userCheck = await db.get('SELECT id FROM users WHERE id = ?', [req.user.id]);
    if (!userCheck) {
      return res.status(401).json({ error: 'User not found. Please log in again.' });
    }

    const existing = await db.get('SELECT id FROM companies WHERE user_id = ?', [req.user.id]);

    if (existing) {
      await db.run(
        `UPDATE companies
         SET name = ?, address = ?, city = ?, state = ?, zip = ?, country = ?,
             phone = ?, email = ?, gst_number = ?, pan_number = ?, logo_base64 = ?, currency = ?
         WHERE user_id = ?`,
        [
          params.name, params.address, params.city, params.state, params.zip,
          params.country, params.phone, params.email, params.gst_number,
          params.pan_number, params.logo_base64, params.currency, req.user.id
        ]
      );
      res.json({ message: 'Company updated successfully' });
    } else {
      await db.run(
        `INSERT INTO companies (user_id, name, address, city, state, zip, country, phone, email, gst_number, pan_number, logo_base64, currency)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id, params.name, params.address, params.city, params.state,
          params.zip, params.country, params.phone, params.email,
          params.gst_number, params.pan_number, params.logo_base64, params.currency
        ]
      );
      res.status(201).json({ message: 'Company registered successfully' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
