const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const { generateInvoicePDF } = require('../utils/pdfGenerator');

// GET /api/bills - List all bills for the user
router.get('/', auth, (req, res) => {
  try {
    const bills = db.prepare(`
      SELECT b.*, c.name as company_name
      FROM bills b
      LEFT JOIN companies c ON b.company_id = c.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `).all(req.user.id);

    res.json(bills);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/bills/:id - Get a single bill with its items
router.get('/:id', auth, (req, res) => {
  try {
    const bill = db.prepare('SELECT * FROM bills WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const items = db.prepare('SELECT * FROM bill_items WHERE bill_id = ?').all(bill.id);
    bill.items = items;

    res.json(bill);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/bills - Create a new bill with items
router.post('/', auth, (req, res) => {
  const {
    bill_date,
    due_date,
    customer_name,
    customer_address,
    customer_email,
    customer_phone,
    items, // Array of { description, quantity, unit_price }
    advance,
    discount,
    notes,
    status
  } = req.body;

  if (!customer_name) {
    return res.status(400).json({ error: 'Customer name is required' });
  }
  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'At least one bill item is required' });
  }

  try {
    // 1. Get company details if any
    const company = db.prepare('SELECT id FROM companies WHERE user_id = ?').get(req.user.id);
    const company_id = company ? company.id : null;

    // 2. Generate bill number
    const countResult = db.prepare('SELECT COUNT(*) as count FROM bills WHERE user_id = ?').get(req.user.id);
    const billCount = countResult ? countResult.count : 0;
    const bill_number = `INV-${String(billCount + 1).padStart(4, '0')}`;

    // 3. Calculate financial details
    let subtotal = 0;
    const processedItems = items.map(item => {
      const quantity = parseFloat(item.quantity) || 0;
      const unit_price = parseFloat(item.unit_price) || 0;
      const amount = quantity * unit_price;
      subtotal += amount;
      return {
        description: item.description,
        quantity,
        unit_price,
        amount
      };
    });

    const advanceVal = parseFloat(advance) || 0;
    const discountVal = parseFloat(discount) || 0;
    const total = subtotal - discountVal - advanceVal;

    // 4. Database Transaction
    const insertBill = db.prepare(`
      INSERT INTO bills (
        user_id, company_id, bill_number, bill_date, due_date,
        customer_name, customer_address, customer_email, customer_phone,
        subtotal, advance, discount, total, status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertItem = db.prepare(`
      INSERT INTO bill_items (bill_id, description, quantity, unit_price, amount)
      VALUES (?, ?, ?, ?, ?)
    `);

    // Execute within a database transaction
    let billId;
    const executeTransaction = db.transaction(() => {
      const result = insertBill.run(
        req.user.id,
        company_id,
        bill_number,
        bill_date || new Date().toISOString().split('T')[0],
        due_date,
        customer_name,
        customer_address,
        customer_email,
        customer_phone,
        subtotal,
        advanceVal,
        discountVal,
        total,
        status || 'unpaid',
        notes
      );

      billId = result.lastInsertRowid;

      for (const item of processedItems) {
        insertItem.run(billId, item.description, item.quantity, item.unit_price, item.amount);
      }
    });

    executeTransaction();

    res.status(201).json({ message: 'Bill created successfully', billId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/bills/:id - Delete a bill
router.delete('/:id', auth, (req, res) => {
  try {
    const result = db.prepare('DELETE FROM bills WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Bill not found or not authorized' });
    }
    res.json({ message: 'Bill deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/bills/:id/pdf - Stream PDF invoice for a bill
router.get('/:id/pdf', auth, (req, res) => {
  try {
    // Get the bill
    const bill = db.prepare('SELECT * FROM bills WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Get the bill items
    const items = db.prepare('SELECT * FROM bill_items WHERE bill_id = ?').all(bill.id);
    bill.items = items;

    // Get the user's company profile
    const company = db.prepare('SELECT * FROM companies WHERE user_id = ?').get(req.user.id);

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Invoice_${bill.bill_number}.pdf`);

    // Generate PDF and stream it
    generateInvoicePDF(bill, company, res);
  } catch (err) {
    console.error('Error generating PDF:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error generating PDF' });
    }
  }
});

module.exports = router;
