const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbFilePath = path.join(dataDir, 'db.json');

// Initial state
let state = {
  users: [],
  companies: [],
  bills: [],
  bill_items: []
};

// Load existing database state if exists
if (fs.existsSync(dbFilePath)) {
  try {
    state = JSON.parse(fs.readFileSync(dbFilePath, 'utf8'));
  } catch (err) {
    console.error('Failed to parse database file. Initializing empty database.');
  }
} else {
  saveToDisk();
}

function saveToDisk() {
  fs.writeFileSync(dbFilePath, JSON.stringify(state, null, 2), 'utf8');
}

// Mock interface resembling better-sqlite3 API
const db = {
  // Pragma commands are ignored in mock
  pragma: () => {},
  exec: () => {},

  // Mock transaction runner
  transaction: (fn) => {
    return (...args) => {
      // In JSON database, we can just run the function synchronously
      const result = fn(...args);
      saveToDisk();
      return result;
    };
  },

  // Mock statement preparer
  prepare: (sql) => {
    const query = sql.trim().replace(/\s+/g, ' ');

    return {
      // For SELECT queries returning one result
      get: (...params) => {
        // SELECT * FROM users WHERE email = ?
        if (query.includes('SELECT * FROM users WHERE email = ?')) {
          const email = params[0].toLowerCase().trim();
          return state.users.find(u => u.email === email) || null;
        }

        // SELECT id, name, email, created_at FROM users WHERE id = ?
        if (query.includes('SELECT id, name, email, created_at FROM users WHERE id = ?')) {
          const id = parseInt(params[0]);
          const user = state.users.find(u => u.id === id);
          if (!user) return null;
          return { id: user.id, name: user.name, email: user.email, created_at: user.created_at };
        }

        // SELECT * FROM companies WHERE user_id = ?
        if (query.includes('SELECT * FROM companies WHERE user_id = ?')) {
          const userId = parseInt(params[0]);
          return state.companies.find(c => c.user_id === userId) || null;
        }

        // SELECT id FROM companies WHERE user_id = ?
        if (query.includes('SELECT id FROM companies WHERE user_id = ?')) {
          const userId = parseInt(params[0]);
          const company = state.companies.find(c => c.user_id === userId);
          return company ? { id: company.id } : null;
        }

        // SELECT * FROM bills WHERE id = ? AND user_id = ?
        if (query.includes('SELECT * FROM bills WHERE id = ? AND user_id = ?')) {
          const billId = parseInt(params[0]);
          const userId = parseInt(params[1]);
          return state.bills.find(b => b.id === billId && b.user_id === userId) || null;
        }

        // SELECT COUNT(*) as count FROM bills WHERE user_id = ?
        if (query.includes('SELECT COUNT(*) as count FROM bills WHERE user_id = ?')) {
          const userId = parseInt(params[0]);
          const count = state.bills.filter(b => b.user_id === userId).length;
          return { count };
        }

        return null;
      },

      // For SELECT queries returning multiple results
      all: (...params) => {
        // SELECT b.*, c.name as company_name FROM bills b LEFT JOIN companies c ON b.company_id = c.id WHERE b.user_id = ? ORDER BY b.id DESC
        if (query.includes('FROM bills b') && query.includes('b.user_id = ?')) {
          const userId = parseInt(params[0]);
          const userBills = state.bills.filter(b => b.user_id === userId);
          const mapped = userBills.map(b => {
            const company = state.companies.find(c => c.id === b.company_id);
            return {
              ...b,
              company_name: company ? company.name : null
            };
          });
          // Sort by id DESC
          return mapped.sort((x, y) => y.id - x.id);
        }

        // SELECT * FROM bill_items WHERE bill_id = ?
        if (query.includes('SELECT * FROM bill_items WHERE bill_id = ?')) {
          const billId = parseInt(params[0]);
          return state.bill_items.filter(item => item.bill_id === billId);
        }

        return [];
      },

      // For INSERT, UPDATE, DELETE write commands
      run: (...params) => {
        let lastInsertRowid = 0;
        let changes = 0;

        // INSERT INTO users (name, email, password_hash)
        if (query.includes('INSERT INTO users')) {
          const [name, email, password_hash] = params;
          const cleanEmail = email.toLowerCase().trim();
          if (state.users.some(u => u.email === cleanEmail)) {
            const err = new Error('UNIQUE constraint failed: users.email');
            err.message = 'UNIQUE constraint failed';
            throw err;
          }
          const id = state.users.length ? Math.max(...state.users.map(u => u.id)) + 1 : 1;
          state.users.push({
            id,
            name,
            email: cleanEmail,
            password_hash,
            created_at: new Date().toISOString()
          });
          lastInsertRowid = id;
          changes = 1;
        }

        // UPDATE companies SET name = ?, address = ?, ... WHERE user_id = ?
        else if (query.includes('UPDATE companies')) {
          const [name, address, city, stateVal, zip, country, phone, email, gst_number, pan_number, logo_base64, currency, userId] = params;
          const comp = state.companies.find(c => c.user_id === parseInt(userId));
          if (comp) {
            comp.name = name;
            comp.address = address;
            comp.city = city;
            comp.state = stateVal;
            comp.zip = zip;
            comp.country = country;
            comp.phone = phone;
            comp.email = email;
            comp.gst_number = gst_number;
            comp.pan_number = pan_number;
            comp.logo_base64 = logo_base64;
            comp.currency = currency;
            comp.updated_at = new Date().toISOString();
            changes = 1;
          }
        }

        // INSERT INTO companies (user_id, name, address, ...)
        else if (query.includes('INSERT INTO companies')) {
          const [userId, name, address, city, stateVal, zip, country, phone, email, gst_number, pan_number, logo_base64, currency] = params;
          const id = state.companies.length ? Math.max(...state.companies.map(c => c.id)) + 1 : 1;
          state.companies.push({
            id,
            user_id: parseInt(userId),
            name,
            address,
            city,
            state: stateVal,
            zip,
            country,
            phone,
            email,
            gst_number,
            pan_number,
            logo_base64,
            currency,
            updated_at: new Date().toISOString()
          });
          lastInsertRowid = id;
          changes = 1;
        }

        // INSERT INTO bills (user_id, company_id, bill_number, ...)
        else if (query.includes('INSERT INTO bills')) {
          const [
            user_id, company_id, bill_number, bill_date, due_date,
            customer_name, customer_address, customer_email, customer_phone,
            subtotal, advance, discount, total, status, notes
          ] = params;
          const id = state.bills.length ? Math.max(...state.bills.map(b => b.id)) + 1 : 1;
          state.bills.push({
            id,
            user_id: parseInt(user_id),
            company_id: company_id ? parseInt(company_id) : null,
            bill_number,
            bill_date,
            due_date,
            customer_name,
            customer_address,
            customer_email,
            customer_phone,
            customer_gst: null,
            subtotal,
            advance: parseFloat(advance) || 0,
            tax_rate: 0,
            tax_amount: 0,
            discount,
            total,
            status,
            notes,
            created_at: new Date().toISOString()
          });
          lastInsertRowid = id;
          changes = 1;
        }

        // INSERT INTO bill_items (bill_id, description, quantity, unit_price, amount)
        else if (query.includes('INSERT INTO bill_items')) {
          const [bill_id, description, quantity, unit_price, amount] = params;
          const id = state.bill_items.length ? Math.max(...state.bill_items.map(i => i.id)) + 1 : 1;
          state.bill_items.push({
            id,
            bill_id: parseInt(bill_id),
            description,
            quantity: parseFloat(quantity),
            unit_price: parseFloat(unit_price),
            amount: parseFloat(amount)
          });
          lastInsertRowid = id;
          changes = 1;
        }

        // DELETE FROM bills WHERE id = ? AND user_id = ?
        else if (query.includes('DELETE FROM bills WHERE id = ? AND user_id = ?')) {
          const billId = parseInt(params[0]);
          const userId = parseInt(params[1]);
          const index = state.bills.findIndex(b => b.id === billId && b.user_id === userId);
          if (index !== -1) {
            state.bills.splice(index, 1);
            // Cascade delete bill items
            state.bill_items = state.bill_items.filter(item => item.bill_id !== billId);
            changes = 1;
          }
        }

        saveToDisk();
        return { lastInsertRowid, changes };
      }
    };
  }
};

console.log('✅ Local JSON Database Engine Initialized successfully');

module.exports = db;
