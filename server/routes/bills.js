const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');
const { generateInvoicePDF } = require('../utils/pdfGenerator');

// GET /api/bills - List all bills for the user
router.get('/', auth, async (req, res) => {
  try {
    const bills = await db.all(`
      SELECT b.*, c.name as company_name
      FROM bills b
      LEFT JOIN companies c ON b.company_id = c.id
      WHERE b.user_id = ?
      ORDER BY b.id DESC
    `, [req.user.id]);

    res.json(bills);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/bills/:id - Get a single bill with its items
router.get('/:id', auth, async (req, res) => {
  try {
    const bill = await db.get('SELECT * FROM bills WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    const items = await db.all('SELECT * FROM bill_items WHERE bill_id = ?', [bill.id]);
    bill.items = items;

    res.json(bill);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/bills - Create a new bill with items
router.post('/', auth, async (req, res) => {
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
    const company = await db.get('SELECT id FROM companies WHERE user_id = ?', [req.user.id]);
    const company_id = company ? company.id : null;

    // 2. Generate bill number
    const countResult = await db.get('SELECT COUNT(*) as count FROM bills WHERE user_id = ?', [req.user.id]);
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
    const connection = await db.pool.getConnection();
    try {
      await connection.beginTransaction();

      const [billResult] = await connection.execute(`
        INSERT INTO bills (
          user_id, company_id, bill_number, bill_date, due_date,
          customer_name, customer_address, customer_email, customer_phone,
          subtotal, advance, discount, total, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        req.user.id,
        company_id,
        bill_number,
        bill_date || new Date().toISOString().split('T')[0],
        due_date || null,
        customer_name,
        customer_address || null,
        customer_email || null,
        customer_phone || null,
        subtotal,
        advanceVal,
        discountVal,
        total,
        status || 'unpaid',
        notes || null
      ]);

      const billId = billResult.insertId;

      for (const item of processedItems) {
        await connection.execute(`
          INSERT INTO bill_items (bill_id, description, quantity, unit_price, amount)
          VALUES (?, ?, ?, ?, ?)
        `, [billId, item.description, item.quantity, item.unit_price, item.amount]);
      }

      await connection.commit();
      res.status(201).json({ message: 'Bill created successfully', billId });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/bills/:id - Edit an existing bill with items
router.put('/:id', auth, async (req, res) => {
  const {
    bill_date,
    due_date,
    customer_name,
    customer_address,
    customer_email,
    customer_phone,
    items,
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
    // 1. Verify bill exists and belongs to user
    const existingBill = await db.get('SELECT id FROM bills WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!existingBill) {
      return res.status(404).json({ error: 'Bill not found or not authorized' });
    }

    // 2. Calculate financials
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

    // 3. Database Transaction
    const connection = await db.pool.getConnection();
    try {
      await connection.beginTransaction();

      // Update bill
      await connection.execute(`
        UPDATE bills SET
          bill_date = ?, due_date = ?, customer_name = ?, customer_address = ?,
          customer_email = ?, customer_phone = ?, subtotal = ?, advance = ?,
          discount = ?, total = ?, status = ?, notes = ?
        WHERE id = ? AND user_id = ?
      `, [
        bill_date,
        due_date || null,
        customer_name,
        customer_address || null,
        customer_email || null,
        customer_phone || null,
        subtotal,
        advanceVal,
        discountVal,
        total,
        status || 'unpaid',
        notes || null,
        req.params.id,
        req.user.id
      ]);

      // Delete old items
      await connection.execute('DELETE FROM bill_items WHERE bill_id = ?', [req.params.id]);

      // Insert new items
      for (const item of processedItems) {
        await connection.execute(`
          INSERT INTO bill_items (bill_id, description, quantity, unit_price, amount)
          VALUES (?, ?, ?, ?, ?)
        `, [req.params.id, item.description, item.quantity, item.unit_price, item.amount]);
      }

      await connection.commit();
      res.json({ message: 'Bill updated successfully' });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/bills/:id/status - Update bill status
router.patch('/:id/status', auth, async (req, res) => {
  const { status } = req.body;
  if (!status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  try {
    const result = await db.run(
      'UPDATE bills SET status = ? WHERE id = ? AND user_id = ?',
      [status, req.params.id, req.user.id]
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Bill not found or not authorized' });
    }

    res.json({ message: 'Bill status updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/bills/:id - Delete a bill
router.delete('/:id', auth, async (req, res) => {
  try {
    const result = await db.run('DELETE FROM bills WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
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
router.get('/:id/pdf', auth, async (req, res) => {
  try {
    // Get the bill
    const bill = await db.get('SELECT * FROM bills WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!bill) {
      return res.status(404).json({ error: 'Bill not found' });
    }

    // Get the bill items
    const items = await db.all('SELECT * FROM bill_items WHERE bill_id = ?', [bill.id]);
    bill.items = items;

    // Get the user's company profile
    const company = await db.get('SELECT * FROM companies WHERE user_id = ?', [req.user.id]);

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
