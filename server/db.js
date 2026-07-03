const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'db.json');

// --- Low level file access -------------------------------------------------

// Simple write queue so concurrent requests don't clobber each other while
// reading/modifying/writing the JSON file.
let writeQueue = Promise.resolve();

function readRaw() {
  if (!fs.existsSync(DB_PATH)) {
    const empty = { users: [], companies: [], bills: [], bill_items: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2));
    return empty;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const data = raw.trim() ? JSON.parse(raw) : {};
  data.users = data.users || [];
  data.companies = data.companies || [];
  data.bills = data.bills || [];
  data.bill_items = data.bill_items || [];
  return data;
}

function writeRaw(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// Runs `mutator(data)` exclusively with respect to other calls made through
// this helper, then persists whatever `data` looks like afterwards.
// `mutator` may return a value, which becomes the resolved value of the
// returned promise.
function withDB(mutator) {
  const result = writeQueue.then(() => {
    const data = readRaw();
    const returnValue = mutator(data);
    writeRaw(data);
    return returnValue;
  });
  // Keep the queue alive even if this particular call throws, so subsequent
  // calls still run.
  writeQueue = result.catch(() => {});
  return result;
}

function nextId(rows) {
  return rows.reduce((max, row) => Math.max(max, row.id || 0), 0) + 1;
}

// --- Initialization --------------------------------------------------------

// Ensures db.json exists and has the expected shape. Kept async to match
// the previous MySQL-based initDb() signature so server.js doesn't need to
// change how it's called.
async function initDb() {
  return withDB(() => true);
}

// --- Users -------------------------------------------------------------

function getUserById(id) {
  return withDB((data) => {
    const user = data.users.find((u) => u.id === Number(id));
    return user ? { ...user } : null;
  });
}

function getUserByEmail(email) {
  return withDB((data) => {
    const user = data.users.find((u) => u.email === email);
    return user ? { ...user } : null;
  });
}

function createUser({ name, email, password_hash }) {
  return withDB((data) => {
    const id = nextId(data.users);
    const user = {
      id,
      name,
      email,
      password_hash,
      created_at: new Date().toISOString()
    };
    data.users.push(user);
    return { ...user };
  });
}

// --- Companies -----------------------------------------------------------

function getCompanyByUserId(user_id) {
  return withDB((data) => {
    const company = data.companies.find((c) => c.user_id === Number(user_id));
    return company ? { ...company } : null;
  });
}

function upsertCompany(user_id, params) {
  return withDB((data) => {
    const existing = data.companies.find((c) => c.user_id === Number(user_id));
    if (existing) {
      Object.assign(existing, params, { updated_at: new Date().toISOString() });
      return { created: false, company: { ...existing } };
    }
    const id = nextId(data.companies);
    const company = {
      id,
      user_id: Number(user_id),
      ...params,
      updated_at: new Date().toISOString()
    };
    data.companies.push(company);
    return { created: true, company: { ...company } };
  });
}

// --- Bills ---------------------------------------------------------------

function getBillsByUser(user_id) {
  return withDB((data) => {
    const companiesById = new Map(data.companies.map((c) => [c.id, c]));
    return data.bills
      .filter((b) => b.user_id === Number(user_id))
      .sort((a, b) => b.id - a.id)
      .map((b) => ({
        ...b,
        company_name: companiesById.get(b.company_id)
          ? companiesById.get(b.company_id).name
          : null
      }));
  });
}

function getBillById(id, user_id) {
  return withDB((data) => {
    const bill = data.bills.find(
      (b) => b.id === Number(id) && b.user_id === Number(user_id)
    );
    if (!bill) return null;
    const items = data.bill_items.filter((i) => i.bill_id === bill.id);
    return { ...bill, items };
  });
}

function countBillsByUser(user_id) {
  return withDB((data) => {
    return data.bills.filter((b) => b.user_id === Number(user_id)).length;
  });
}

function createBill(billData, items) {
  return withDB((data) => {
    const billId = nextId(data.bills);
    const bill = {
      id: billId,
      ...billData,
      created_at: new Date().toISOString()
    };
    data.bills.push(bill);

    let nextItemId = nextId(data.bill_items);
    for (const item of items) {
      data.bill_items.push({
        id: nextItemId++,
        bill_id: billId,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        amount: item.amount
      });
    }

    return billId;
  });
}

function updateBill(id, user_id, billData, items) {
  return withDB((data) => {
    const bill = data.bills.find(
      (b) => b.id === Number(id) && b.user_id === Number(user_id)
    );
    if (!bill) return false;

    Object.assign(bill, billData);

    // Replace items
    data.bill_items = data.bill_items.filter((i) => i.bill_id !== bill.id);
    let nextItemId = nextId(data.bill_items);
    for (const item of items) {
      data.bill_items.push({
        id: nextItemId++,
        bill_id: bill.id,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        amount: item.amount
      });
    }

    return true;
  });
}

function updateBillStatus(id, user_id, status) {
  return withDB((data) => {
    const bill = data.bills.find(
      (b) => b.id === Number(id) && b.user_id === Number(user_id)
    );
    if (!bill) return false;
    bill.status = status;
    return true;
  });
}

function deleteBill(id, user_id) {
  return withDB((data) => {
    const before = data.bills.length;
    const bill = data.bills.find(
      (b) => b.id === Number(id) && b.user_id === Number(user_id)
    );
    if (!bill) return false;
    data.bills = data.bills.filter((b) => b.id !== bill.id);
    data.bill_items = data.bill_items.filter((i) => i.bill_id !== bill.id);
    return data.bills.length < before;
  });
}

module.exports = {
  initDb,
  getUserById,
  getUserByEmail,
  createUser,
  getCompanyByUserId,
  upsertCompany,
  getBillsByUser,
  getBillById,
  countBillsByUser,
  createBill,
  updateBill,
  updateBillStatus,
  deleteBill
};