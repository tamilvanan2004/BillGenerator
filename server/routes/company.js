const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/company - Get the user's company profile
router.get('/', auth, async (req, res) => {
  try {
    const company = await db.getCompanyByUserId(req.user.id);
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
    logo_base64: sanitize(logo_base64),
    currency: sanitize(currency) || 'INR'
  };

  try {
    // Ensure user actually exists before proceeding (guards against stale session)
    const userCheck = await db.getUserById(req.user.id);
    if (!userCheck) {
      return res.status(401).json({ error: 'User not found. Please log in again.' });
    }

    const { created } = await db.upsertCompany(req.user.id, params);

    if (created) {
      res.status(201).json({ message: 'Company registered successfully' });
    } else {
      res.json({ message: 'Company updated successfully' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;