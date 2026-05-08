const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, '..', '..', 'data', 'finance.db');
const dataDir = path.dirname(dbPath);

let db = null;

// Initialize database
async function initDatabase() {
  // Ensure data directory exists
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const SQL = await initSqlJs();

  // Load existing database or create new one
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON');

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      amount REAL NOT NULL CHECK(amount > 0),
      category TEXT NOT NULL,
      description TEXT,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL UNIQUE,
      amount REAL NOT NULL CHECK(amount > 0),
      period TEXT NOT NULL DEFAULT 'monthly' CHECK(period IN ('weekly', 'monthly', 'yearly')),
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      message TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    )
  `);

  db.run('CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)');
  db.run('CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category)');
  db.run('CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type)');

  saveDatabase();
  console.log('✅ Database initialized successfully');
  return db;
}

// Save database to file
function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

// Helper: convert sql.js result to array of objects
function queryAll(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    if (params.length > 0) stmt.bind(params);
    const results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  } catch (e) {
    console.error('Query error:', sql, e.message);
    return [];
  }
}

// Helper: get one row
function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

// Helper: run insert/update/delete
function runQuery(sql, params = []) {
  try {
    db.run(sql, params);
    saveDatabase();
    return { changes: db.getRowsModified() };
  } catch (e) {
    console.error('Run error:', sql, e.message);
    throw e;
  }
}

// ==================== TRANSACTION OPERATIONS ====================

const transactionOps = {
  insert(data) {
    return runQuery(
      `INSERT INTO transactions (id, type, amount, category, description, date) VALUES (?, ?, ?, ?, ?, ?)`,
      [data.id, data.type, data.amount, data.category, data.description, data.date]
    );
  },

  getAll() {
    return queryAll(`SELECT * FROM transactions ORDER BY date DESC, created_at DESC`);
  },

  getById(id) {
    return queryOne(`SELECT * FROM transactions WHERE id = ?`, [id]);
  },

  getByDateRange(startDate, endDate) {
    return queryAll(
      `SELECT * FROM transactions WHERE date BETWEEN ? AND ? ORDER BY date DESC`,
      [startDate, endDate]
    );
  },

  getByCategory(category) {
    return queryAll(`SELECT * FROM transactions WHERE category = ? ORDER BY date DESC`, [category]);
  },

  getByType(type) {
    return queryAll(`SELECT * FROM transactions WHERE type = ? ORDER BY date DESC`, [type]);
  },

  update(data) {
    return runQuery(
      `UPDATE transactions SET type = ?, amount = ?, category = ?, description = ?, date = ?, updated_at = datetime('now', 'localtime') WHERE id = ?`,
      [data.type, data.amount, data.category, data.description, data.date, data.id]
    );
  },

  delete(id) {
    return runQuery(`DELETE FROM transactions WHERE id = ?`, [id]);
  },

  getSummaryByPeriod(startDate, endDate) {
    return queryAll(
      `SELECT type, SUM(amount) as total, COUNT(*) as count FROM transactions WHERE date BETWEEN ? AND ? GROUP BY type`,
      [startDate, endDate]
    );
  },

  getCategoryBreakdown(startDate, endDate) {
    return queryAll(
      `SELECT category, type, SUM(amount) as total, COUNT(*) as count, AVG(amount) as average FROM transactions WHERE date BETWEEN ? AND ? GROUP BY category, type ORDER BY total DESC`,
      [startDate, endDate]
    );
  },

  getMonthlyTrend() {
    return queryAll(
      `SELECT strftime('%Y-%m', date) as month, type, SUM(amount) as total, COUNT(*) as count FROM transactions GROUP BY month, type ORDER BY month DESC LIMIT 24`
    );
  },

  getDailySpending(startDate, endDate) {
    return queryAll(
      `SELECT date, SUM(amount) as total, COUNT(*) as count FROM transactions WHERE type = 'expense' AND date BETWEEN ? AND ? GROUP BY date ORDER BY date ASC`,
      [startDate, endDate]
    );
  },

  getRecentTransactions(limit = 10) {
    return queryAll(`SELECT * FROM transactions ORDER BY date DESC, created_at DESC LIMIT ?`, [limit]);
  },

  getTotalBalance() {
    return queryOne(
      `SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as total_income, COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as total_expense FROM transactions`
    );
  },

  getTopExpenseCategories(startDate, endDate) {
    return queryAll(
      `SELECT category, SUM(amount) as total, COUNT(*) as count FROM transactions WHERE type = 'expense' AND date BETWEEN ? AND ? GROUP BY category ORDER BY total DESC LIMIT 10`,
      [startDate, endDate]
    );
  }
};

// ==================== BUDGET OPERATIONS ====================

const budgetOps = {
  insert(data) {
    return runQuery(
      `INSERT INTO budgets (id, category, amount, period) VALUES (?, ?, ?, ?)`,
      [data.id, data.category, data.amount, data.period]
    );
  },

  getAll() {
    return queryAll(`SELECT * FROM budgets ORDER BY category ASC`);
  },

  getByCategory(category) {
    return queryOne(`SELECT * FROM budgets WHERE category = ?`, [category]);
  },

  update(data) {
    return runQuery(
      `UPDATE budgets SET amount = ?, period = ?, updated_at = datetime('now', 'localtime') WHERE id = ?`,
      [data.amount, data.period, data.id]
    );
  },

  upsert(data) {
    return runQuery(
      `INSERT INTO budgets (id, category, amount, period) VALUES (?, ?, ?, ?) ON CONFLICT(category) DO UPDATE SET amount = ?, period = ?, updated_at = datetime('now', 'localtime')`,
      [data.id, data.category, data.amount, data.period, data.amount, data.period]
    );
  },

  delete(id) {
    return runQuery(`DELETE FROM budgets WHERE id = ?`, [id]);
  },

  getBudgetVsActual(startDate, endDate) {
    return queryAll(
      `SELECT b.category, b.amount as budget_amount, b.period, COALESCE(SUM(t.amount), 0) as spent_amount FROM budgets b LEFT JOIN transactions t ON t.category = b.category AND t.type = 'expense' AND t.date BETWEEN ? AND ? GROUP BY b.category ORDER BY b.category ASC`,
      [startDate, endDate]
    );
  }
};

// ==================== CHAT HISTORY OPERATIONS ====================

const chatOps = {
  insert(data) {
    return runQuery(
      `INSERT INTO chat_history (role, message) VALUES (?, ?)`,
      [data.role, data.message]
    );
  },

  getRecent(limit = 20) {
    return queryAll(`SELECT * FROM chat_history ORDER BY id DESC LIMIT ?`, [limit]);
  },

  clearAll() {
    return runQuery(`DELETE FROM chat_history`);
  }
};

// ==================== HELPER FUNCTIONS ====================

function getDateRange(period = 'month') {
  const now = new Date();
  let startDate, endDate;

  endDate = now.toISOString().split('T')[0];

  switch (period) {
    case 'week':
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      startDate = weekStart.toISOString().split('T')[0];
      break;
    case 'month':
      startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      break;
    case 'year':
      startDate = `${now.getFullYear()}-01-01`;
      break;
    case 'all':
      startDate = '2000-01-01';
      break;
    default:
      startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  }

  return { startDate, endDate };
}

function getDb() {
  return db;
}

module.exports = {
  initDatabase,
  getDb,
  transactionOps,
  budgetOps,
  chatOps,
  getDateRange
};
